const mongoose = require('mongoose');

const recommendationSchema = new mongoose.Schema({
  // e.g., 'Kharif' (June-Oct), 'Rabi' (Oct-Mar), 'Zaid' (Mar-June)
  season: { type: String, required: true },
  
  // You can make this region-specific, e.g., 'Maharashtra'
  region: { type: String, required: true }, 

  // e.g., 'Sugarcane', 'Cotton', 'Wheat'
  crop: { type: String, required: true },
  
  // e.g., 'Sowing', 'Harvesting', 'Irrigation'
  activity: { type: String, required: true },
  
  // The category of equipment to recommend, must match your EquipmentModel
  equipmentCategory: { type: String, required: true }
});

const Recommendation = mongoose.model('Recommendation', recommendationSchema);
module.exports = Recommendation;