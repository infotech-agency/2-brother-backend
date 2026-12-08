const { body, param, query } = require("express-validator");
const { fail } = require("../utils/http");

const string = (field, max) =>
  body(field)
    .isString()
    .withMessage(field + " must be text")
    .bail()
    .trim()
    .isLength({ min: 1, max })
    .withMessage(field + " must contain 1 to " + max + " characters");
const id = (field = "id") =>
  param(field)
    .isMongoId()
    .withMessage(field + " must be a MongoDB ID");
const page = [
  query("page")
    .optional()
    .isInt({ min: 1, max: 1000000 })
    .withMessage("Invalid page"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("limit must be 1 to 100"),
];
const search = query("search")
  .optional()
  .isString()
  .bail()
  .trim()
  .isLength({ max: 120 });

function array(value, field) {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      fail(400, field + " must be a valid JSON array");
    }
  }
  return value;
}

const decimal = /^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/;
const categoryFields = (required) => [
  required ? string("name", 100) : string("name", 100).optional(),
  body("description")
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 2000 }),
  body("isActive").optional().isBoolean().bail().toBoolean(true),
];

const productFields = (required) => [
  ...[
    string("name", 160),
    string("itemCode", 70),
    string("description", 6000),
    body("category").isMongoId().withMessage("Valid category ID required"),
    body("price")
      .custom(
        (value) =>
          ["number", "string"].includes(typeof value) &&
          decimal.test(String(value)),
      )
      .withMessage(
        "price must be a non-negative INR amount with at most two decimals",
      )
      .bail()
      .toFloat(),
    body("stock")
      .isInt({ min: 0, max: 1000000 })
      .withMessage("stock must be an integer from 0 to 1000000")
      .bail()
      .toInt(),
  ].map((rule) => (required ? rule : rule.optional())),
  ...["dimensions", "material", "capacity", "power"].map((field) =>
    body(field).optional().isString().bail().trim().isLength({ max: 250 }),
  ),
  body("isActive").optional().isBoolean().bail().toBoolean(true),
  body("specifications")
    .optional()
    .customSanitizer((value) => array(value, "specifications"))
    .isArray({ max: 50 })
    .bail()
    .custom((rows) =>
      rows.every(
        (row) =>
          typeof row?.key === "string" &&
          row.key.trim().length > 0 &&
          row.key.length <= 100 &&
          typeof row?.value === "string" &&
          row.value.trim().length > 0 &&
          row.value.length <= 500,
      ),
    )
    .withMessage("specifications must contain valid key/value text pairs"),
  ...(!required
    ? [
        body("removeImages")
          .optional()
          .customSanitizer((value) => array(value, "removeImages"))
          .isArray({ max: 5 })
          .bail()
          .custom((ids) =>
            ids.every(
              (value) => typeof value === "string" && value.length <= 300,
            ),
          ),
      ]
    : []),
];

const productQuery = [
  ...page,
  search,
  query("category").optional().isString().bail().isLength({ min: 1, max: 160 }),
  query("sort").optional().isIn(["newest", "price_asc", "price_desc", "name"]),
  ...["minPrice", "maxPrice"].map((field) =>
    query(field)
      .optional()
      .custom((value) => typeof value === "string" && decimal.test(value))
      .withMessage("Invalid " + field),
  ),
];

const cartItem = [
  body("productId").isMongoId().withMessage("Valid product ID required"),
  body("qty")
    .isInt({ min: 1, max: 1000000 })
    .withMessage("qty must be a positive integer")
    .bail()
    .toInt(),
];

const checkout = [
  body("fulfillmentMethod")
    .optional()
    .isString()
    .bail()
    .isIn(["pickup", "delivery"])
    .withMessage("fulfillmentMethod must be pickup or delivery"),
  body("customer").isObject(),
  string("customer.name", 150),
  body("customer.email")
    .isString()
    .bail()
    .trim()
    .isEmail()
    .bail()
    .customSanitizer((value) => value.toLowerCase()),
  string("customer.phone", 20)
    .matches(/^\+?[0-9][0-9 -]{6,17}[0-9]$/)
    .withMessage("Invalid phone number"),
  body("customer.gstNumber")
    .optional({ values: "falsy" })
    .isString()
    .bail()
    .trim()
    .toUpperCase()
    .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/)
    .withMessage("Invalid GSTIN"),
  body("customer.address")
    .if((value, { req }) => req.body.fulfillmentMethod !== "pickup")
    .isObject(),
  ...["line1", "city", "state"].map((field) =>
    body("customer.address." + field)
      .if((value, { req }) => req.body.fulfillmentMethod !== "pickup")
      .isString()
      .bail()
      .trim()
      .isLength({ min: 1, max: 250 })
      .withMessage("Address " + field + " is required"),
  ),
  body("customer.address.line2")
    .optional()
    .if((value, { req }) => req.body.fulfillmentMethod !== "pickup")
    .isString()
    .bail()
    .trim()
    .isLength({ max: 250 }),
  body("customer.address.pincode")
    .if((value, { req }) => req.body.fulfillmentMethod !== "pickup")
    .isString()
    .bail()
    .trim()
    .matches(/^[1-9]\d{5}$/)
    .withMessage("Invalid delivery pincode"),
  body("items").optional().isArray({ min: 1, max: 100 }),
  body("items.*.productId")
    .isMongoId()
    .withMessage("Invalid checkout product ID"),
  body("items.*.qty")
    .isInt({ min: 1, max: 1000000 })
    .withMessage("Invalid checkout quantity")
    .bail()
    .toInt(),
];

const orderStatuses = [
  "placed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "picked_up",
];

module.exports = {
  string,
  id,
  page,
  search,
  categoryFields,
  productFields,
  productQuery,
  cartItem,
  checkout,
  orderStatuses,
};
