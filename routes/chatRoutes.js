const express = require("express");
const { accessChat, fetchChats } = require("../controller/chatController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.route("/").post( accessChat);
router.route("/").get( fetchChats); // NEW ROUTE

module.exports = router;
