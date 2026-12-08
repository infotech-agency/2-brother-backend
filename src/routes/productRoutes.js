const router = require('express').Router();
const { param } = require('express-validator');
const controller = require('../controllers/productController');
const admin = require('../middleware/adminAuth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload').products;
const run = require('../utils/asyncHandler');
const { id, productQuery, productFields } = require('./fields');

router.get('/', productQuery, validate, run(controller.list));
router.get('/:idOrSlug', param('idOrSlug').isLength({ min: 1, max: 250 }), validate, run(controller.get));
router.post('/', admin, upload, productFields(true), validate, run(controller.create));
router.put('/:id', admin, id(), validate, upload, productFields(false), validate, run(controller.update));
router.delete('/:id', admin, id(), validate, run(controller.delete));

module.exports = router;
