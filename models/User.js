const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: false },
    password: { type: String, required: false },
    city: { type: String },
    state: { type: String },
    agreeToTerms: { type: Boolean, required: true }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

module.exports = User;