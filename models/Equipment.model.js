const mongoose = require('mongoose');

const EquipmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  category: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  specifications: {
    brand: { type: String },
    model: { type: String },
    year: { type: Number },
    condition: {
      type: String,
      // FIX: Added 'good', 'fair', 'used', 'excellent' to the allowed enum values
      enum: ['new', 'excellent', 'good', 'fair', 'used'], 
      required: true,
    },
  },
  location: {
    city: { type: String, required: true },
    state: { type: String, required: true },
  },
  availability: {
    forSale: { type: Boolean, default: false },
    forRent: { type: Boolean, default: false },
  },
  pricing: {
    sale: { type: Number, required: function() { return this.availability.forSale; } },
    rentPerDay: { type: Number, required: function() { return this.availability.forRent; } },
  },
  images: {
    type: [String], // Array of Supabase URLs
    required: true,
    validate: [v => v.length > 0, 'Equipment must have at least one image.'],
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: true,
});

const EquipmentModel = mongoose.model('Equipment', EquipmentSchema);

module.exports = EquipmentModel;

