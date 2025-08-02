const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');

// File-based storage for action logs
const ACTION_LOGS_FILE = path.join(__dirname, '../data/action-logs.json');

// Ensure data directory exists
const ensureDataDirectory = async () => {
  const dataDir = path.dirname(ACTION_LOGS_FILE);
  try {
    await fs.access(dataDir);
  } catch {
    await fs.mkdir(dataDir, { recursive: true });
  }
};

// Load action logs from file
const loadActionLogs = async () => {
  try {
    const data = await fs.readFile(ACTION_LOGS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

// Save action logs to file
const saveActionLogs = async (logs) => {
  await ensureDataDirectory();
  await fs.writeFile(ACTION_LOGS_FILE, JSON.stringify(logs, null, 2));
};

// AI analysis of action completion using OpenAI
const analyzeActionCompletion = async (actionTaken, originalAction, outcome) => {
  if (!process.env.OPENAI_API_KEY) {
    return { 
      progressScore: 7, 
      insights: ['Great job taking action today!'], 
      nextSuggestions: ['Continue with similar actions tomorrow.'] 
    };
  }

  try {
    const OpenAI = require('openai');
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: `Analyze this action completion and provide insights for personal growth. Respond with JSON containing:
          - progressScore (1-10): How well this action contributes to overall goal progress
          - insights (array): 2-3 encouraging insights about the action taken
          - nextSuggestions (array): 2-3 specific suggestions for follow-up actions
          - momentum (string): "building", "maintaining", or "struggling" based on the completion`
        },
        {
          role: "user",
          content: `
          Original suggested action: ${originalAction}
          Action actually taken: ${actionTaken}
          Outcome/reflection: ${outcome}
          `
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 300
    });

    const analysis = JSON.parse(response.choices[0].message.content);
    return {
      progressScore: Math.max(1, Math.min(10, analysis.progressScore || 7)),
      insights: analysis.insights || ['Great effort on taking action today!'],
      nextSuggestions: analysis.nextSuggestions || ['Keep building on this momentum tomorrow.'],
      momentum: analysis.momentum || 'maintaining'
    };
  } catch (error) {
    console.error('Error analyzing action completion:', error);
    return { 
      progressScore: 7, 
      insights: ['Well done on completing an action today!'], 
      nextSuggestions: ['Try to build on this progress tomorrow.'],
      momentum: 'maintaining'
    };
  }
};

// POST /api/actions/complete - Log completed action
router.post('/complete', async (req, res) => {
  try {
    const { 
      userId, 
      originalAction, 
      actionTaken, 
      outcome, 
      difficulty, 
      timeSpent,
      completionType = 'completed' // 'completed', 'partial', 'skipped'
    } = req.body;

    if (!userId || !actionTaken) {
      return res.status(400).json({ error: 'User ID and action taken are required' });
    }

    // Analyze the completion with AI
    const analysis = await analyzeActionCompletion(actionTaken, originalAction, outcome);

    const actionLog = {
      id: Date.now().toString(),
      userId,
      originalAction: originalAction || '',
      actionTaken,
      outcome: outcome || '',
      difficulty: parseInt(difficulty) || 5,
      timeSpent: parseInt(timeSpent) || 0,
      completionType,
      analysis,
      createdAt: new Date().toISOString(),
      date: new Date().toISOString().split('T')[0] // YYYY-MM-DD format
    };

    // Load existing logs and add new one
    const logs = await loadActionLogs();
    logs.push(actionLog);
    await saveActionLogs(logs);

    console.log('Action completion logged:', actionLog);

    res.json({ 
      success: true, 
      id: actionLog.id,
      analysis: analysis
    });
  } catch (error) {
    console.error('Error logging action completion:', error);
    res.status(500).json({ error: 'Failed to log action completion' });
  }
});

// GET /api/actions/history/:userId - Get user's action history
router.get('/history/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 30 } = req.query;
    
    const logs = await loadActionLogs();
    const userLogs = logs
      .filter(log => log.userId === userId)
      .filter(log => {
        const logDate = new Date(log.createdAt);
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));
        return logDate >= cutoffDate;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    res.json(userLogs);
  } catch (error) {
    console.error('Error fetching action history:', error);
    res.status(500).json({ error: 'Failed to fetch action history' });
  }
});

// GET /api/actions/insights/:userId - Get progress insights
router.get('/insights/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const logs = await loadActionLogs();
    const userLogs = logs.filter(log => log.userId === userId);
    
    // Calculate basic insights
    const totalActions = userLogs.length;
    const completedActions = userLogs.filter(log => log.completionType === 'completed').length;
    const averageScore = userLogs.reduce((sum, log) => sum + (log.analysis?.progressScore || 0), 0) / totalActions || 0;
    const recentMomentum = userLogs.slice(0, 5).map(log => log.analysis?.momentum || 'maintaining');
    
    const insights = {
      totalActions,
      completedActions,
      completionRate: totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0,
      averageProgressScore: Math.round(averageScore * 10) / 10,
      currentMomentum: recentMomentum[0] || 'maintaining',
      weeklyProgress: userLogs.slice(0, 7).length
    };
    
    res.json(insights);
  } catch (error) {
    console.error('Error generating insights:', error);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
});

module.exports = router;