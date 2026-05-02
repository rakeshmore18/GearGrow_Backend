// controllers/user.controller.js (Create this new file)

const User = require('../models/User');

exports.getUserProfile = async (req, res) => {
    // req.user is populated by the 'protect' middleware
    if (req.user) {
        // We only return the necessary, non-sensitive fields
        res.json({
            _id: req.user._id,
            username: req.user.username,
            email: req.user.email,
            phone: req.user.phone,
            city: req.user.city,
            state: req.user.state,
            profilePicture: req.user.profilePicture,
            status: req.user.status,
            isProfileComplete: req.user.isProfileComplete,
            createdAt: req.user.createdAt,
        });
    } else {
        // This should not be reached if middleware is correct, but serves as fallback
        res.status(404).json({ message: 'User not found' });
    }
};