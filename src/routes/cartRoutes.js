const router = require("express").Router();
const controller = require("../controllers/cartController");
const user = require("../middleware/optionalUserAuth");
const validate = require("../middleware/validate");
const run = require("../utils/asyncHandler");
const { id, cartItem } = require("./fields");

router.use(user);
router.get("/", run(controller.get));
router.post("/add", cartItem, validate, run(controller.add));
router.put("/update", cartItem, validate, run(controller.update));
router.delete(
  "/remove/:productId",
  id("productId"),
  validate,
  run(controller.remove),
);
router.delete("/clear", run(controller.clear));
router.post("/merge", run(controller.merge));

module.exports = router;
