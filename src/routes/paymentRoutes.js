const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/paymentController');
const validate = require('../middleware/validate');
const run = require('../utils/asyncHandler');

const router = express.Router();

router.post('/verify', [
  body('razorpay_order_id').isString().bail().matches(/^order_[a-zA-Z0-9]{1,64}$/),
  body('razorpay_payment_id').isString().bail().matches(/^pay_[a-zA-Z0-9]{1,64}$/),
  body('razorpay_signature').isString().bail().matches(/^[a-f0-9]{64}$/i)
], validate, run(controller.verify));

exports.router = router;
exports.webhook = [express.raw({ type: 'application/json', limit: '256kb' }), run(controller.webhook)];
