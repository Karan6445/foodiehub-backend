const express = require('express');
const userController = require('../controllers/user.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  updateProfileSchema,
  addressSchema,
  selectAddressSchema,
} = require('../validators/user.validator');

const router = express.Router();

router.use(protect);
router.patch('/profile', validate(updateProfileSchema), userController.updateProfile);
router.post('/addresses', validate(addressSchema), userController.addAddress);
router.patch('/addresses/select', validate(selectAddressSchema), userController.selectAddress);
router.delete('/addresses/:addressId', userController.deleteAddress);

module.exports = router;
