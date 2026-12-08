const router = require("express").Router();
const controller = require("../controllers/categoryController");
const admin = require("../middleware/adminAuth");
const validate = require("../middleware/validate");
const upload = require("../middleware/upload").category;
const run = require("../utils/asyncHandler");
const { id, categoryFields } = require("./fields");

router.get("/", run(controller.list));
router.get("/:id", id(), validate, run(controller.get));
router.post(
  "/",
  admin,
  upload,
  categoryFields(true),
  validate,
  run(controller.create),
);
router.put(
  "/:id",
  admin,
  id(),
  validate,
  upload,
  categoryFields(false),
  validate,
  run(controller.update),
);
router.delete("/:id", admin, id(), validate, run(controller.delete));

module.exports = router;
