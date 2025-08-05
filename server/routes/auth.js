const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { 
  createUser, 
  getUserByEmail, 
  updateUser,
  getUserById 
} = require('../services/database');

const router = express.Router();

// Simple session storage (in production, use Redis or similar)
const sessions = new Map();

// Middleware to check authentication
const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.log('No auth header provided');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  console.log('Checking session for token:', token ? 'Token provided' : 'No token');
  const session = sessions.get(token);
  
  if (!session) {
    console.log('Session not found for token, available sessions:', sessions.size);
    return res.status(401).json({ error: 'Invalid session' });
  }

  console.log('Session found for user:', session.user.id);
  req.user = session.user;
  next();
};

// Register endpoint for new users
router.post('/register', async (req, res) => {
  try {
    const { email, assessmentData } = req.body;
    
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid email is required' });
    }

    // Check if user already exists
    let user = await getUserByEmail(email);
    let isExistingUser = false;
    
    if (user) {
      // User exists, log them in instead of showing error
      isExistingUser = true;
    }

    if (!isExistingUser) {
      // Create new user with assessment data
      user = await createUser({
        id: uuidv4(),
        email,
        createdAt: new Date().toISOString(),
        onboardingCompleted: false,
        subscriptionStatus: 'trial',
        trialStartDate: new Date().toISOString(),
        trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        assessmentData: assessmentData || null
      });
    }

    // Create session
    const sessionToken = uuidv4();
    sessions.set(sessionToken, { 
      user, 
      createdAt: new Date().toISOString() 
    });

    res.json({ 
      token: sessionToken, 
      user,
      isNewUser: !isExistingUser,
      message: isExistingUser ? 'Welcome back!' : 'Account created successfully!'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login endpoint for existing users
router.post('/login', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid email is required' });
    }

    let user = await getUserByEmail(email);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found. Please register first.' });
    }

    // Create session
    const sessionToken = uuidv4();
    sessions.set(sessionToken, { 
      user, 
      createdAt: new Date().toISOString() 
    });

    res.json({ 
      token: sessionToken, 
      user,
      isNewUser: !user.onboardingCompleted
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Complete onboarding
router.post('/complete-onboarding', requireAuth, async (req, res) => {
  try {
    const { city, values, blockers } = req.body;
    
    if (!city || !values || !blockers || values.length === 0 || blockers.length === 0) {
      return res.status(400).json({ error: 'City, values, and blockers are required' });
    }

    const updatedUser = await updateUser(req.user.id, {
      city,
      values,
      blockers,
      onboardingCompleted: true,
      onboardingCompletedAt: new Date().toISOString()
    });

    // Update session
    const authHeader = req.headers.authorization;
    const token = authHeader.substring(7);
    sessions.set(token, { 
      user: updatedUser, 
      createdAt: sessions.get(token).createdAt 
    });

    res.json({ user: updatedUser });
  } catch (error) {
    console.error('Onboarding completion error:', error);
    res.status(500).json({ error: 'Failed to complete onboarding' });
  }
});

// Get current user
router.get('/me', requireAuth, async (req, res) => {
  try {
    // Get fresh user data from database
    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user data' });
  }
});

// Logout
router.post('/logout', requireAuth, (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader.substring(7);
  sessions.delete(token);
  res.json({ message: 'Logged out successfully' });
});

// Update user profile
router.post('/update-profile', requireAuth, async (req, res) => {
  try {
    const { city, values, blockers } = req.body;
    
    const updates = {};
    if (city) updates.city = city;
    if (values) updates.values = values;
    if (blockers) updates.blockers = blockers;
    
    const updatedUser = await updateUser(req.user.id, updates);
    res.json({ user: updatedUser });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router;
module.exports.requireAuth = requireAuth;
