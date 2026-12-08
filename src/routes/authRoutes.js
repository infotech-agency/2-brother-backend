const router = require("express").Router();
const { rateLimit } = require("express-rate-limit");
const { body } = require("express-validator");
const controller = require("../controllers/authController");
const userAuth = require("../middleware/optionalUserAuth");
const validate = require("../middleware/validate");
const run = require("../utils/asyncHandler");
const { string } = require("./fields");

const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: {
    success: false,
    message: "Too many login attempts. Try again later.",
  },
});

router.post(
  "/admin/login",
  loginLimit,
  [
    body("email")
      .isString()
      .bail()
      .trim()
      .isEmail()
      .bail()
      .customSanitizer((value) => value.toLowerCase()),
    body("password")
      .isString()
      .bail()
      .custom(
        (value) =>
          Buffer.byteLength(value) > 0 && Buffer.byteLength(value) <= 72,
      )
      .withMessage("Password must contain 1 to 72 bytes"),
  ],
  validate,
  run(controller.login),
);
router.post(
  "/google",
  loginLimit,
  string("idToken", 10000),
  validate,
  run(controller.google),
);
router.get("/me", userAuth, run(controller.me));

module.exports = router;
