const mongoose = require('mongoose');

const addonSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const foodSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    restaurantId: { type: String, required: true, index: true },
    restaurantName: { type: String, required: true },
    categoryId: { type: String, required: true, index: true },
    categoryName: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: null },
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    preparationTime: { type: String, required: true },
    isVeg: { type: Boolean, required: true },
    isPopular: { type: Boolean, default: false },
    isRecommended: { type: Boolean, default: false },
    isTodaysSpecial: { type: Boolean, default: false },
    calories: { type: Number, default: 320 },
    imageUrl: { type: String, required: true },
    ingredients: { type: [String], default: [] },
    addons: { type: [addonSchema], default: [] },
    sizes: { type: [String], default: ['Regular'] },
    sizeExtraPrices: {
      type: Map,
      of: Number,
      default: () => new Map([['Regular', 0]]),
    },
  },
  { timestamps: true }
);

foodSchema.index({ name: 'text', restaurantName: 'text', categoryName: 'text', description: 'text' });

foodSchema.methods.toClientJSON = function toClientJSON() {
  const sizeExtras = {};
  if (this.sizeExtraPrices instanceof Map) {
    for (const [k, v] of this.sizeExtraPrices.entries()) {
      sizeExtras[k] = v;
    }
  } else if (this.sizeExtraPrices && typeof this.sizeExtraPrices === 'object') {
    Object.assign(sizeExtras, this.sizeExtraPrices);
  }
  return {
    id: this.id,
    name: this.name,
    restaurantId: this.restaurantId,
    restaurantName: this.restaurantName,
    categoryId: this.categoryId,
    categoryName: this.categoryName,
    description: this.description,
    price: this.price,
    originalPrice: this.originalPrice,
    rating: this.rating,
    reviewCount: this.reviewCount,
    preparationTime: this.preparationTime,
    isVeg: this.isVeg,
    isPopular: this.isPopular,
    isRecommended: this.isRecommended,
    isTodaysSpecial: this.isTodaysSpecial,
    calories: this.calories,
    imageUrl: this.imageUrl,
    ingredients: this.ingredients,
    addons: this.addons,
    sizes: this.sizes,
    sizeExtraPrices: sizeExtras,
  };
};

module.exports = mongoose.model('Food', foodSchema);
