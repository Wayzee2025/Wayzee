const express = require('express');
const { requireAuth } = require('./auth');
const Stripe = require('stripe');
const router = express.Router();

// Initialize Stripe with error checking
if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY environment variable is required');
}
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

// Get Stripe configuration
router.get('/config', (req, res) => {
    console.log('Stripe config requested');
    if (!process.env.VITE_STRIPE_PUBLIC_KEY) {
        return res.status(500).json({
            error: 'Stripe public key not configured'
        });
    }
    res.json({
        publicKey: process.env.VITE_STRIPE_PUBLIC_KEY
    });
});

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
    
    console.log('Creating payment intent:', { planType, amount, userId: req.user.id });
    
    // Validate input
    if (!planType || !amount) {
      return res.status(400).json({ error: 'Plan type and amount are required' });
    }
    
    // Create a PaymentIntent with Stripe
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: 'usd',
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        planType: planType,
        userId: req.user.id,
      },
    });
    
    console.log('Payment intent created successfully:', paymentIntent.id);
    
    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      planType,
      amount
    });
  } catch (error) {
    console.error('Payment intent creation error:', error);
    res.status(500).json({ 
      error: 'Failed to create payment intent',
      details: error.message 
    });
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

// Demo subscription confirmation (temporary workaround)
router.post('/demo-confirm', requireAuth, async (req, res) => {
  try {
    const { planType, amount } = req.body;
    
    // Update user subscription status for demo
    const { updateUser } = require('../services/database');
    await updateUser(req.user.id, {
      subscribed: true,
      subscriptionType: planType,
      subscriptionStartDate: new Date().toISOString(),
      demoPayment: true,
      amount: amount
    });
    
    res.json({
      success: true,
      message: 'Demo subscription confirmed successfully'
    });
  } catch (error) {
    console.error('Demo subscription confirmation error:', error);
    res.status(500).json({ error: 'Failed to confirm demo subscription' });
  }
});

// Confirm subscription after successful payment
router.post('/confirm', requireAuth, async (req, res) => {
  try {
    const { paymentIntentId } = req.body;
    
    // Retrieve payment intent from Stripe to confirm it was successful
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    if (paymentIntent.status === 'succeeded') {
      // Update user subscription status
      const { updateUser } = require('../services/database');
      await updateUser(req.user.id, {
        subscribed: true,
        subscriptionType: paymentIntent.metadata.planType,
        subscriptionStartDate: new Date().toISOString(),
        paymentIntentId: paymentIntentId
      });
      
      res.json({
        success: true,
        message: 'Subscription confirmed successfully'
      });
    } else {
      res.status(400).json({
        error: 'Payment not successful'
      });
    }
  } catch (error) {
    console.error('Subscription confirmation error:', error);
    res.status(500).json({ error: 'Failed to confirm subscription' });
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