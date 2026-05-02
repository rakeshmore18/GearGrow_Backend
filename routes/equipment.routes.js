// backend/routes/equipment.routes.js
const express = require('express');
const { protect } = require('../middleware/auth');
const equipmentController = require('../controller/equipment.controller'); 
const bookingController = require('../controller/booking.controller');
const upload = require('../config/multer'); // Import the multer middleware
const router = express.Router();

// GET /api/equipment/my (Protected - FIX)
router.get('/equipment/my', protect, equipmentController.getMyEquipment);

// GET /api/equipment (Public browsing)
router.get('/equipment', equipmentController.getAllEquipment);

// GET /api/equipment/:id (Public view of single equipment)
router.get('/equipment/:id', equipmentController.getEquipmentById);

// GET /api/equipment/:id/bookings (Public view of booked dates)
router.get('/equipment/:id/bookings', bookingController.getBookingsForEquipment);

// POST /api/equipment (Protected for adding new equipment)


// DELETE /api/equipment/:id (Protected for deletion)
router.delete('/equipment/:id', protect, equipmentController.deleteEquipment);

router.post(
    "/equipment", 
    protect, 
    upload.array("images", 3), // <-- This middleware populates req.files and req.body
    equipmentController.addEquipment // <-- Your controller
);
module.exports = router;
