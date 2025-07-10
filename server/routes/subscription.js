const express = require('express');
const Stripe = require('stripe');
const { requireAuth } = require('./auth');
const { updateUser, getUserById } = require('../services/database');

const router = express.Router();

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_default', {
  apiVersion: '2023-10-16',
});

// Check subscription status
router.get('/status', requireAuth, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const now = new Date();
    const trialEnd = new Date(user.trialEndDate);
    const isTrialActive = now < trialEnd;
    const daysRemaining = Math.max(0, Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24)));

    res.json({
      subscriptionStatus: user.subscriptionStatus,
      isTrialActive,
      daysRemaining,
      trialEndDate: user.trialEndDate,
      isSubscribed: user.subscriptionStatus === 'active'
    });
  } catch (error) {
    console.error('Subscription status error:', error);
    res.status(500).json({ error: 'Failed to get subscription status' });
  }
});

// Create subscription
router.post('/create', requireAuth, async (req, res) => {
  try {
    const { planType } = req.body; // 'monthly' or 'yearly'
    
    if (!planType || !['monthly', 'yearly'].includes(planType)) {
      return res.status(400).json({ error: 'Valid plan type required (monthly or yearly)' });
    }

    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let customer;
    if (user.stripeCustomerId) {
      customer = await stripe.customers.retrieve(user.stripeCustomerId);
    } else {
      customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          userId: user.id
        }
      });

      await updateUser(user.id, {
        stripeCustomerId: customer.id
      });
    }

    // Create price based on plan type
    const amount = planType === 'monthly' ? 1995 : 19900; // $19.95 or $199.00
    const interval = planType === 'monthly' ? 'month' : 'year';

    const price = await stripe.prices.create({
      currency: 'usd',
      unit_amount: amount,
      recurring: {
        interval: interval,
      },
      product_data: {
        name: `Wayzee ${planType.charAt(0).toUpperCase() + planType.slice(1)} Subscription`,
      },
    });

    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [{
        price: price.id,
      }],
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      expand: ['latest_invoice.payment_intent'],
    });

    await updateUser(user.id, {
      stripeSubscriptionId: subscription.id,
      subscriptionPlan: planType
    });

    res.json({
      subscriptionId: subscription.id,
      clientSecret: subscription.latest_invoice.payment_intent.client_secret,
    });
  } catch (error) {
    console.error('Create subscription error:', error);
    res.status(500).json({ error: 'Failed to create subscription' });
  }
});

// Handle subscription webhook
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body, 
      sig, 
      process.env.STRIPE_WEBHOOK_SECRET || 'whsec_default'
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'invoice.payment_succeeded':
        const invoice = event.data.object;
        const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
        
        // Find user by customer ID
        const customer = await stripe.customers.retrieve(subscription.customer);
        const userId = customer.metadata.userId;
        
        if (userId) {
          await updateUser(userId, {
            subscriptionStatus: 'active',
            subscriptionActivatedAt: new Date().toISOString()
          });
        }
        break;

      case 'invoice.payment_failed':
        const failedInvoice = event.data.object;
        const failedSubscription = await stripe.subscriptions.retrieve(failedInvoice.subscription);
        const failedCustomer = await stripe.customers.retrieve(failedSubscription.customer);
        const failedUserId = failedCustomer.metadata.userId;
        
        if (failedUserId) {
          await updateUser(failedUserId, {
            subscriptionStatus: 'past_due'
          });
        }
        break;

      case 'customer.subscription.deleted':
        const deletedSubscription = event.data.object;
        const deletedCustomer = await stripe.customers.retrieve(deletedSubscription.customer);
        const deletedUserId = deletedCustomer.metadata.userId;
        
        if (deletedUserId) {
          await updateUser(deletedUserId, {
            subscriptionStatus: 'cancelled',
            subscriptionCancelledAt: new Date().toISOString()
          });
        }
        break;

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook handler error:', error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
});

// Cancel subscription
router.post('/cancel', requireAuth, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    
    if (!user || !user.stripeSubscriptionId) {
      return res.status(400).json({ error: 'No active subscription found' });
    }

    await stripe.subscriptions.cancel(user.stripeSubscriptionId);

    await updateUser(user.id, {
      subscriptionStatus: 'cancelled',
      subscriptionCancelledAt: new Date().toISOString()
    });

    res.json({ message: 'Subscription cancelled successfully' });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
});

module.exports = router;
