const express = require('express');
const { requireAuth } = require('./auth');
const router = express.Router();

// Create subscription checkout session
router.post('/create', requireAuth, async (req, res) => {
    try {
        const { planType, returnUrl } = req.body;
        
        // Create a mock Stripe checkout session URL
        const baseUrl = returnUrl || 'http://localhost:5000';
        const sessionId = `cs_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // In a real implementation, this would create a Stripe checkout session
        const checkoutUrl = `https://checkout.stripe.com/pay/${sessionId}#mock_subscription_${planType}`;
        
        // Return the checkout URL
        res.json({
            url: checkoutUrl,
            sessionId: sessionId,
            planType: planType
        });
        
    } catch (error) {
        console.error('Subscription creation error:', error);
        res.status(500).json({
            error: 'Failed to create subscription checkout session'
        });
    }
});

// Create payment intent for subscription
router.post('/create-payment-intent', requireAuth, async (req, res) => {
  try {
    const { planType, amount } = req.body;
    
    // Simulate payment intent creation
    const clientSecret = `pi_${Date.now()}_secret_${Math.random().toString(36).substr(2, 9)}`;
    
    res.json({
      clientSecret,
      planType,
      amount,
      message: 'Payment intent created successfully'
    });
  } catch (error) {
    console.error('Payment intent creation error:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

// Process subscription
router.post('/process', requireAuth, async (req, res) => {
  try {
    const { planType, paymentIntentId } = req.body;
    
    // Simulate successful subscription processing
    const subscriptionId = `sub_${Date.now()}`;
    
    // Update user subscription status
    const { updateUser } = require('../services/database');
    await updateUser(req.user.id, {
      subscribed: true,
      subscriptionType: planType,
      subscriptionId,
      subscriptionStartDate: new Date().toISOString()
    });
    
    res.json({
      success: true,
      subscriptionId,
      planType,
      message: 'Subscription activated successfully'
    });
  } catch (error) {
    console.error('Subscription processing error:', error);
    res.status(500).json({ error: 'Failed to process subscription' });
  }
});

// Get subscription status
router.get('/status', requireAuth, async (req, res) => {
  try {
    const user = req.user;
    
    // Calculate trial status
    const trialStart = new Date(user.trialStartDate || user.createdAt);
    const trialEnd = new Date(trialStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    const now = new Date();
    
    const isTrialActive = now < trialEnd && !user.subscribed;
    const daysRemaining = Math.max(0, Math.ceil((trialEnd - now) / (24 * 60 * 60 * 1000)));
    
    res.json({
      isSubscribed: user.subscribed || false,
      isTrialActive,
      daysRemaining,
      subscriptionType: user.subscriptionType || null,
      trialEndDate: trialEnd.toISOString()
    });
  } catch (error) {
    console.error('Subscription status error:', error);
    res.status(500).json({ error: 'Failed to get subscription status' });
  }
});

module.exports = router;