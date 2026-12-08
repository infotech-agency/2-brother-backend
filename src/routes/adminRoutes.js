const router = require("express").Router();
const { body, param, query } = require("express-validator");
const controller = require("../controllers/adminController");
const product = require("../controllers/productController");
const category = require("../controllers/categoryController");
const admin = require("../middleware/adminAuth");
const validate = require("../middleware/validate");
const run = require("../utils/asyncHandler");
const { id, page, search, productQuery, orderStatuses } = require("./fields");

router.use(admin);
router.get("/products", productQuery, validate, run(product.adminList));
router.get("/categories", run(category.adminList));
router.get(
  "/orders",
  [
    ...page,
    search,
    query("paymentStatus")
      .optional()
      .isIn(["paid", "pending", "failed", "all"]),
    query("orderStatus").optional().isIn(orderStatuses),
    query("fulfillmentMethod").optional().isIn(["delivery", "pickup"]),
    query("from").optional().isString().bail().isISO8601({ strict: true }),
    query("to").optional().isString().bail().isISO8601({ strict: true }),
  ],
  validate,
  run(controller.orders),
);
router.get("/orders/:id", id(), validate, run(controller.order));
router.put(
  "/orders/:id/status",
  [
    id(),
    body("orderStatus").isString().bail().isIn(orderStatuses),
    ...["courierName", "trackingNumber"].map((field) =>
      body(field).optional().isString().bail().trim().isLength({ max: 150 }),
    ),
  ],
  validate,
  run(controller.status),
);
router.get("/stats/summary", run(controller.summary));
router.get(
  "/stats/sales",
  query("range").optional().isIn(["7d", "30d", "12m"]),
  validate,
  run(controller.sales),
);
router.get("/stats/top-products", run(controller.topProducts));
router.get(
  "/customers",
  [...page, search],
  validate,
  run(controller.customers),
);
router.get(
  "/customers/:emailOrId/orders",
  [...page, param("emailOrId").isLength({ min: 1, max: 250 })],
  validate,
  run(controller.customerOrders),
);

module.exports = router;
