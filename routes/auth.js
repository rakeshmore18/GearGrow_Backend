// routes/auth.routes.js
const express = require('express');
const { loginUser, googleAuth, completeRegistration } = require('../controller/authController');

const router = express.Router();

// Standard Login
router.post('/login', loginUser);

// STEP 1: Google OAuth Endpoint
router.post('/google', googleAuth);

// STEP 2: Profile Completion Endpoint (used after Google OAuth)
// Also functions as a traditional registration if you remove Google fields in the frontend.
router.post('/complete-registration', completeRegistration);
router.post('/register', completeRegistration);

module.exports = router;