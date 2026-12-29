const Category = require('../models/Category');
const Restaurant = require('../models/Restaurant');
const Food = require('../models/Food');
const Coupon = require('../models/Coupon');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

const getCategories = asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1 }).lean(),
    Food.aggregate([{ $group: { _id: '$categoryId', count: { $sum: 1 } } }]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id, c.count]));
  const data = categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    imageUrl: cat.imageUrl,
    tagline: cat.tagline,
    itemCount: countMap.get(cat.id) || 0,
  }));

  res.json({ success: true, count: data.length, data });
});

const getRestaurants = asyncHandler(async (req, res) => {
  const { search, category, openOnly, vegOnly, freeDelivery, sort } = req.query;
  const filter = {};

  if (openOnly === 'true') filter.isOpen = true;
  if (vegOnly === 'true') filter.isPureVeg = true;
  if (freeDelivery === 'true') filter.deliveryFee = 0;

  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { cuisineType: regex }, { tagline: regex }];
  }

  if (category) {
    const matchingFoods = await Food.distinct('restaurantId', {
      categoryId: category,
    });
    const catDoc = await Category.findOne({ id: category }).lean();
    const catRegex = catDoc
      ? new RegExp(catDoc.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
      : null;
    const categoryClause = catRegex
      ? [{ id: { $in: matchingFoods } }, { cuisineType: catRegex }]
      : [{ id: { $in: matchingFoods } }];

    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: categoryClause }];
      delete filter.$or;
    } else {
      filter.$or = categoryClause;
    }
  }

  let sortObj = { reviewCount: -1 };
  if (sort === 'rating') sortObj = { rating: -1, reviewCount: -1 };
  if (sort === 'price') sortObj = { priceTier: 1, rating: -1 };
  if (sort === 'deliveryTime') sortObj = { deliveryMinutes: 1 };

  const data = await Restaurant.find(filter).sort(sortObj).lean();
  res.json({ success: true, count: data.length, data });
});

const getRestaurantById = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ id: req.params.id }).lean();
  if (!restaurant) {
    throw new ApiError(404, 'Restaurant not found.');
  }
  const foods = await Food.find({ restaurantId: restaurant.id });
  res.json({
    success: true,
    data: {
      restaurant,
      menu: foods.map((f) => f.toClientJSON()),
    },
  });
});

const getFoods = asyncHandler(async (req, res) => {
  const { search, category, restaurantId, vegOnly, popular, recommended, special } =
    req.query;
  const filter = {};

  if (category) filter.categoryId = category;
  if (restaurantId) filter.restaurantId = restaurantId;
  if (vegOnly === 'true') filter.isVeg = true;
  if (popular === 'true') filter.isPopular = true;
  if (recommended === 'true') filter.isRecommended = true;
  if (special === 'true') filter.isTodaysSpecial = true;

  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { name: regex },
      { restaurantName: regex },
      { categoryName: regex },
      { description: regex },
    ];
  }

  const foods = await Food.find(filter).sort({ rating: -1 });
  res.json({
    success: true,
    count: foods.length,
    data: foods.map((f) => f.toClientJSON()),
  });
});

const getFoodById = asyncHandler(async (req, res) => {
  const food = await Food.findOne({ id: req.params.id });
  if (!food) {
    throw new ApiError(404, 'Food item not found.');
  }
  res.json({ success: true, data: food.toClientJSON() });
});

const getCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find({ isActive: true }).sort({ minOrderAmount: 1 }).lean();
  res.json({ success: true, count: coupons.length, data: coupons });
});

module.exports = {
  getCategories,
  getRestaurants,
  getRestaurantById,
  getFoods,
  getFoodById,
  getCoupons,
};
