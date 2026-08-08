// File: models/EquipmentModel.js
const mongoose = require('mongoose');

const equipmentSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true 
    },
    category: { 
        type: String, 
        required: true 
    },
    description: { 
        type: String, 
        required: true 
    },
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
        rentPerDay: Number,
        rentPerHectare: Number
    },
    images: [String], // <--- CORRECT COMMA
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
});

const EquipmentModel = mongoose.model('Equipment', equipmentSchema);

module.exports = EquipmentModel;