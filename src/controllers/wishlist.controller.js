const Food = require('../models/Food');
const Restaurant = require('../models/Restaurant');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

const getWishlist = asyncHandler(async (req, res) => {
  const foods = await Food.find({ id: { $in: req.user.wishlistFoodIds } });
  const restaurants = await Restaurant.find({
    id: { $in: req.user.favoriteRestaurantIds },
  }).lean();

  res.json({
    success: true,
    foodIds: req.user.wishlistFoodIds,
    restaurantIds: req.user.favoriteRestaurantIds,
    foods: foods.map((f) => f.toClientJSON()),
    restaurants,
  });
});

const toggleFood = asyncHandler(async (req, res) => {
  const { foodId } = req.params;
  const foodExists = await Food.exists({ id: foodId });
  if (!foodExists) {
    throw new ApiError(404, 'Food item not found.');
  }

  const idx = req.user.wishlistFoodIds.indexOf(foodId);
  let added;
  if (idx >= 0) {
    req.user.wishlistFoodIds.splice(idx, 1);
    added = false;
  } else {
    req.user.wishlistFoodIds.push(foodId);
    added = true;
  }
  await req.user.save();

  res.json({
    success: true,
    added,
    foodIds: req.user.wishlistFoodIds,
  });
});

const toggleRestaurant = asyncHandler(async (req, res) => {
  const { restaurantId } = req.params;
  const exists = await Restaurant.exists({ id: restaurantId });
  if (!exists) {
    throw new ApiError(404, 'Restaurant not found.');
  }

  const idx = req.user.favoriteRestaurantIds.indexOf(restaurantId);
  let added;
  if (idx >= 0) {
    req.user.favoriteRestaurantIds.splice(idx, 1);
    added = false;
  } else {
    req.user.favoriteRestaurantIds.push(restaurantId);
    added = true;
  }
  await req.user.save();

  res.json({
    success: true,
    added,
    restaurantIds: req.user.favoriteRestaurantIds,
  });
});

module.exports = { getWishlist, toggleFood, toggleRestaurant };
