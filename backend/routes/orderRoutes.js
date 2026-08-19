const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const revisionController = require('../controllers/revisionController');
const { ensureAuthenticated } = require('../middleware/auth');
const { revisionUpload } = require('../middleware/upload');

router.get('/dashboard', ensureAuthenticated, orderController.showDashboard);
router.post('/orders', ensureAuthenticated, orderController.createOrder);
router.post(
  '/orders/revisions',
  ensureAuthenticated,
  revisionUpload.single('attachment'),
  revisionController.createRevision
);

module.exports = router;
