// config/db.js
const mongoose = require("mongoose");

const MONGO_URI = "mongodb://localhost:2701/adminGrear";

const connect = () => {
  mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ Connected to MongoDB Atlas"))
    .catch(err => console.error("❌ MongoDB connection error:", err));
};

module.exports = { connect };
