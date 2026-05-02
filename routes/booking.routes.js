const express = require('express');
const { protect } = require('../middleware/auth');
const bookingController = require('../controller/booking.controller');

const router = express.Router();

// All routes here are protected and require a valid JWT token

// POST /api/bookings/request - Place a new request
router.post('/request', protect, bookingController.createBookingRequest);

// GET /api/bookings/my-requests - Get requests sent by the current user (Renter View)
router.get('/my-requests', protect, bookingController.getMySentRequests);

// GET /api/bookings/owner-requests - Get requests received by the current user (Owner View)
router.get('/owner-requests', protect, bookingController.getOwnerReceivedRequests);

// PATCH /api/bookings/status/:bookingId - Accept or Reject a request
router.patch('/status/:bookingId', protect, bookingController.updateBookingStatus);

module.exports = router;