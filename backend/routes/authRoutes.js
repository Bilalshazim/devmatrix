const express = require('express');
const passport = require('passport');
const router = express.Router();
const authController = require('../controllers/authController');
const { redirectIfAuthenticated } = require('../middleware/auth');

router.get('/login', redirectIfAuthenticated, authController.showLogin);
router.post('/signup', authController.localSignup);
router.post('/login', authController.localLogin);
router.get('/logout', authController.logout);

// Google OAuth
router.get(
  '/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get(
  '/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  authController.googleCallback
);

// Facebook / Apple: buttons are scaffolded in the UI, wire up
// passport-facebook / passport-apple strategies here the same way
// Google is wired above once you have API credentials for them.
router.get('/auth/facebook', (req, res) => {
  res.render('login', { title: 'Login', error: 'Facebook login is not configured yet.' });
});
router.get('/auth/apple', (req, res) => {
  res.render('login', { title: 'Login', error: 'Apple login is not configured yet.' });
});

module.exports = router;
