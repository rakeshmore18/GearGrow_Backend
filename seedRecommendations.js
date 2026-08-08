require('dotenv').config();
const mongoose = require('mongoose');
const Recommendation = require('./models/Recommendation');

const MONGO_URI = 'mongodb://127.0.0.1:27017/GearGrow';

const recommendations = [
  // ── Kharif Season (June–October) ──
  { season: 'Kharif', region: 'Maharashtra', crop: 'Rice',     activity: 'Transplanting', equipmentCategory: 'Paddy Transplanter' },
  { season: 'Kharif', region: 'Maharashtra', crop: 'Cotton',   activity: 'Sowing',        equipmentCategory: 'Tractor' },
  { season: 'Kharif', region: 'Maharashtra', crop: 'Soybean',  activity: 'Spraying',      equipmentCategory: 'Sprayer' },
  { season: 'Kharif', region: 'Maharashtra', crop: 'Sugarcane',activity: 'Soil Prep',     equipmentCategory: 'Rotavator' },
  { season: 'Kharif', region: 'Maharashtra', crop: 'Maize',    activity: 'Soil Prep',     equipmentCategory: 'Cultivator' },

  { season: 'Kharif', region: 'Punjab',       crop: 'Rice',    activity: 'Harvesting',    equipmentCategory: 'Combine Harvester' },
  { season: 'Kharif', region: 'Punjab',       crop: 'Maize',   activity: 'Sowing',        equipmentCategory: 'Tractor' },
  { season: 'Kharif', region: 'Punjab',       crop: 'Rice',    activity: 'Transplanting', equipmentCategory: 'Paddy Transplanter' },
  { season: 'Kharif', region: 'Punjab',       crop: 'Rice',    activity: 'Land Prep',     equipmentCategory: 'Laser Land Leveler' },

  { season: 'Kharif', region: 'Uttar Pradesh', crop: 'Rice',   activity: 'Sowing',        equipmentCategory: 'Tractor' },
  { season: 'Kharif', region: 'Uttar Pradesh', crop: 'Cotton', activity: 'Spraying',      equipmentCategory: 'Sprayer' },
  { season: 'Kharif', region: 'Uttar Pradesh', crop: 'Maize',  activity: 'Soil Prep',     equipmentCategory: 'Rotavator' },
  { season: 'Kharif', region: 'Uttar Pradesh', crop: 'Rice',   activity: 'Harvesting',    equipmentCategory: 'Combine Harvester' },

  // ── Rabi Season (October–March) ──
  { season: 'Rabi', region: 'Maharashtra', crop: 'Wheat',      activity: 'Sowing',        equipmentCategory: 'Seed Drill' },
  { season: 'Rabi', region: 'Maharashtra', crop: 'Chickpea',   activity: 'Soil Prep',     equipmentCategory: 'Tractor' },
  { season: 'Rabi', region: 'Maharashtra', crop: 'Onion',      activity: 'Soil Prep',     equipmentCategory: 'Rotavator' },
  { season: 'Rabi', region: 'Maharashtra', crop: 'Wheat',      activity: 'Spraying',      equipmentCategory: 'Sprayer' },

  { season: 'Rabi', region: 'Punjab',      crop: 'Wheat',      activity: 'Harvesting',    equipmentCategory: 'Wheat Harvester' },
  { season: 'Rabi', region: 'Punjab',      crop: 'Wheat',      activity: 'Sowing',        equipmentCategory: 'Seed Drill' },
  { season: 'Rabi', region: 'Punjab',      crop: 'Mustard',    activity: 'Soil Prep',     equipmentCategory: 'Tractor' },
  { season: 'Rabi', region: 'Punjab',      crop: 'Wheat',      activity: 'Fertilizing',   equipmentCategory: 'Fertilizer Spreader' },

  { season: 'Rabi', region: 'Uttar Pradesh', crop: 'Wheat',    activity: 'Soil Prep',     equipmentCategory: 'Tractor' },
  { season: 'Rabi', region: 'Uttar Pradesh', crop: 'Pea',      activity: 'Sowing',        equipmentCategory: 'Seed Drill' },
  { season: 'Rabi', region: 'Uttar Pradesh', crop: 'Wheat',    activity: 'Threshing',     equipmentCategory: 'Thresher' },
  { season: 'Rabi', region: 'Uttar Pradesh', crop: 'Mustard',  activity: 'Spraying',      equipmentCategory: 'Sprayer' },

  // ── Zaid Season (March–June) ──
  { season: 'Zaid', region: 'Maharashtra', crop: 'Vegetables', activity: 'Irrigation',    equipmentCategory: 'Drip Irrigation System' },
  { season: 'Zaid', region: 'Maharashtra', crop: 'Watermelon', activity: 'Spraying',      equipmentCategory: 'Sprayer' },
  { season: 'Zaid', region: 'Maharashtra', crop: 'Groundnut',  activity: 'Soil Prep',     equipmentCategory: 'Tractor' },

  { season: 'Zaid', region: 'Punjab',      crop: 'Vegetables', activity: 'Irrigation',    equipmentCategory: 'Sprinkler System' },
  { season: 'Zaid', region: 'Punjab',      crop: 'Sunflower',  activity: 'Soil Prep',     equipmentCategory: 'Tractor' },
  { season: 'Zaid', region: 'Punjab',      crop: 'Moong',      activity: 'Soil Prep',     equipmentCategory: 'Cultivator' },

  { season: 'Zaid', region: 'Uttar Pradesh', crop: 'Vegetables',activity: 'Irrigation',   equipmentCategory: 'Drip Irrigation System' },
  { season: 'Zaid', region: 'Uttar Pradesh', crop: 'Watermelon',activity: 'Spraying',     equipmentCategory: 'Sprayer' },
  { season: 'Zaid', region: 'Uttar Pradesh', crop: 'Maize',     activity: 'Soil Prep',    equipmentCategory: 'Tractor' },
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    await Recommendation.deleteMany({});
    console.log('🗑️  Cleared existing recommendations');

    await Recommendation.insertMany(recommendations);
    console.log(`🌱 Seeded ${recommendations.length} recommendations successfully`);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

seed();
