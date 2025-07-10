const { v4: uuidv4 } = require('uuid');

/**
 * User model schema and validation
 */
class User {
  constructor(data) {
    this.id = data.id || uuidv4();
    this.email = data.email;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
    
    // Onboarding data
    this.onboardingCompleted = data.onboardingCompleted || false;
    this.onboardingCompletedAt = data.onboardingCompletedAt || null;
    this.city = data.city || null;
    this.values = data.values || [];
    this.blockers = data.blockers || [];
    
    // Subscription data
    this.subscriptionStatus = data.subscriptionStatus || 'trial';
    this.subscriptionPlan = data.subscriptionPlan || null;
    this.trialStartDate = data.trialStartDate || new Date().toISOString();
    this.trialEndDate = data.trialEndDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    this.subscriptionActivatedAt = data.subscriptionActivatedAt || null;
    this.subscriptionCancelledAt = data.subscriptionCancelledAt || null;
    
    // Stripe integration
    this.stripeCustomerId = data.stripeCustomerId || null;
    this.stripeSubscriptionId = data.stripeSubscriptionId || null;
    
    // User preferences
    this.timezone = data.timezone || 'UTC';
    this.notificationsEnabled = data.notificationsEnabled !== undefined ? data.notificationsEnabled : true;
    this.reminderTime = data.reminderTime || '09:00';
    
    // Validate required fields
    this.validate();
  }

  /**
   * Validate user data
   */
  validate() {
    const errors = [];

    if (!this.email) {
      errors.push('Email is required');
    }

    if (this.email && !this.isValidEmail(this.email)) {
      errors.push('Email must be valid');
    }

    if (this.values && this.values.length > 3) {
      errors.push('Maximum 3 values allowed');
    }

    if (this.blockers && this.blockers.length > 2) {
      errors.push('Maximum 2 blockers allowed');
    }

    if (!['trial', 'active', 'past_due', 'cancelled', 'incomplete'].includes(this.subscriptionStatus)) {
      errors.push('Invalid subscription status');
    }

    if (this.subscriptionPlan && !['monthly', 'yearly'].includes(this.subscriptionPlan)) {
      errors.push('Invalid subscription plan');
    }

    if (errors.length > 0) {
      throw new Error(`User validation failed: ${errors.join(', ')}`);
    }
  }

  /**
   * Check if email is valid
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Check if user's trial is active
   */
  isTrialActive() {
    if (this.subscriptionStatus !== 'trial') {
      return false;
    }
    
    const now = new Date();
    const trialEnd = new Date(this.trialEndDate);
    return now < trialEnd;
  }

  /**
   * Get remaining trial days
   */
  getTrialDaysRemaining() {
    if (!this.isTrialActive()) {
      return 0;
    }
    
    const now = new Date();
    const trialEnd = new Date(this.trialEndDate);
    const diffTime = trialEnd - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  }

  /**
   * Check if user has completed onboarding
   */
  hasCompletedOnboarding() {
    return this.onboardingCompleted && 
           this.city && 
           this.values.length >= 2 && 
           this.blockers.length === 2;
  }

  /**
   * Check if user is subscribed
   */
  isSubscribed() {
    return this.subscriptionStatus === 'active';
  }

  /**
   * Check if user can access premium features
   */
  canAccessPremiumFeatures() {
    return this.isSubscribed() || this.isTrialActive();
  }

  /**
   * Update user data
   */
  update(data) {
    // Update allowed fields
    const allowedFields = [
      'city', 'values', 'blockers', 'timezone', 'notificationsEnabled', 
      'reminderTime', 'subscriptionStatus', 'subscriptionPlan',
      'subscriptionActivatedAt', 'subscriptionCancelledAt',
      'stripeCustomerId', 'stripeSubscriptionId', 'onboardingCompleted',
      'onboardingCompletedAt'
    ];

    allowedFields.forEach(field => {
      if (data[field] !== undefined) {
        this[field] = data[field];
      }
    });

    this.updatedAt = new Date().toISOString();
    this.validate();
  }

  /**
   * Convert to plain object for database storage
   */
  toJSON() {
    return {
      id: this.id,
      email: this.email,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      onboardingCompleted: this.onboardingCompleted,
      onboardingCompletedAt: this.onboardingCompletedAt,
      city: this.city,
      values: this.values,
      blockers: this.blockers,
      subscriptionStatus: this.subscriptionStatus,
      subscriptionPlan: this.subscriptionPlan,
      trialStartDate: this.trialStartDate,
      trialEndDate: this.trialEndDate,
      subscriptionActivatedAt: this.subscriptionActivatedAt,
      subscriptionCancelledAt: this.subscriptionCancelledAt,
      stripeCustomerId: this.stripeCustomerId,
      stripeSubscriptionId: this.stripeSubscriptionId,
      timezone: this.timezone,
      notificationsEnabled: this.notificationsEnabled,
      reminderTime: this.reminderTime
    };
  }

  /**
   * Create user from database data
   */
  static fromJSON(data) {
    return new User(data);
  }

  /**
   * Get default user data for new users
   */
  static getDefaultUserData(email) {
    return {
      email,
      subscriptionStatus: 'trial',
      trialStartDate: new Date().toISOString(),
      trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    };
  }
}

module.exports = User;
