const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/', publicController.showHome);
router.get('/services', publicController.showServices);
router.get('/templates', publicController.showTemplates);
router.get('/reviews', publicController.showReviews);
router.get('/about', publicController.showAbout);
router.get('/contact', publicController.showContact);
router.post('/contact', publicController.submitContact);

module.exports = router;
