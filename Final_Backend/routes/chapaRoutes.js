const express = require('express');
const { initiatePayment, verifyPayment, handleCallback } = require('../controllers/chapaController');
const { authMiddleware } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/initiate-payment', authMiddleware, initiatePayment);
router.post('/api/pay', authMiddleware, initiatePayment);
router.get('/verify-payment/:orderId', authMiddleware, verifyPayment);

// Called by Chapa's servers
router.get('/callback', handleCallback);
router.post('/webhook', handleCallback);

// Where Chapa sends the customer afterwards. The app closes the page as soon as it gets here.
router.get('/payment-success', (req, res) => res.send('Thank you. You can return to the app.'));

module.exports = router;
