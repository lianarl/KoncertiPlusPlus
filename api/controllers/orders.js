import Order from '../models/order.js';
import mongoose from 'mongoose';

/**
 * @openapi
 * /orders:
 *  get:
 *   summary: Get all orders
 *   description: Retrieve paginated list of all orders with optional filters (admin only)
 *   tags: [Orders]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: query
 *      name: page
 *      schema:
 *       type: integer
 *       default: 1
 *      example: 1
 *    - in: query
 *      name: limit
 *      schema:
 *       type: integer
 *       default: 30
 *      example: 30
 *    - in: query
 *      name: search
 *      schema:
 *       type: string
 *      example: "John"
 *    - in: query
 *      name: status
 *      schema:
 *       type: string
 *       enum: [pending, paid, cancelled, expired, failed]
 *      example: "paid"
 *   responses:
 *    '200':
 *     description: Successfully retrieved orders
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         data:
 *          type: array
 *          items:
 *           $ref: '#/components/schemas/Order'
 *         pagination:
 *          type: object
 *          properties:
 *           total:
 *            type: integer
 *           page:
 *            type: integer
 *           totalPages:
 *            type: integer
 *    '400':
 *     description: Bad Request - invalid parameters.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Invalid parameters."
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '403':
 *     description: Forbidden - admin access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za izvedbo te akcije."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        message: "Prišlo je do napake pri vračanju podatkov iz baze."
 */
const getAllOrders = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 30;
    const search = req.query.search || '';
    const status = req.query.status || '';

    const offset = (page - 1) * limit;

    const { orders, totalCount } = await Order.getPaginated({
      offset,
      limit,
      search,
      status,
    });

    res.status(200).json({
      success: true,
      data: orders,
      pagination: {
        total: totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({
      success: false,
      message: 'Prišlo je do napake pri pridobivanju orderjev.',
    });
  }
};

/**
 * @openapi
 * /orders/{orderId}/status:
 *  put:
 *   summary: Update order status
 *   description: Update the status of an order (admin only). Can change status to paid, cancelled, expired, or failed.
 *   tags: [Orders]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: orderId
 *      required: true
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      example: "507f1f77bcf86cd799439011"
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       properties:
 *        status:
 *         type: string
 *         enum: [pending, paid, cancelled, expired, failed]
 *         example: "paid"
 *       required:
 *        - status
 *   responses:
 *    '200':
 *     description: Order status successfully updated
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
 *          example: "Status orderja posodobljen."
 *         data:
 *          $ref: '#/components/schemas/Order'
 *    '400':
 *     description: Bad Request - invalid orderId or status.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       examples:
 *        invalid id:
 *         value:
 *          success: false
 *          message: "Neveljaven ID orderja."
 *        invalid status:
 *         value:
 *          success: false
 *          message: "Neveljaven status."
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '403':
 *     description: Forbidden - admin access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za izvedbo te akcije."
 *    '404':
 *     description: Order not found.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Order ne obstaja."
 *    '500':
 *     description: Server error.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Prišlo je do napake pri posodabljanju statusa."
 */
const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'Neveljaven ID orderja.' });
    }

    const validStatuses = ['pending', 'paid', 'cancelled', 'expired', 'failed'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Neveljaven status.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order ne obstaja.' });
    }

    order.status = status;
    if (status === 'paid' && !order.paidAt) {
      order.paidAt = new Date();
      order.holdApplied = false;
    }
    await order.save();

    console.log(`✅ Order ${orderId} status changed to: ${status}`);

    res.status(200).json({
      success: true,
      message: 'Status orderja posodobljen.',
      data: order,
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({
      success: false,
      message: 'Prišlo je do napake pri posodabljanju statusa.',
    });
  }
};

/**
 * @openapi
 * /orders/{orderId}:
 *  delete:
 *   summary: Delete an order
 *   description: Permanently delete an order (admin only). Use with caution.
 *   tags: [Orders]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: orderId
 *      required: true
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      example: "507f1f77bcf86cd799439011"
 *   responses:
 *    '200':
 *     description: Order successfully deleted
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
 *          example: "Order izbrisan."
 *    '400':
 *     description: Bad Request - invalid orderId.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Neveljaven ID orderja."
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '403':
 *     description: Forbidden - admin access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za izvedbo te akcije."
 *    '404':
 *     description: Order not found.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Order ne obstaja."
 *    '500':
 *     description: Server error.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Prišlo je do napake pri brisanju orderja."
 */
const deleteOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'Neveljaven ID orderja.' });
    }

    const order = await Order.findByIdAndDelete(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order ne obstaja.' });
    }

    console.log(`🗑️ Order ${orderId} deleted`);

    res.status(200).json({
      success: true,
      message: 'Order izbrisan.',
    });
  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({
      success: false,
      message: 'Prišlo je do napake pri brisanju orderja.',
    });
  }
};

export default {
  getAllOrders,
  updateOrderStatus,
  deleteOrder,
};
