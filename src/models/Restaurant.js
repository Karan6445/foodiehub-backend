const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    tagline: { type: String, default: '' },
    cuisineType: { type: String, required: true },
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    deliveryTime: { type: String, required: true },
    deliveryMinutes: { type: Number, required: true, min: 1 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    distance: { type: String, required: true },
    address: { type: String, required: true },
    openingHours: { type: String, required: true },
    isOpen: { type: Boolean, default: true },
    isPureVeg: { type: Boolean, default: false },
    isPopular: { type: Boolean, default: false },
    priceTier: { type: Number, default: 2, min: 1, max: 3 },
    minOrder: { type: Number, default: 99, min: 0 },
    coverImageUrl: { type: String, required: true },
    logoText: { type: String, required: true },
    offerText: { type: String, default: '' },
    menuCategories: { type: [String], default: [] },
  },
  { timestamps: true }
);

restaurantSchema.index({ name: 'text', cuisineType: 'text', tagline: 'text' });

module.exports = mongoose.model('Restaurant', restaurantSchema);
