import Ticket from '../models/tickets.js';
import analyticsService from '../services/analytics.js';

/**
 * @openapi
 * /tickets:
 *  get:
 *   summary: Get all tickets
 *   description: Retrieve paginated list of all tickets with optional filters (admin only)
 *   tags: [Tickets]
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
 *       enum: [active, used, cancelled, refunded]
 *      example: "active"
 *   responses:
 *    '200':
 *     description: Successfully retrieved tickets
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
 *           $ref: '#/components/schemas/Ticket'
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
 *     description: Bad Request - invalid timeframe parameter.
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
 *        message: "Prislo je do napake pri vračanju podatkov iz baze."
 */
const getAllTickets = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 30;
    const search = req.query.search || '';
    const status = req.query.status || '';

    const offset = (page - 1) * limit;

    const { tickets, totalCount } = await Ticket.getPaginated({
      offset,
      limit,
      search,
      status,
    });

    res.status(200).json({
      success: true,
      data: tickets,
      pagination: {
        total: totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching tickets:', error);
    res.status(500).json({
      success: false,
      message: 'Prišlo je do napake pri pridobivanju vstopnic.',
    });
  }
};

/**
 * @openapi
 * /tickets/{ticketId}/status:
 *  put:
 *   summary: Update ticket status
 *   description: Update the status of a ticket (admin only). Automatically updates analytics.
 *   tags: [Tickets]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: ticketId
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
 *       required:
 *        - status
 *       properties:
 *        status:
 *         type: string
 *         enum: [active, used, cancelled, refunded]
 *         example: "used"
 *   responses:
 *    '200':
 *     description: Successfully updated ticket status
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
 *           $ref: '#/components/schemas/Ticket'
 *    '400':
 *     description: Bad Request - invalid status.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Neveljaven status."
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
 *        message: "Prislo je do napake pri vračanju podatkov iz baze."
 */
const updateTicketStatus = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { status } = req.body;

    if (!['active', 'used', 'cancelled', 'refunded'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Neveljaven status.',
      });
    }

    // Get ticket before update to check previous status
    const oldTicket = await Ticket.findById(ticketId);

    if (!oldTicket) {
      return res.status(404).json({
        success: false,
        message: 'Vstopnica ni bila najdena.',
      });
    }

    const ticket = await Ticket.findByIdAndUpdate(
      ticketId,
      { status },
      { new: true, runValidators: true },
    );

    // If ticket is refunded or cancelled, decrease revenue and ticketsSold in analytics
    if ((status === 'refunded' || status === 'cancelled') && oldTicket.status === 'active') {
      // Decrement ticketsSold by quantity
      await analyticsService.incrementField('ticketsSold', -oldTicket.quantity);

      // Decrement revenue by totalPrice
      await analyticsService.incrementField('revenue', -oldTicket.totalPrice);

      // Update topConcerts for this concert
      if (oldTicket.concert) {
        await analyticsService.editTopConcertArray(oldTicket.concert, -oldTicket.quantity);
      }

      console.log(
        `Ticket ${ticketId} ${status}, analytics updated: -${oldTicket.quantity} tickets, -€${oldTicket.totalPrice} revenue`,
      );
    }

    res.status(200).json({
      success: true,
      message: 'Status vstopnice uspešno posodobljen.',
      data: ticket,
    });
  } catch (error) {
    console.error('Error updating ticket status:', error);
    res.status(500).json({
      success: false,
      message: 'Prišlo je do napake pri posodabljanju statusa.',
    });
  }
};

/** @openapi
 * /tickets/{ticketId}:
 *  delete:
 *   summary: Delete ticket
 *   description: Delete a ticket by ID (admin only)
 *   tags: [Tickets]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: ticketId
 *      required: true
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      example: "507f1f77bcf86cd799439011"
 *   responses:
 *    '200':
 *     description: Successfully deleted ticket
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
 *          example: "Vstopnica uspešno izbrisana."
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
 *        message: "Prislo je do napake pri brisanju vstopnice."
 */

// DELETE /api/tickets/:ticketId - delete ticket (admin)
const deleteTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;

    const ticket = await Ticket.findByIdAndDelete(ticketId);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Vstopnica ni bila najdena.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Vstopnica uspešno izbrisana.',
    });
  } catch (error) {
    console.error('Error deleting ticket:', error);
    res.status(500).json({
      success: false,
      message: 'Prišlo je do napake pri brisanju vstopnice.',
    });
  }
};

export default {
  getAllTickets,
  updateTicketStatus,
  deleteTicket,
};
