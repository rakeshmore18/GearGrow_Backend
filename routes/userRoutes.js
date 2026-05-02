const express = require("express");
const { allUsers, getMe } = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Both routes are protected
router.route("/").get(protect, allUsers);
router.route("/me").get(protect, getMe);

module.exports = router;
