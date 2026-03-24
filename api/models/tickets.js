import mongoose from 'mongoose';

/**
 * @openapi
 * components:
 *  schemas:
 *   Ticket:
 *    type: object
 *    description: Scheme for tickets purchased by users for concerts
 *    properties:
 *     _id:
 *      type: string
 *      description: Unique identifier for the ticket
 *      example: 64c9d4e5f5g88c003g7e6f0b
 *     concert:
 *      type: string
 *      description: Reference to the concert associated with the ticket
 *      $ref: '#/components/schemas/Concert'
 *     user:
 *      type: string
 *      description: Reference to the user who purchased the ticket
 *      $ref: '#/components/schemas/User'
 *     quantity:
 *      type: integer
 *      description: Number of tickets purchased
 *      minimum: 1
 *      maximum: 10
 *      example: 2
 *     ticketIncluded:
 *      type: boolean
 *      description: Indicates if the ticket for the concert is included
 *      example: true
 *     ticketDetails:
 *      type: object
 *      description: Details of the ticket if included
 *      properties:
 *       ticketType:
 *        type: string
 *        description: Type of the ticket
 *        enum: [standard, vip, standing, seated]
 *        example: vip
 *       ticketPrice:
 *        type: number
 *        description: Price of the ticket
 *        minimum: 0
 *        example: 50.0
 *      example:
 *       ticketType: vip
 *       ticketPrice: 50.0
 *     transportIncluded:
 *      type: boolean
 *      description: Indicates if transport is included
 *      example: false
 *     transportDetails:
 *      type: object
 *      description: Details of the transport if included
 *      properties:
 *       lineName:
 *        type: string
 *        description: Name of the transport line
 *        example: City Express
 *       boardingStop:
 *        type: object
 *        description: Boarding stop details
 *        properties:
 *         city:
 *          type: string
 *          description: City of the boarding stop
 *          example: Ljubljana
 *         departureTime:
 *          type: string
 *          format: date-time
 *          description: Departure time from the boarding stop
 *          example: 2023-08-01T10:00:00Z
 *         address:
 *          type: string
 *          description: Address of the boarding stop
 *          example: Main Street 123
 *        example:
 *         city: Ljubljana
 *         departureTime: 2023-08-01T10:00:00Z
 *         address: Main Street 123
 *       transportPrice:
 *        type: number
 *        description: Price of the transport
 *        minimum: 0
 *        example: 20.0
 *      example:
 *       lineName: City Express
 *       boardingStop:
 *        city: Ljubljana
 *        departureTime: 2023-08-01T10:00:00Z
 *        address: Main Street 123
 *       transportPrice: 20.0
 *     totalPrice:
 *      type: number
 *      description: Total price of the ticket purchase
 *      minimum: 0
 *      example: 100.0
 *     loyaltyPointsUsed:
 *      type: number
 *      description: Loyalty points used for the purchase
 *      minimum: 0
 *      example: 10
 *     loyaltyPointsEarned:
 *      type: number
 *      description: Loyalty points earned from the purchase
 *      minimum: 0
 *      example: 5
 *     paymentDetails:
 *      type: object
 *      description: Payment details for the ticket purchase
 *      properties:
 *       paymentMethod:
 *        type: string
 *        description: Method of payment
 *        enum: [credit-card, blockchain]
 *        example: credit-card
 *       paymentStatus:
 *        type: string
 *        description: Status of the payment
 *        enum: [pending, completed, failed, refunded]
 *        example: completed
 *       transactionId:
 *        type: string
 *        description: Transaction ID from the payment system
 *        example: TX123456789
 *       blockchainTxHash:
 *        type: string
 *        description: Blockchain transaction hash if paid via blockchain
 *        example: 0xabc123def456ghi789jkl012mno345pqrs678tuv901wxyz234abcd567efgh890
 *       purchaseDate:
 *        type: string
 *        format: date-time
 *        description: Date when the purchase was made
 *        example: 2023-08-01T09:00:00Z
 *      example:
 *       paymentMethod: credit-card
 *       paymentStatus: completed
 *       transactionId: TX123456789
 *       blockchainTxHash: 0xabc123def456ghi789jkl012mno345pqrs678tuv901wxyz234abcd567efgh890
 *       purchaseDate: 2023-08-01T09:00:00Z
 *     qrCode:
 *      type: string
 *      description: Unique QR code for the ticket
 *      example: TICKET-64c9d4e5f5g88c003g7e6f0b-1700000000000
 *     status:
 *      type: string
 *      description: Status of the ticket
 *      enum: [active, used, cancelled, refunded]
 *      example: active
 *     purchaseDate:
 *      type: string
 *      format: date-time
 *      description: Date when the ticket was purchased
 *      example: 2023-08-01T09:00:00Z
 *     refundDate:
 *      type: string
 *      format: date-time
 *      description: Date when the ticket was refunded
 *      example: 2023-08-05T10:00:00Z
 *     refundReason:
 *      type: string
 *      description: Reason for the ticket refund
 *      example: Event cancelled
 *    required:
 *    - _id
 *    - concert
 *    - user
 *    - quantity
 *    - ticketIncluded
 *    - transportIncluded
 *    - totalPrice
 *    - loyaltyPointsUsed
 *    - loyaltyPointsEarned
 *    - paymentDetails
 *    - qrCode
 *    - status
 *    - refundDate
 *    - refundReason
 */

// KO OMENJAM TICKET V KOMENTARJIH JE TO MISLJENO KOT VSTOPNICA KI JE LAHKO TREH VRST (samo vstopnica, samo prevoz, vstopnica + prevoz), ticket je nadrazred za vse te vrste
// KO JE OMENJENA VSTOPNICA JE TO MISLJENO KOT ENA VRSTA VSTOPNICE (npr. vip, standard, sedezna, stoječa, itd.)
// KO JE OMENJEN PREVOZ JE TO MISLJENO KOT PREVOZ (npr. avtobusni prevoz na koncert in nazaj)

// shema ticketa, glej ticket_list.html ticket_card.html, pazi to ni isto kot concert.card ceprav je podobna kartica za koncert
const ticketSchema = new mongoose.Schema({
  concert: {
    // referenca na koncert
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Concert',
    required: [true, 'Refenca na koncert je obvezna'],
  },
  user: {
    // referenca na uporabnika ki je kupil vstopnico
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Refenca na uporabnika je obvezna'],
  },
  quantity: {
    // stevilo ticketov, lahko kupi npr. vec istih ticketov naenkrat ko to izbere (npr. 2x vip s prevozom od ljubljane), ali samo prevoz iz  Celja
    type: Number,
    required: [true, 'Količina je obvezna'],
    min: [1, 'Količina mora biti vsaj 1'],
    max: [10, 'Ne morete kupiti več kot 10 vstopnic naenkrat'], // !!!!!!!!!OMEJITEV KONCERTOV
  },
  // preimenuj ticket za vstopnico
  ticketIncluded: {
    // ali je VSTOPNICA za koncert vkljucena
    type: Boolean,
    default: false,
  },
  ticketDetails: {
    // podrobnosti VSTOPNICE brez prevoza
    ticketType: {
      // podobno kot pri zanru naredi sifrante
      // tip VSTOPNICE (standard, vip, sedezna, stoječa, itd.)
      type: String,
      //required: [true, 'Vrsta vstopnice je obvezna'],
      enum: ['standard', 'vip', 'standing', 'seated'],
    },
    ticketPrice: {
      // cena posamezne VSTOPNICE brez prevoza
      type: Number,
      //required: [true, 'Cena vstopnice je obvezna'],
      min: [0, 'Cena ne more biti negativna'],
    },
  },
  transportIncluded: {
    // ali je PREVOZ vkljucen
    type: Boolean,
    default: false,
  },
  transportDetails: {
    // podrobnosti PREVOZA brez vstopnice
    lineName: String, // ime linije prevoza isto kot v concert modelu
    boardingStop: {
      // mesto vkrcanja, cas vkrcanja, tocen naslov
      city: String,
      departureTime: String,
      address: String,
    },
    transportPrice: {
      // cena PREVOZA brez vstopnice
      type: Number,
      //required: [true, 'Cena prevoza je obvezna'],
      min: 0,
    },
  },
  totalPrice: {
    // skupna cena (vstopnica + prevoz) lahko je samo prevoz ali samo vstopnica ali pa oboje, bistvo je da lahko kupis odenkrat vec vestopnic ampak morajo met vse isto
    // torej vse mora bit isto da lhku kupis dve iste vozovnice, tako ne rabis kosaric na strani
    // ker je malo verjetno da bo kdo kupil razlicne vstopnice za isti koncert v istem nakupu
    type: Number,
    required: [true, 'Skupna cena je obvezna'],
    min: [0, 'Skupna cena ne more biti negativna'],
  },
  loyaltyPointsUsed: {
    // uporabljene tocke zvestobe za ta nakup
    type: Number,
    default: 0,
    min: 0,
  },
  loyaltyPointsEarned: {
    // pridobljene tocke zvestobe za ta nakup
    type: Number,
    default: 0,
    min: 0,
  },
  // placilni podatki
  paymentDetails: {
    // Nacin placila (glej checkout.html)
    paymentMethod: {
      type: String,
      enum: ['credit-card', 'blockchain'],
      required: [true, 'Način plačila je obvezen'],
    },
    // Status placila (glej admin_ticket_sold.html)
    paymentStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending',
    },
    transactionId: String, // ID transakcije (iz placilnega sistema)
    blockchainTxHash: String, // Hash transakcije (ce je placano preko blockchaina)
    purchaseDate: {
      // Datum nakupa (premikanje iz zunanjega polja)
      type: Date,
      default: Date.now,
    },
  },
  qrCode: String, // unikatna koda za vstopnico (lahko se uporabi za generiranje QR kode)
  status: {
    // status ticketa glej hmm nimamo tega htmlja unlucky, ocitno bomo pa rabli admin_ticket_list.html da lahko obkljukas ce je bila uporabljena npr ob vstopu v avtobus
    // npr prek qrkode ali kaj podobnega
    type: String,
    enum: ['pending', 'active', 'used', 'cancelled', 'refunded'],
    default: 'active',
  },
  refundDate: Date, // datum vracila ce je bil ticket vrnjen
  refundReason: String, // razlaga za vračilo ce je bil ticket vrnjen
});

// generira qrCode pred shranjevanjem ce je nov ticket
ticketSchema.pre('save', function (next) {
  if (this.isNew && !this.qrCode) {
    this.qrCode = `TICKET-${this._id}-${Date.now()}`;
  }
  next();
});

// ujemanje skupne cene pred shranjevanjem
ticketSchema.pre('save', function (next) {
  let calculatedTotal = 0;

  if (this.ticketIncluded) {
    calculatedTotal += this.ticketDetails.ticketPrice * this.quantity;
  }

  if (this.transportIncluded) {
    calculatedTotal += this.transportDetails.transportPrice * this.quantity;
  }

  // 🎁 loyaltyPointsUsed = centi (111 -> 1.11€)
  calculatedTotal -= Number(this.loyaltyPointsUsed || 0) / 100;

  // zaokroži na 2 decimalki, da ni floating čudnosti
  calculatedTotal = Number(calculatedTotal.toFixed(2));

  // toleranca 0.01
  if (Math.abs(this.totalPrice - calculatedTotal) > 0.01) {
    return next(
      new Error(
        `Celotna cena se ne ujema. Pričakovana ${calculatedTotal.toFixed(2)}€, dobili ${this.totalPrice.toFixed(2)}€`,
      ),
    );
  }

  next();
});

// STATIC METHOD: get paginated tickets
ticketSchema.statics.getPaginated = async function ({ offset, limit, search, status }) {
  const query = {};

  if (status) {
    query.status = status;
  }

  // Search by concert title or user email
  if (search) {
    const Concert = mongoose.model('Concert');
    const User = mongoose.model('User');

    const [concerts, users] = await Promise.all([
      Concert.find({ title: { $regex: search, $options: 'i' } })
        .select('_id')
        .lean(),
      User.find({ email: { $regex: search, $options: 'i' } })
        .select('_id')
        .lean(),
    ]);

    query.$or = [
      { concert: { $in: concerts.map((c) => c._id) } },
      { user: { $in: users.map((u) => u._id) } },
    ];
  }

  const [tickets, totalCount] = await Promise.all([
    this.find(query)
      .populate('concert', 'title date venue')
      .populate('user', 'username email')
      .select('+paymentDetails.paymentMethod')
      .sort({ 'paymentDetails.purchaseDate': -1 })
      .skip(offset)
      .limit(limit)
      .lean(),
    this.countDocuments(query),
  ]);

  return { tickets, totalCount };
};

export default mongoose.model('Ticket', ticketSchema, 'tickets'); // ime modela je Ticket ime zbirke (collection v mongo bazi) pa tickets
