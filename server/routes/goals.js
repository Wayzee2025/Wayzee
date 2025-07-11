const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { requireAuth } = require('./auth');
const { generatePersonalizedGoals, generateGoalNudge } = require('../services/openai');
const { 
  createGoal, 
  getGoalsByUserId, 
  updateGoal,
  getGoalById,
  createSubGoal,
  updateSubGoal,
  getUserById,
  updateUser
} = require('../services/database');

const router = express.Router();

// Generate AI-powered goals
router.post('/generate', requireAuth, async (req, res) => {
  try {
    const { currentMood, recentJournalEntries } = req.body;
    
    if (!req.user.values || !req.user.blockers) {
      return res.status(400).json({ 
        error: 'User must complete onboarding first' 
      });
    }

    const goals = await generatePersonalizedGoals({
      values: req.user.values,
      blockers: req.user.blockers,
      city: req.user.city,
      currentMood,
      recentJournalEntries: recentJournalEntries || []
    });

    res.json({ goals });
  } catch (error) {
    console.error('Goal generation error:', error);
    res.status(500).json({ error: 'Failed to generate goals' });
  }
});

// Commit to a goal
router.post('/commit', requireAuth, async (req, res) => {
  try {
    const { goalText, category, subGoals } = req.body;
    
    if (!goalText) {
      return res.status(400).json({ error: 'Goal text is required' });
    }

    // Check if user already has an active goal
    const existingGoals = await getGoalsByUserId(req.user.id);
    const activeGoal = existingGoals.find(goal => goal.status === 'active');
    
    if (activeGoal) {
      return res.status(400).json({ 
        error: 'You can only have one active goal at a time' 
      });
    }

    const goal = await createGoal({
      id: uuidv4(),
      userId: req.user.id,
      text: goalText,
      category: category || 'personal_growth',
      status: 'active',
      progress: 0,
      createdAt: new Date().toISOString(),
      subGoals: []
    });

    // Create sub-goals if provided
    if (subGoals && subGoals.length > 0) {
      for (const subGoalText of subGoals) {
        await createSubGoal({
          id: uuidv4(),
          goalId: goal.id,
          text: subGoalText,
          completed: false,
          createdAt: new Date().toISOString()
        });
      }
    }

    res.json({ goal });
  } catch (error) {
    console.error('Goal commitment error:', error);
    res.status(500).json({ error: 'Failed to commit to goal' });
  }
});

// Get user's goals
router.get('/', requireAuth, async (req, res) => {
  try {
    const goals = await getGoalsByUserId(req.user.id);
    res.json({ goals });
  } catch (error) {
    console.error('Get goals error:', error);
    res.status(500).json({ error: 'Failed to get goals' });
  }
});

// Update goal progress
router.patch('/:goalId/progress', requireAuth, async (req, res) => {
  try {
    const { goalId } = req.params;
    const { progress, completed } = req.body;
    
    const goal = await getGoalById(goalId);
    if (!goal || goal.userId !== req.user.id) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    const updates = {};
    if (typeof progress === 'number') {
      updates.progress = Math.max(0, Math.min(100, progress));
    }
    if (typeof completed === 'boolean') {
      updates.status = completed ? 'completed' : 'active';
      updates.completedAt = completed ? new Date().toISOString() : null;
    }

    const updatedGoal = await updateGoal(goalId, updates);
    res.json({ goal: updatedGoal });
  } catch (error) {
    console.error('Goal progress update error:', error);
    res.status(500).json({ error: 'Failed to update goal progress' });
  }
});

// Complete sub-goal
router.patch('/:goalId/subgoals/:subGoalId/complete', requireAuth, async (req, res) => {
  try {
    const { goalId, subGoalId } = req.params;
    
    const goal = await getGoalById(goalId);
    if (!goal || goal.userId !== req.user.id) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    await updateSubGoal(subGoalId, {
      completed: true,
      completedAt: new Date().toISOString()
    });

    res.json({ message: 'Sub-goal completed successfully' });
  } catch (error) {
    console.error('Sub-goal completion error:', error);
    res.status(500).json({ error: 'Failed to complete sub-goal' });
  }
});

// Generate daily nudge
router.post('/nudge', requireAuth, async (req, res) => {
  try {
    const { currentMood, recentJournalEntry } = req.body;
    
    const goals = await getGoalsByUserId(req.user.id);
    const activeGoal = goals.find(goal => goal.status === 'active');
    
    if (!activeGoal) {
      return res.status(400).json({ 
        error: 'No active goal found. Please commit to a goal first.' 
      });
    }

    const nudge = await generateGoalNudge({
      goal: activeGoal,
      values: req.user.values,
      blockers: req.user.blockers,
      city: req.user.city,
      currentMood,
      recentJournalEntry
    });

    res.json({ nudge });
  } catch (error) {
    console.error('Nudge generation error:', error);
    res.status(500).json({ error: 'Failed to generate daily nudge' });
  }
});

// Get daily action for user
router.get('/daily-action', requireAuth, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate daily nudge based on user data
    const nudgeData = {
      goal: { text: user.primaryGoal || 'Personal growth', progress: 0 },
      values: user.values || ['Personal Growth'],
      blockers: user.blockers || ['Not knowing where to start'],
      city: user.city || 'Your city',
      currentMood: 'neutral',
      recentJournalEntry: null
    };

    const dailyAction = await generateGoalNudge(nudgeData);
    res.json(dailyAction);
  } catch (error) {
    console.error('Daily action generation error:', error);
    // Fallback action
    res.json({
      action: "Take 10 minutes to reflect on one thing you're grateful for today",
      motivation: "Gratitude builds resilience and helps clarify what truly matters to you",
      opportunity: null
    });
  }
});

// Complete action endpoint
router.post('/complete-action', requireAuth, async (req, res) => {
  try {
    const { actionDate } = req.body;
    
    // Track completed action in user's progress
    const user = await getUserById(req.user.id);
    const updates = {
      lastActionDate: actionDate,
      totalActionsCompleted: (user.totalActionsCompleted || 0) + 1
    };
    
    await updateUser(req.user.id, updates);
    res.json({ message: 'Action completed successfully' });
  } catch (error) {
    console.error('Action completion error:', error);
    res.status(500).json({ error: 'Failed to complete action' });
  }
});

module.exports = router;
