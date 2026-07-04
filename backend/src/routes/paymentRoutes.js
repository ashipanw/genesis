const express = require('express');
const router = express.Router();
const { createCheckoutSession, handleWebhook, myPayments } = require('../controllers/paymentController');
const { authenticate, requireRole } = require('../middleware/auth');

// NOTE: the webhook route is mounted separately in app.js with express.raw()
// BEFORE express.json(), since Stripe signature verification needs the raw body.
router.post('/checkout', authenticate, requireRole('student'), createCheckoutSession);
router.get('/my-payments', authenticate, requireRole('student'), myPayments);

module.exports = { router, handleWebhook };
