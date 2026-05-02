const User = require("../models/userModel");

// GET /api/user?search=...
const allUsers = async (req, res) => {
  const keyword = req.query.search
    ? {
        $or: [
          { username: { $regex: req.query.search, $options: "i" } },
          { email: { $regex: req.query.search, $options: "i" } },
        ],
      }
    : {};

  const users = await User.find(keyword).find({ _id: { $ne: req.user._id } });
  res.send(users);
};

// GET /api/user/me
const getMe = async (req, res) => {
  // The 'protect' middleware already attached the user to the request object
  res.status(200).json(req.user);
};

module.exports = { allUsers, getMe };
