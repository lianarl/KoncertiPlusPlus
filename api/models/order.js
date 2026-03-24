import mongoose from 'mongoose';

/**
 * @openapi
 * components:
 *  schemas:
 *   Order:
 *    type: object
 *    description: Schema for an order.
 *    properties:
 *     _id:
 *      type: string
 *      description: Unique identifier for the order
 *      example: 64b7c2f5c9e77b001f5d4e8b
 *     user:
 *      type: string
 *      description: Reference to the user who placed the order
 *      $ref: '#/components/schemas/User'
 *     concert:
 *      type: string
 *      description: Reference to the concert associated with the order
 *      $ref: '#/components/schemas/Concert'
 *     ticketTypeId:
 *      type: string
 *      description: Identifier for the type of ticket purchased
 *      example: 64b7c3a5d1e77b001f5d4e8c
 *     transportOptionId:
 *      type: string
 *      description: Identifier for the selected transport option
 *      example: 64b7c3f2a9e77b001f5d4e8d
 *     transportUnitAmount:
 *      type: integer
 *      description: Cost of the selected transport option in cents
 *      example: 1500
 *     quantity:
 *      type: integer
 *      description: Number of tickets purchased
 *      example: 2
 *     unitAmount:
 *      type: integer
 *      description: Price per ticket in cents
 *      example: 4500
 *     currency:
 *      type: string
 *      description: Currency code for the transaction
 *      example: eur
 *     status:
 *      type: string
 *      description: Current status of the order
 *      enum: [pending, paid, cancelled, expired, failed]
 *      example: paid
 *     stripeSessionId:
 *      type: string
 *      description: Stripe session identifier for the payment
 *      example: cs_test_a1b2c3d4e5f6g7h8i9j0
 *     stripePaymentIntentId:
 *      type: string
 *      description: Stripe payment intent identifier
 *      example: pi_1F4Y2e2eZvKYlo2C3D4E5F6G
 *     holdApplied:
 *      type: boolean
 *      description: Indicates if a hold has been applied to the order
 *      example: false
 *     expiresAt:
 *      type: string
 *      format: date-time
 *      description: Expiration date and time of the order
 *      example: 2023-08-01T12:00:00.000Z
 *     paidAt:
 *      type: string
 *      format: date-time
 *      description: Date and time when the order was paid
 *      example: 2023-08-01T12:30:00.000Z
 *     emailNotifications:
 *      type: object
 *      description: Timestamps for email notifications sent regarding the order
 *      properties:
 *       pendingSentAt:
 *        type: string
 *        format: date-time
 *        description: Timestamp when the pending email was sent
 *        example: 2023-08-01T12:05:00.000Z
 *       paidSentAt:
 *        type: string
 *        format: date-time
 *        description: Timestamp when the paid email was sent
 *        example: 2023-08-01T12:35:00.000Z
 *    required:
 *    - _id
 *    - user
 *    - concert
 *    - ticketTypeId
 *    - quantity
 *    - unitAmount
 *    - currency
 *    - status
 *    - stripeSessionId
 *    - stripePaymentIntentId
 *    - holdApplied
 *    - expiresAt
 *    - paidAt
 *    - emailNotifications
 */

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Types.ObjectId, ref: 'User', required: true },
    concert: { type: mongoose.Types.ObjectId, ref: 'Concert', required: true },

    ticketTypeId: { type: mongoose.Types.ObjectId, required: true },
    transportOptionId: { type: mongoose.Types.ObjectId, default: null },
    transportUnitAmount: { type: Number, default: 0 },

    quantity: { type: Number, required: true, min: 1 },

    unitAmount: { type: Number, required: true, min: 0 }, // cents
    currency: { type: String, default: 'eur' },

    status: {
      type: String,
      enum: ['pending', 'paid', 'cancelled', 'expired', 'failed'],
      default: 'pending',
    },

    stripeSessionId: { type: String, index: true },
    stripePaymentIntentId: { type: String, index: true },

    loyaltyPointsUsed: { type: Number, default: 0, min: 0 },
    loyaltyPointsEarned: { type: Number, default: 0, min: 0 },

    holdApplied: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null },

    paidAt: { type: Date, default: null },
    emailNotifications: {
      pendingSentAt: { type: Date, default: null },
      paidSentAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ concert: 1, createdAt: -1 });

orderSchema.statics.getPaginated = async function ({ offset, limit, search, status }) {
  const query = {};

  // Filter by status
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

  const [orders, totalCount] = await Promise.all([
    this.find(query)
      .populate('concert', 'title date venue')
      .populate('user', 'username email')
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .lean(),
    this.countDocuments(query),
  ]);

  return { orders, totalCount };
};

export default mongoose.model('Order', orderSchema, 'orders');
