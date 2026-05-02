// controllers/auth.controller.js
const User = require('../models/User'); // Ensure the path is correct
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
require('dotenv').config();

// --- Configuration ---
// IMPORTANT: Use the environment variable for better security and flexibility
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '544554807569-eogsjmc8a1cvc8hjfciarfcbjojgqncj.apps.googleusercontent.com';
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

const JWT_SECRET = process.env.JWT_SECRET || 'YOUR_SUPER_SECRET_KEY';

// Helper function to generate JWT token
const generateToken = (id, name) => {
  return jwt.sign({ id, name }, JWT_SECRET, {
    expiresIn: '30d',
  });
};

// --- Standard Login ---
exports.loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user || !user.password) {
      return res.status(401).json({ message: 'Invalid Credentials or Google account. Please use Google Login.' });
    }

    if (await user.matchPassword(password)) {
      res.json({
        message: 'Login successful',
        token: generateToken(user._id, user.username),
        name: user.username,
        isProfileComplete: user.isProfileComplete,
      });
    } else {
      res.status(401).json({ message: 'Invalid Credentials' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error during login' });
  }
};

// --- Google Auth Handler (Step 1) ---
exports.googleAuth = async (req, res) => {
  const { credential } = req.body;

  // --- START DEBUGGING LOGS ---
  console.log('--- Incoming Google Auth Request ---');
  console.log('Verifying token against Client ID:', GOOGLE_CLIENT_ID);
  // --- END DEBUGGING LOGS ---

  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID, // Use the configured constant
    });
    
    // --- DEBUGGING LOG ---
    console.log('Token successfully verified. Proceeding with user check.');
    // --- END DEBUGGING LOG ---

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;
    
    // 1. Check if user exists by Google ID
    let user = await User.findOne({ googleId });
    
    if (user) {
      if (user.isProfileComplete) {
        // Case 1A: Existing Google user, profile complete -> Login
        return res.json({
          message: 'Login successful via Google',
          token: generateToken(user._id, user.username),
          name: user.username,
          isProfileComplete: true,
        });
      } else {
        // Case 1B: Existing Google user, profile incomplete -> Prompt completion
        return res.json({
          message: 'Profile completion required.',
          isProfileComplete: false,
          profile: { googleId, email, name, picture },
        });
      }
    }

    // 2. Check if user exists by email (to link accounts)
    user = await User.findOne({ email });

    if (user) {
      // Case 2: Existing standard user found by email. Link the account.
      user.googleId = googleId;
      user.profilePicture = picture;
      
      // 🚨 FIX for "username: Path `username` is required" 
      // Ensure the required username field is present before saving
      if (!user.username) {
          user.username = name; // Use name from Google payload
      }

      try {
          await user.save();
      } catch (dbError) {
          console.error('Mongoose validation failed during account linking:', dbError);
          // Send a specific 400 error back to the client if database fails validation
          return res.status(400).json({ message: 'Account found, but profile data is incomplete. Try standard login first.' });
      }

      if(user.isProfileComplete) {
        // Account linked, user was already complete
        return res.json({
          message: 'Account linked and logged in.',
          token: generateToken(user._id, user.username),
          name: user.username,
          isProfileComplete: true,
        });
      } else {
          // Account linked, but profile was incomplete -> Prompt completion
          return res.json({
              message: 'Account linked. Please complete registration.',
              isProfileComplete: false,
              profile: { googleId, email, name, picture },
          });
      }
    }
    
    // 3. Brand New user: Send profile data to frontend for step 2
    return res.json({
      message: 'New user detected. Please complete registration.',
      isProfileComplete: false,
      profile: { googleId, email, name, picture },
    });

  } catch (error) {
    // This catches ID token verification failure OR database errors inside the try block
    console.error('--- ID Token/DB Error in googleAuth ---');
    console.error('Verification Library Error:', error.message);
    
    res.status(401).json({ message: 'Google authentication failed. Please check your client ID configuration.' });
  }
};


// --- Profile Completion (Step 2: Google & Standard) ---
exports.completeRegistration = async (req, res) => {
  const { 
    name, email, phone, password, city, state, agreeToTerms, 
    googleId, profilePicture 
  } = req.body;
  
  if (!email || !password || !phone || !city || !state || !agreeToTerms) {
    return res.status(400).json({ message: 'Please fill all required profile fields.' });
  }
  
  // Basic password match check
  // Note: Confirm password check should ideally happen on the frontend,
  // but if included here, we need the confirmPassword field in req.body
  // We'll rely on the frontend check for simplicity.

  try {
    let user;

    if (googleId) {
        // Find user by Google ID or email (for linking/new completion)
        user = await User.findOne({ $or: [{ googleId }, { email }] });
    } else {
        // Standard registration (no googleId)
        user = await User.findOne({ email });
    }
    
    // Handle the case where the user was just created by googleAuth but is now completing
    if (user && user.isProfileComplete) {
        // Should not happen, but serves as a failsafe
        return res.status(400).json({ message: 'User already exists and profile is complete.' });
    }
    
    // Logic to update an existing linked/unlinked user or create a new one
    if (!user) {
        user = new User({
            googleId,
            profilePicture,
            email,
        });
    }

    // Update all profile fields for existing/new user
    user.username = name;
    user.phone = phone;
    user.city = city;
    user.state = state;
    user.agreeToTerms = agreeToTerms;
    user.password = password; // Hashed by the pre-save hook
    user.isProfileComplete = true; // Mark as complete

    await user.save();
    
    res.status(201).json({
      message: 'Registration complete! You are now logged in.',
      token: generateToken(user._id, user.username),
      name: user.username,
    });

  } catch (error) {
    console.error('Registration completion error:', error);
    // Mongoose validation errors can also occur here (e.g., duplicate email check)
    if (error.code === 11000) {
        return res.status(400).json({ message: 'Email already registered.' });
    }
    res.status(500).json({ message: 'Server error during registration completion.' });
  }
};