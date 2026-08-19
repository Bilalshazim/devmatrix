const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { ensureAuthenticated, ensureAdmin } = require('../middleware/auth');
const { deliverableUpload } = require('../middleware/upload');

router.use(ensureAuthenticated, ensureAdmin);

router.get('/admin', adminController.showAdminDashboard);
router.post('/admin/orders/:id/approve', adminController.approveOrder);
router.post('/admin/orders/:id/status', adminController.updateStatus);
router.post('/admin/orders/:id/progress', adminController.updateProgress);
router.post('/admin/orders/:id/notes', adminController.updateNotes);
router.post('/admin/orders/:id/invoice', adminController.createInvoice);
router.post('/admin/invoices/:invoiceId/paid', adminController.markInvoicePaid);
router.post(
  '/admin/orders/:id/deliverables',
  deliverableUpload.single('deliverable'),
  adminController.uploadDeliverable
);
router.post('/admin/revisions/:id/status', adminController.updateRevisionStatus);
router.post('/admin/reviews', adminController.addReview);
router.post('/admin/reviews/:id/delete', adminController.deleteReview);

module.exports = router;
