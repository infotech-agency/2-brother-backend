// const router = require('express').Router();
// const controller = require('../controllers/orderController');
// const user = require('../middleware/optionalUserAuth');
// const validate = require('../middleware/validate');
// const run = require('../utils/asyncHandler');
// const { checkout } = require('./fields');

// router.post('/checkout', user, checkout, validate, run(controller.checkout));

// module.exports = router;


const router = require('express').Router();
const controller = require('../controllers/orderController');
const Order = require('../models/Order');
const user = require('../middleware/optionalUserAuth');
const requireUser = require('../middleware/requireUser');
const validate = require('../middleware/validate');
const run = require('../utils/asyncHandler');
const { checkout } = require('./fields');

router.get('/mine', requireUser, run(async (req, res) => {
  const requestedPage = Number(req.query.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, 10000)
    : 1;
  const pageSize = 20;

  const orders = await Order.find({ user: req.user._id })
    .select('orderNumber createdAt totalAmount fulfillmentMethod orderStatus payment.status')
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize + 1)
    .lean();

  res.set('Cache-Control', 'private, no-store');
  res.json({
    success: true,
    data: {
      orders: orders.slice(0, pageSize),
      hasMore: orders.length > pageSize && page < 10000
    }
  });
}));

router.post('/checkout', user, checkout, validate, run(controller.checkout));

module.exports = router;