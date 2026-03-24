import mongoose from 'mongoose';
import { stripe } from '../services/stripeClient.js';
import dotenv from 'dotenv';
import Concert from '../models/concerts.js';
import Order from '../models/order.js';
import Ticket from '../models/tickets.js';
import { sendPaymentStatusEmail } from '../utils/email.js';

dotenv.config();

const User = mongoose.model('User');

const getFrontendUrl = () => process.env.FRONTEND_URL || 'http://127.0.0.1:3000';
const getCurrency = () => (process.env.STRIPE_CURRENCY || 'eur').toLowerCase();
const getExpiresMin = () => parseInt(process.env.STRIPE_CHECKOUT_EXPIRES_MIN || '30', 10);

// 🎁 Loyalty points config (simple)
// 1 loyalty point = 1 cent discount (0.01€)
// Stripe ne sme imeti 0€ checkouta -> pustimo minimalno plačilo
const LOYALTY_MIN_PAYABLE_CENTS = parseInt(process.env.LOYALTY_MIN_PAYABLE_CENTS || '50', 10); // 0.50€

/* ---------------------------
   Helpers: Loyalty Points
---------------------------- */

function clampPointsToUse({ grossCents, availablePoints, requestedPoints }) {
  const gross = Number(grossCents || 0);
  const available = Number(availablePoints || 0);

  if (!Number.isFinite(gross) || gross <= 0) return 0;
  if (!Number.isFinite(available) || available <= 0) return 0;

  const maxUsable = Math.max(0, gross - LOYALTY_MIN_PAYABLE_CENTS);
  let points = Math.min(available, maxUsable);

  if (requestedPoints !== null && requestedPoints !== undefined) {
    const wanted = Number(requestedPoints);
    if (Number.isFinite(wanted) && wanted >= 0) {
      points = Math.min(points, Math.floor(wanted));
    }
  }

  // always integer >= 0
  points = Math.max(0, Math.floor(points));
  return points;
}

// Atomically reserve ticket + optional transport (če je transportOptionId podan)
async function reserveAvailability({ concertId, ticketTypeId, transportOptionId, qty }) {
  const query = {
    _id: concertId,
    ticketTypes: { $elemMatch: { _id: ticketTypeId, available: { $gte: qty } } },
  };

  const update = { $inc: { 'ticketTypes.$[t].available': -qty } };
  const arrayFilters = [{ 't._id': ticketTypeId }];

  if (transportOptionId) {
    query.transportOptions = { $elemMatch: { _id: transportOptionId, available: { $gte: qty } } };
    update.$inc['transportOptions.$[tr].available'] = -qty;
    arrayFilters.push({ 'tr._id': transportOptionId });
  }

  const result = await Concert.updateOne(query, update, { arrayFilters });
  return result.modifiedCount === 1;
}

async function releaseAvailability({ concertId, ticketTypeId, transportOptionId, qty }) {
  const update = { $inc: { 'ticketTypes.$[t].available': qty } };
  const arrayFilters = [{ 't._id': ticketTypeId }];

  if (transportOptionId) {
    update.$inc['transportOptions.$[tr].available'] = qty;
    arrayFilters.push({ 'tr._id': transportOptionId });
  }

  await Concert.updateOne({ _id: concertId }, update, { arrayFilters });
}

/* ---------------------------
   Helpers: paid + tx ids
---------------------------- */

function isSessionPaid(session) {
  const paidByStatus = session?.payment_status === 'paid';
  const paidByIntent = session?.payment_intent?.status === 'succeeded';
  return paidByStatus || paidByIntent;
}

function getPaidTxId(session) {
  const pi = session?.payment_intent;
  return String(pi?.id || pi || session?.id);
}

function getDefaultBoardingStop(tr) {
  const stops = Array.isArray(tr?.stops) ? tr.stops : [];
  return stops.find((s) => s?.order === 1) || stops[0] || null;
}

/* ---------------------------
   Helper: payment email (idempotent)
---------------------------- */

async function sendOrderEmailOnce(orderId, kind) {
  // kind: 'pending' | 'paid'
  const field =
    kind === 'paid' ? 'emailNotifications.paidSentAt' : 'emailNotifications.pendingSentAt';

  const now = new Date();

  // idempotent claim (da se ne pošilja 100x)
  const claim = await Order.updateOne({ _id: orderId, [field]: null }, { $set: { [field]: now } });

  if (claim.modifiedCount !== 1) return; // že poslano

  try {
    const order = await Order.findById(orderId).lean();
    if (!order) return;

    const user = await User.findById(order.user).lean();
    if (!user?.email) return;

    const concert = await Concert.findById(order.concert).lean();
    const concertTitle = concert?.title || 'Koncert';

    // ✅ Prikaži realno plačilo (gross - loyalty)
    const grossCents =
      (Number(order.unitAmount || 0) + Number(order.transportUnitAmount || 0)) *
      Number(order.quantity || 1);
    const used = Number(order.loyaltyPointsUsed || 0);
    const netCents = Math.max(0, grossCents - used);

    const totalAmount = netCents / 100;

    const resMail = await sendPaymentStatusEmail({
      to: user.email,
      firstName: user.firstName,
      status: kind === 'paid' ? 'paid' : 'pending',
      orderId: String(order._id),
      concertTitle,
      quantity: Number(order.quantity || 1),
      totalAmount,
      currency: order.currency || 'eur',
      stripeSessionId: order.stripeSessionId,
      paidAt: order.paidAt || null,
    });

    if (!resMail?.success) {
      // če faila, resetiraj marker da lahko retry
      await Order.updateOne({ _id: orderId }, { $set: { [field]: null } });
    }
  } catch (e) {
    await Order.updateOne({ _id: orderId }, { $set: { [field]: null } });
    console.error('sendOrderEmailOnce error:', e);
  }
}

/**
 * @openapi
 * /payments/checkout:
 *  post:
 *   tags: [Payments]
 *   security:
 *    - jwt: []
 *   summary: Ustvari Stripe Checkout session in vrne URL za preusmeritev
 *   description: Ustvari Stripe Checkout session za nakup vstopnic na podlagi poslanih podatkov. Atomično rezervira vstopnice in opcijsko prevoz, ter vrne URL za plačilo preko Stripe.
 *   requestBody:
 *    description: Podatki za ustvarjanje checkout session
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       properties:
 *        concertId:
 *         type: string
 *         example: 64b8c3d5e4f77b002f6d5e9b
 *        ticketTypeId:
 *         type: string
 *         example: 64b8c3d5e4f77b002f6d5e9c
 *        transportOptionId:
 *         type: string
 *         example: 64b8c3d5e4f77b002f6d5e9d
 *         description: Opcijsko - ID prevoza
 *        quantity:
 *         type: integer
 *         minimum: 1
 *         maximum: 10
 *         example: 2
 *        useLoyalty:
 *         type: boolean
 *         example: true
 *        loyaltyPointsToUse:
 *         type: integer
 *         example: 120
 *       required:
 *        - concertId
 *        - ticketTypeId
 *   responses:
 *    '200':
 *     description: Checkout session uspešno ustvarjen
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         orderId:
 *          type: string
 *          example: 64d1f0c2e4f77b002f6d5f3a
 *         url:
 *          type: string
 *          example: https://checkout.stripe.com/c/pay/cs_test_abc123
 *    '400':
 *     description: Neveljavni podatki
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       examples:
 *        invalid id:
 *         value:
 *          success: false
 *          message: Neveljaven ID
 *        invalid quantity:
 *         value:
 *          success: false
 *          message: Količina mora biti med 1 in 10
 *    '401':
 *     description: Uporabnik ni prijavljen
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Niste prijavljeni
 *    '404':
 *     description: Koncert ali tip vstopnice ne obstaja
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       examples:
 *        concert not found:
 *         value:
 *          success: false
 *          message: Koncert ni bil najden
 *        ticket type not found:
 *         value:
 *          success: false
 *          message: Tip vstopnice ne obstaja
 *    '409':
 *     description: Ni dovolj razpoložljivosti ali koncert ni aktiven
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       examples:
 *        not available:
 *         value:
 *          success: false
 *          message: Ni dovolj razpoložljivosti
 *        not active:
 *         value:
 *          success: false
 *          message: Koncert ni aktiven
 *    '500':
 *     description: Napaka pri ustvarjanju checkout session
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri checkoutu
 */
async function ensureProvisionalTicketFromOrder({ orderId, sessionId }) {
  const existing = await Ticket.findOne({
    'paymentDetails.transactionId': String(sessionId),
  }).lean();

  if (existing) return { ok: true, created: false };

  const order = await Order.findById(orderId);
  if (!order) return { ok: false, reason: 'order_not_found' };

  const concert = await Concert.findById(order.concert).lean();
  if (!concert) return { ok: false, reason: 'concert_not_found' };

  const tt = (concert.ticketTypes || []).find((t) => String(t._id) === String(order.ticketTypeId));
  const ticketTypeName = tt?.type || 'standard';
  const ticketPrice = Number(tt?.price ?? 0); // EUR

  let transportIncluded = false;
  let transportDetails = undefined;
  let transportPrice = 0;

  if (order.transportOptionId) {
    const tr = (concert.transportOptions || []).find(
      (t) => String(t._id) === String(order.transportOptionId),
    );

    if (tr) {
      transportIncluded = true;
      transportPrice = Number(tr.price ?? 0);

      const firstStop = getDefaultBoardingStop(tr);

      transportDetails = {
        lineName: tr.lineName,
        transportPrice,
        ...(firstStop
          ? {
              boardingStop: {
                city: firstStop.city,
                address: firstStop.address,
                departureTime: firstStop.departureTime,
                order: firstStop.order,
              },
            }
          : {}),
      };
    }
  }

  const qty = Number(order.quantity || 1);

  // bruto v EUR
  const grossTotalEur = (ticketPrice + (transportIncluded ? transportPrice : 0)) * qty;

  // popust: order.loyaltyPointsUsed je v CENTIH (111 => 1.11€)
  const usedPointsCents = Number(order.loyaltyPointsUsed || 0);
  const discountEur = usedPointsCents / 100;

  // neto v EUR
  const totalPrice = Math.max(0, Number((grossTotalEur - discountEur).toFixed(2)));

  const now = new Date();

  await Ticket.create({
    concert: order.concert,
    user: order.user,
    quantity: qty,

    ticketIncluded: true,
    transportIncluded,

    ticketDetails: {
      ticketType: ticketTypeName,
      ticketPrice,
    },

    ...(transportIncluded ? { transportDetails: { ...transportDetails } } : {}),

    totalPrice,

    // 🎁 loyalty from order
    loyaltyPointsUsed: Number(order.loyaltyPointsUsed || 0),
    loyaltyPointsEarned: 0,

    paymentDetails: {
      paymentMethod: 'credit-card',
      paymentStatus: 'pending',
      transactionId: String(sessionId), // provisional key
      blockchainTxHash: null,
      purchaseDate: now,
    },

    purchaseDate: now,
    status: 'pending', // ni active
  });

  return { ok: true, created: true };
}

/**
 * Finalizira paid order + upgrade/create Ticket (idempotentno)
 */
async function finalizePaidOrder({ orderId, session }) {
  if (!orderId || !session) return { ok: false, reason: 'missing_data' };
  if (!isSessionPaid(session)) return { ok: false, reason: 'not_paid' };

  const paidTxId = getPaidTxId(session);
  const sessionId = String(session.id);

  // 1) order => paid (samo 1x)
  const paidAt = new Date();

  const updateRes = await Order.updateOne(
    { _id: orderId, status: { $ne: 'paid' } },
    {
      $set: {
        status: 'paid',
        stripePaymentIntentId: paidTxId,
        holdApplied: false,
        paidAt,
      },
    },
  );

  const becamePaidNow = updateRes.modifiedCount === 1;

  const order = await Order.findById(orderId);
  if (!order) return { ok: false, reason: 'order_not_found' };

  // 🎁 Loyalty: earned points (simple)
  // 1 point per 1€ actually paid (gross - used)
  const grossCents =
    (Number(order.unitAmount || 0) + Number(order.transportUnitAmount || 0)) *
    Number(order.quantity || 1);

  const used = Number(order.loyaltyPointsUsed || 0);
  const paidCents = Math.max(0, grossCents - used);
  const earned = Math.floor(paidCents / 100);

  // 2) increment prodanih vstopnic (samo če je ravno postal paid)
  if (becamePaidNow) {
    await Concert.updateOne(
      { _id: order.concert },
      { $inc: { concertTicketsSold: order.quantity } },
    );

    // ✅ loyalty: add earned points to user + store on order (samo 1x)
    if (earned > 0) {
      await User.updateOne({ _id: order.user }, { $inc: { loyaltyPoints: earned } });
    }

    await Order.updateOne({ _id: order._id }, { $set: { loyaltyPointsEarned: earned } });
  }

  // 3) upgrade existing provisional ticket OR idempotent skip if already paid ticket exists
  const found = await Ticket.findOne({
    'paymentDetails.transactionId': { $in: [paidTxId, sessionId] },
  });

  if (found) {
    // če je provisional, ga upgrade-aj
    if (String(found.paymentDetails?.transactionId) === sessionId) {
      await Ticket.updateOne(
        { _id: found._id },
        {
          $set: {
            status: 'active',
            purchaseDate: order.paidAt || paidAt,
            'paymentDetails.paymentStatus': 'completed',
            'paymentDetails.transactionId': paidTxId,
            'paymentDetails.purchaseDate': order.paidAt || paidAt,

            // 🎁 loyalty fields
            loyaltyPointsUsed: used,
            ...(becamePaidNow ? { loyaltyPointsEarned: earned } : {}),
          },
        },
      );
    } else {
      // če je že completed ticket, samo uskladi loyalty fields (brez spreminjanja statusa)
      await Ticket.updateOne(
        { _id: found._id },
        {
          $set: {
            loyaltyPointsUsed: used,
            ...(becamePaidNow ? { loyaltyPointsEarned: earned } : {}),
          },
        },
      );
    }

    // ✅ send paid email (idempotent)
    // fire-and-forget
    sendOrderEmailOnce(orderId, 'paid').catch(() => {});
    return { ok: true, becamePaidNow, ticketCreated: false, upgraded: true };
  }

  // 4) Če ni bilo provisional ticketa -> naredi normalnega
  const concert = await Concert.findById(order.concert).lean();
  if (!concert) return { ok: false, reason: 'concert_not_found' };

  const tt = (concert.ticketTypes || []).find((t) => String(t._id) === String(order.ticketTypeId));
  const ticketTypeName = tt?.type || 'standard';
  const ticketPrice = Number(tt?.price ?? 0);

  let transportIncluded = false;
  let transportDetails = undefined;
  let transportPrice = 0;

  if (order.transportOptionId) {
    const tr = (concert.transportOptions || []).find(
      (t) => String(t._id) === String(order.transportOptionId),
    );

    if (tr) {
      transportIncluded = true;
      transportPrice = Number(tr.price ?? 0);

      const firstStop = getDefaultBoardingStop(tr);

      transportDetails = {
        lineName: tr.lineName,
        transportPrice,
        ...(firstStop
          ? {
              boardingStop: {
                city: firstStop.city,
                address: firstStop.address,
                departureTime: firstStop.departureTime,
                order: firstStop.order,
              },
            }
          : {}),
      };
    }
  }

  const qty = Number(order.quantity || 1);

  const grossTotalEur = (ticketPrice + (transportIncluded ? transportPrice : 0)) * qty;
  const discountEur = Number(used || 0) / 100; // used je order.loyaltyPointsUsed (centi)
  const totalPrice = Math.max(0, Number((grossTotalEur - discountEur).toFixed(2)));

  await Ticket.create({
    concert: order.concert,
    user: order.user,
    quantity: qty,

    ticketIncluded: true,
    transportIncluded,

    ticketDetails: { ticketType: ticketTypeName, ticketPrice },
    ...(transportIncluded ? { transportDetails: { ...transportDetails } } : {}),

    totalPrice,

    // 🎁 loyalty fields
    loyaltyPointsUsed: used,
    loyaltyPointsEarned: earned,

    paymentDetails: {
      paymentMethod: 'credit-card',
      paymentStatus: 'completed',
      transactionId: paidTxId,
      blockchainTxHash: null,
      purchaseDate: order.paidAt || paidAt,
    },

    purchaseDate: order.paidAt || paidAt,
    status: 'active',
  });

  // ✅ send paid email (idempotent)
  sendOrderEmailOnce(orderId, 'paid').catch(() => {});

  return { ok: true, becamePaidNow, ticketCreated: true };
}

/* ---------------------------
   Controllers
---------------------------- */

export const createCheckoutSession = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Niste prijavljeni' });
    }

    // 🎁 loyalty params (frontend pošlje useLoyalty + loyaltyPointsToUse)
    const {
      concertId,
      ticketTypeId,
      transportOptionId = null,
      quantity = 1,
      useLoyalty = false,
      loyaltyPointsToUse = null,
    } = req.body;

    // --- VALIDACIJE ID ---
    if (
      !mongoose.Types.ObjectId.isValid(concertId) ||
      !mongoose.Types.ObjectId.isValid(ticketTypeId)
    ) {
      return res.status(400).json({ success: false, message: 'Neveljaven ID' });
    }
    if (transportOptionId && !mongoose.Types.ObjectId.isValid(transportOptionId)) {
      return res.status(400).json({ success: false, message: 'Neveljaven transportOptionId' });
    }

    // --- VALIDACIJA QTY ---
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
      return res.status(400).json({ success: false, message: 'Količina mora biti med 1 in 10' });
    }

    // --- KONCERT + STATUS ---
    const concert = await Concert.findById(concertId).lean();
    if (!concert) return res.status(404).json({ success: false, message: 'Koncert ni bil najden' });
    if (concert.status !== 'active') {
      return res.status(409).json({ success: false, message: 'Koncert ni aktiven' });
    }

    const currency = getCurrency();
    const ttId = new mongoose.Types.ObjectId(ticketTypeId);
    const trId = transportOptionId ? new mongoose.Types.ObjectId(transportOptionId) : null;

    // --- TICKET TYPE ---
    const ticketType = (concert.ticketTypes || []).find((t) => String(t._id) === String(ttId));
    if (!ticketType) {
      return res.status(404).json({ success: false, message: 'Tip vstopnice ne obstaja' });
    }

    const ticketUnitAmount = Math.round(Number(ticketType.price) * 100);
    if (!Number.isFinite(ticketUnitAmount) || ticketUnitAmount < 0) {
      return res.status(500).json({ success: false, message: 'Neveljavna cena v bazi' });
    }

    // --- TRANSPORT (opcijsko) ---
    let transportOption = null;
    let transportUnitAmount = 0;

    if (trId) {
      transportOption = (concert.transportOptions || []).find(
        (t) => String(t._id) === String(trId),
      );
      if (!transportOption) {
        return res.status(404).json({ success: false, message: 'Izbran prevoz ne obstaja' });
      }

      transportUnitAmount = Math.round(Number(transportOption.price) * 100);
      if (!Number.isFinite(transportUnitAmount) || transportUnitAmount < 0) {
        return res.status(500).json({ success: false, message: 'Neveljavna cena prevoza v bazi' });
      }
    }

    // 🎁 Loyalty: calculate + reserve (atomic) BEFORE creating order/stripe session
    const grossCents = (ticketUnitAmount + transportUnitAmount) * qty;

    let pointsToUse = 0;
    if (useLoyalty) {
      const user = await User.findById(userId).select('loyaltyPoints').lean();
      const available = Number(user?.loyaltyPoints || 0);

      pointsToUse = clampPointsToUse({
        grossCents,
        availablePoints: available,
        requestedPoints: loyaltyPointsToUse,
      });

      // rezerviraj točke (odštej) — atomic
      if (pointsToUse > 0) {
        const dec = await User.updateOne(
          { _id: userId, loyaltyPoints: { $gte: pointsToUse } },
          { $inc: { loyaltyPoints: -pointsToUse } },
        );

        if (dec.modifiedCount !== 1) {
          return res.status(409).json({ success: false, message: 'Nimate dovolj točk zvestobe.' });
        }
      }
    }

    // 1) order
    let order;
    try {
      order = await Order.create({
        user: userId,
        concert: concertId,
        ticketTypeId: ttId,
        transportOptionId: trId,
        quantity: qty,
        unitAmount: ticketUnitAmount,
        currency,
        status: 'pending',
        holdApplied: false,
        transportUnitAmount,

        // 🎁 loyalty saved on order
        loyaltyPointsUsed: pointsToUse,
        loyaltyPointsEarned: 0,
      });
    } catch (e) {
      // če order create faila, vrni točke
      if (pointsToUse > 0) {
        await User.updateOne({ _id: userId }, { $inc: { loyaltyPoints: pointsToUse } });
      }
      throw e;
    }

    // 2) reserve (atomic)
    const reserved = await reserveAvailability({
      concertId: new mongoose.Types.ObjectId(concertId),
      ticketTypeId: ttId,
      transportOptionId: trId,
      qty,
    });

    if (!reserved) {
      await Order.findByIdAndDelete(order._id);

      // 🎁 refund reserved points
      if (pointsToUse > 0) {
        await User.updateOne({ _id: userId }, { $inc: { loyaltyPoints: pointsToUse } });
      }

      return res.status(409).json({ success: false, message: 'Ni dovolj razpoložljivosti' });
    }

    // 3) Stripe session
    const frontendUrl = getFrontendUrl();
    const expiresMin = getExpiresMin();
    const expiresAtUnix = Math.floor((Date.now() + expiresMin * 60_000) / 1000);

    const line_items = [
      {
        quantity: qty,
        price_data: {
          currency,
          unit_amount: ticketUnitAmount,
          product_data: { name: `${concert.title} (${ticketType.type})` },
        },
      },
    ];

    if (trId && transportOption) {
      line_items.push({
        quantity: qty,
        price_data: {
          currency,
          unit_amount: transportUnitAmount,
          product_data: { name: `Prevoz: ${transportOption.lineName}` },
        },
      });
    }

    // 🎁 discount via Stripe coupon (simple + fast)
    // NOTE: coupon creation is inside try/catch so we can refund on failure.
    let session;
    try {
      let discounts = undefined;

      if (pointsToUse > 0) {
        const coupon = await stripe.coupons.create({
          amount_off: pointsToUse, // 1 point = 1 cent
          currency,
          duration: 'once',
          name: `Loyalty points (${pointsToUse})`,
        });

        discounts = [{ coupon: coupon.id }];
      }

      session = await stripe.checkout.sessions.create({
        mode: 'payment',
        expires_at: expiresAtUnix,
        success_url: `${frontendUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${frontendUrl}/payment/cancel?order_id=${order._id}`,
        line_items,
        ...(discounts ? { discounts } : {}),
        metadata: {
          orderId: String(order._id),
          concertId: String(concertId),
          ticketTypeId: String(ticketTypeId),
          quantity: String(qty),
          transportOptionId: trId ? String(trId) : '',
          transportUnitAmount: String(transportUnitAmount || 0),

          // 🎁 loyalty metadata (debug/trace)
          loyaltyPointsUsed: String(pointsToUse || 0),
        },
        client_reference_id: String(userId),
      });
    } catch (e) {
      await releaseAvailability({
        concertId: new mongoose.Types.ObjectId(concertId),
        ticketTypeId: ttId,
        transportOptionId: trId,
        qty,
      });

      await Order.findByIdAndDelete(order._id);

      // 🎁 refund reserved points if stripe create fails
      if (pointsToUse > 0) {
        await User.updateOne({ _id: userId }, { $inc: { loyaltyPoints: pointsToUse } });
      }

      throw e;
    }

    // 4) update order
    await Order.updateOne(
      { _id: order._id },
      { stripeSessionId: session.id, holdApplied: true, expiresAt: new Date(expiresAtUnix * 1000) },
    );

    // 5) provisional ticket (pending)
    try {
      await ensureProvisionalTicketFromOrder({ orderId: order._id, sessionId: session.id });
    } catch (e) {
      console.error('ensureProvisionalTicketFromOrder failed (ignored):', e.message);
    }

    // ✅ send pending email (za testiranje) - fire and forget
    sendOrderEmailOnce(order._id, 'pending').catch(() => {});

    return res.status(200).json({
      success: true,
      orderId: String(order._id),
      url: session.url,
    });
  } catch (err) {
    console.error('createCheckoutSession error:', err);
    return res
      .status(500)
      .json({ success: false, message: 'Napaka pri checkoutu', error: err.message });
  }
};

/**
 * @openapi
 * /payments/webhook:
 *  post:
 *   tags: [Payments]
 *   summary: Stripe webhook endpoint (internal)
 *   description: Notranji endpoint za procesiranje Stripe webhook eventov. Ne kliči ročno - uporablja ga samo Stripe.
 *   responses:
 *    '200':
 *     description: Event uspešno procesiran
 *    '400':
 *     description: Manjka Stripe signature ali napačen signature
 *    '500':
 *     description: Napaka pri procesiranju eventa
 */

export const stripeWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  if (!sig) return res.status(400).send('Missing Stripe-Signature header');

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Stripe webhook signature failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const orderId = session?.metadata?.orderId;
        if (!orderId) break;

        await finalizePaidOrder({ orderId, session });
        break;
      }

      case 'checkout.session.expired': {
        const session = event.data.object;
        const orderId = session?.metadata?.orderId;
        if (!orderId) break;

        const order = await Order.findById(orderId);
        if (!order) break;

        // 🎁 refund loyalty points if order still pending
        if (order.status === 'pending' && Number(order.loyaltyPointsUsed || 0) > 0) {
          await User.updateOne(
            { _id: order.user },
            { $inc: { loyaltyPoints: Number(order.loyaltyPointsUsed) } },
          );
        }

        if (order.status === 'pending' && order.holdApplied) {
          await releaseAvailability({
            concertId: order.concert,
            ticketTypeId: order.ticketTypeId,
            transportOptionId: order.transportOptionId,
            qty: order.quantity,
          });

          order.status = 'cancelled';
          order.holdApplied = false;
          await order.save();
        }

        await Ticket.updateOne(
          {
            'paymentDetails.transactionId': String(session.id),
            'paymentDetails.paymentStatus': 'pending',
          },
          { $set: { status: 'cancelled', 'paymentDetails.paymentStatus': 'failed' } },
        );

        break;
      }

      default:
        break;
    }

    return res.json({ received: true });
  } catch (err) {
    console.error('stripeWebhook handler error:', err);
    return res.status(200).json({ received: true });
  }
};

/**
 * @openapi
 * /payments/orders/{orderId}/cancel:
 *  post:
 *   tags: [Payments]
 *   security:
 *    - jwt: []
 *   summary: Prekliči pending order
 *   description: Prekliče pending order in sprosti rezervirane vstopnice ter prevoz. Deluje samo za orders s statusom 'pending'.
 *   parameters:
 *    - name: orderId
 *      in: path
 *      required: true
 *      schema:
 *       type: string
 *      example: 64d1f0c2e4f77b002f6d5f3a
 *      description: ID orderja za preklic
 *   responses:
 *    '200':
 *     description: Order uspešno preklican
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         message:
 *          type: string
 *          example: Order preklican
 *    '400':
 *     description: Neveljaven orderId
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Neveljaven orderId
 *    '401':
 *     description: Uporabnik ni prijavljen
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Niste prijavljeni
 *    '403':
 *     description: Ni dovoljenja za preklic tega orderja
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Ni dovoljenja
 *    '404':
 *     description: Order ne obstaja
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Order ne obstaja
 *    '500':
 *     description: Napaka pri preklicu orderja
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri preklicu
 */

export const cancelOrder = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) return res.status(401).json({ success: false, message: 'Niste prijavljeni' });

    const { orderId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'Neveljaven orderId' });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order ne obstaja' });
    if (String(order.user) !== String(userId)) {
      return res.status(403).json({ success: false, message: 'Ni dovoljenja' });
    }

    if (order.status !== 'pending') {
      return res
        .status(200)
        .json({ success: true, message: 'Order ni pending (nič za preklicati)' });
    }

    // 🎁 refund loyalty points if pending
    if (Number(order.loyaltyPointsUsed || 0) > 0) {
      await User.updateOne(
        { _id: order.user },
        { $inc: { loyaltyPoints: Number(order.loyaltyPointsUsed) } },
      );
    }

    if (order.holdApplied) {
      await releaseAvailability({
        concertId: order.concert,
        ticketTypeId: order.ticketTypeId,
        transportOptionId: order.transportOptionId,
        qty: order.quantity,
      });
    }

    order.status = 'cancelled';
    order.holdApplied = false;
    await order.save();

    if (order.stripeSessionId) {
      await Ticket.updateOne(
        {
          'paymentDetails.transactionId': String(order.stripeSessionId),
          'paymentDetails.paymentStatus': 'pending',
        },
        { $set: { status: 'cancelled', 'paymentDetails.paymentStatus': 'failed' } },
      );
    }

    return res.status(200).json({ success: true, message: 'Order preklican' });
  } catch (err) {
    console.error('cancelOrder error:', err);
    return res
      .status(500)
      .json({ success: false, message: 'Napaka pri preklicu', error: err.message });
  }
};

/**
 * @openapi
 * /payments/sessions/{sessionId}:
 *  get:
 *   tags: [Payments]
 *   security:
 *    - jwt: []
 *   summary: Pridobi order po Stripe session ID
 *   description: Pridobi podatke o orderju na podlagi Stripe checkout session ID. Uporablja se za prikaz podatkov na success strani po plačilu.
 *   parameters:
 *    - name: sessionId
 *      in: path
 *      required: true
 *      schema:
 *       type: string
 *      example: cs_test_a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8s9T0
 *      description: Stripe checkout session ID
 *   responses:
 *    '200':
 *     description: Order uspešno pridobljen
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         order:
 *          type: object
 *          properties:
 *           _id:
 *            type: string
 *            example: 64d1f0c2e4f77b002f6d5f3a
 *           user:
 *            type: string
 *            example: 64a1b2c3d4e5f6001a2b3c4d
 *           concert:
 *            type: object
 *            properties:
 *             _id:
 *              type: string
 *             title:
 *              type: string
 *             date:
 *              type: string
 *              format: date-time
 *             venue:
 *              type: object
 *           ticketTypeId:
 *            type: string
 *           transportOptionId:
 *            type: string
 *           quantity:
 *            type: integer
 *           unitAmount:
 *            type: integer
 *            description: Cena v centih
 *           currency:
 *            type: string
 *            example: eur
 *           status:
 *            type: string
 *            enum: [pending, paid, cancelled, expired, failed]
 *           stripeSessionId:
 *            type: string
 *           stripePaymentIntentId:
 *            type: string
 *    '401':
 *     description: Uporabnik ni prijavljen
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Niste prijavljeni
 *    '403':
 *     description: Ni dovoljenja za ogled tega orderja
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Ni dovoljenja
 *    '404':
 *     description: Order za ta session_id ne obstaja
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Order za ta session_id ne obstaja
 *    '500':
 *     description: Napaka pri pridobivanju orderja
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka
 */

export const getOrderBySessionId = async (req, res) => {
  try {
    const { sessionId } = req.params;

    let order = await Order.findOne({ stripeSessionId: sessionId })
      .populate('concert', 'title date venue')
      .lean();

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order za ta session_id ne obstaja' });
    }

    if (String(order.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Ni dovoljenja' });
    }

    // sync-on-read: če je pending, preveri Stripe in finaliziraj
    if (order.status === 'pending') {
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['payment_intent'],
      });

      if (isSessionPaid(session)) {
        await finalizePaidOrder({ orderId: order._id, session });

        order = await Order.findOne({ stripeSessionId: sessionId })
          .populate('concert', 'title date venue')
          .lean();
      }
    }

    return res.status(200).json({ success: true, order });
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Napaka', error: e.message });
  }
};
