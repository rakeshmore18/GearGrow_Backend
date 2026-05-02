// filepath: models/Equipment.js
const mongoose = require("mongoose");

const equipmentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String },

  specifications: {
    brand: String,
    model: String,
    year: Number,
    condition: String
  },

  location: {
    city: String,
    state: String
  },

  availability: {
    forSale: { type: Boolean, default: false },
    forRent: { type: Boolean, default: false }
  },

  pricing: {
    sale: Number,
    rentPerDay: Number
  },

  images: [String],

  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });
