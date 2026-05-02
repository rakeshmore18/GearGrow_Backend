// routes/user.routes.js

const express = require('express');
const { protect } = require('../middleware/auth');
const { getUserProfile } = require('../controller/userController');

const router = express.Router();

// Route: GET /api/profile
// Access: Private (requires JWT)
router.route('/profile').get(protect, getUserProfile);

module.exports = router;