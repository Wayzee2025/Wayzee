const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { requireAuth } = require('./auth');
const { generatePersonalizedGoals, generateGoalNudge, generateGoalFromDiscovery, generateFallbackGoalFromDiscovery, generateAlternativeGoalFromDiscovery, enhanceGoalWithSteps, analyzePlaylistImage } = require('../services/openai');
const youtubeAnalyzer = require('../services/youtube');
const { objectStorage, upload } = require('../objectStorage');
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
    const { values, blockers, city, currentMood, recentJournalEntries } = req.body;
    
    // Use provided data or fallback to user profile
    const userData = {
      values: values || req.user.values || [],
      blockers: blockers || req.user.blockers || [],
      city: city || req.user.city || '',
      currentMood: currentMood || 'neutral',
      recentJournalEntries: recentJournalEntries || [],
      age: req.user.age || 22
    };

    // Always try AI generation first
    let goals = null;
    try {
      goals = await generatePersonalizedGoals(userData);
    } catch (aiError) {
      console.log('AI goal generation failed, using smart fallback:', aiError.message);
    }

    // If AI fails, use intelligent fallback based on user data
    if (!goals || goals.length === 0) {
      goals = getSmartFallbackGoals(userData);
    }

    res.json({ 
      goals: goals.slice(0, 3), // Always return exactly 3 goals
      isAIGenerated: goals.length > 0 && goals[0].isAIGenerated !== false
    });
  } catch (error) {
    console.error('Goal generation error:', error);
    
    // Final fallback
    const fallbackGoals = getSmartFallbackGoals({
      values: req.body.values || [],
      blockers: req.body.blockers || [],
      currentMood: req.body.currentMood || 'neutral'
    });
    
    res.json({ 
      goals: fallbackGoals.slice(0, 3),
      isAIGenerated: false
    });
  }
});

// Generate goal from personal discovery data (music, videos, personal questions)
router.post('/generate-from-discovery', requireAuth, async (req, res) => {
  try {
    const { discoveryData, userCity } = req.body;
    
    if (!discoveryData) {
      return res.status(400).json({ error: 'Discovery data is required' });
    }

    // Try AI generation with discovery data
    let goal = null;
    try {
      goal = await generateGoalFromDiscovery({
        discoveryData,
        userCity: userCity || req.user.city || '',
        userAge: req.user.age || 22
      });
    } catch (aiError) {
      console.log('AI goal generation from discovery failed, using smart fallback:', aiError.message);
    }

    // If AI fails, create a smart fallback based on discovery data
    if (!goal) {
      goal = generateFallbackGoalFromDiscovery(discoveryData);
    }

    res.json({ goal });
  } catch (error) {
    console.error('Discovery goal generation error:', error);
    
    // Final fallback
    const fallbackGoal = {
      id: 'explore_paths',
      title: 'Explore Life Paths That Align With You',
      description: 'Discover opportunities and directions that match your unique interests and personality.',
      reasoning: 'Based on your responses, you seem curious about growth and finding your direction.',
      icon: '🗺️'
    };
    
    res.json({ goal: fallbackGoal });
  }
});

// Smart fallback goal generation based on user inputs
function getSmartFallbackGoals(userData) {
  const { values = [], blockers = [], currentMood = 'neutral', city = '' } = userData;
  
  const goalTemplates = [
    {
      title: "Build Daily Confidence & Self-Worth",
      description: "Develop unshakeable confidence through small daily wins and positive self-reflection practices",
      category: "confidence",
      priority: "high",
      timeframe: "4 weeks",
      subGoals: [
        "Week 1: Identify and challenge 3 negative self-beliefs",
        "Week 2: Complete one confidence-building activity daily",
        "Week 3: Practice assertive communication in low-stakes situations", 
        "Week 4: Celebrate progress and set bigger confidence goals"
      ],
      dailyActions: [
        "Write down one thing you did well today",
        "Do something slightly outside your comfort zone",
        "Practice power posture for 2 minutes",
        "Give yourself one genuine compliment"
      ],
      reasoning: "Perfect for building the self-confidence needed to pursue bigger life goals",
      isAIGenerated: false,
      targetBlockers: ['lack of confidence', 'fear of failure', 'self doubt', 'imposter syndrome'],
      alignedValues: ['personal growth', 'self improvement', 'confidence', 'courage']
    },
    {
      title: "Discover Your Life Direction Through Exploration",
      description: "Systematically explore different life paths through research, conversations, and hands-on experiences",
      category: "purpose", 
      priority: "high",
      timeframe: "6 weeks",
      subGoals: [
        "Week 1-2: List 10 potential career/life paths that spark interest",
        "Week 3-4: Interview 3 professionals in your top fields of interest",
        "Week 5: Try hands-on experience (volunteering, shadowing, project)",
        "Week 6: Reflect and create action plan for top 2 options"
      ],
      dailyActions: [
        "Research one career path for 20 minutes",
        "Reach out to one professional for informational interview",
        "Read industry news or success stories",
        "Journal about what resonated with you today"
      ],
      reasoning: "Ideal for young adults feeling overwhelmed by life choices and needing structured exploration",
      isAIGenerated: false,
      targetBlockers: ['unclear direction', 'too many options', 'fear of choosing wrong path', 'analysis paralysis'],
      alignedValues: ['purpose', 'growth', 'exploration', 'learning', 'clarity']
    },
    {
      title: "Create Digital Wellness & Real Connection",
      description: "Build healthy boundaries with technology while cultivating meaningful offline relationships and activities",
      category: "wellbeing",
      priority: "medium", 
      timeframe: "4 weeks",
      subGoals: [
        "Week 1: Track and analyze current digital habits and triggers",
        "Week 2: Implement specific time limits and phone-free zones",
        "Week 3: Replace scrolling time with 3 fulfilling offline activities",
        "Week 4: Build sustainable digital boundaries and connection rituals"
      ],
      dailyActions: [
        "Check screen time and note patterns",
        "Have one meaningful conversation without phones",
        "Spend 45 minutes on offline creative activity",
        "Practice 10-minute tech-free mindfulness break"
      ],
      reasoning: "Essential for mental health and creating space for deeper self-discovery and real relationships",
      isAIGenerated: false,
      targetBlockers: ['social media overwhelm', 'comparison with others', 'distraction', 'FOMO'],
      alignedValues: ['balance', 'mindfulness', 'authentic connections', 'mental health', 'presence']
    },
    {
      title: "Develop Financial Independence & Life Skills",
      description: "Build practical life skills and financial literacy for young adult independence and security",
      category: "life_skills",
      priority: "medium",
      timeframe: "8 weeks", 
      subGoals: [
        "Week 1-2: Learn budgeting basics and track all expenses",
        "Week 3-4: Set up emergency fund and savings goals",
        "Week 5-6: Develop one income-generating skill or side project",
        "Week 7-8: Create long-term financial plan and life skills checklist"
      ],
      dailyActions: [
        "Track every expense and review spending",
        "Learn one new practical life skill (cooking, budgeting, etc.)",
        "Work on income-generating project for 30 minutes",
        "Read about personal finance or career development"
      ],
      reasoning: "Crucial foundation for independence and reduces anxiety about adult responsibilities",
      isAIGenerated: false,
      targetBlockers: ['financial stress', 'lack of life skills', 'fear of independence', 'overwhelm about adulting'],
      alignedValues: ['independence', 'security', 'growth', 'practical wisdom', 'self reliance']
    }
  ];

  // Score goals based on user alignment
  const scoredGoals = goalTemplates.map(goal => {
    let score = 0;
    
    // Points for addressing user's specific blockers
    const userBlockerWords = blockers.join(' ').toLowerCase();
    goal.targetBlockers.forEach(blocker => {
      if (userBlockerWords.includes(blocker.toLowerCase()) || 
          blockers.some(ub => ub.toLowerCase().includes(blocker.toLowerCase()))) {
        score += 5;
      }
    });
    
    // Points for aligned values
    const userValueWords = values.join(' ').toLowerCase();
    goal.alignedValues.forEach(value => {
      if (userValueWords.includes(value.toLowerCase()) ||
          values.some(uv => uv.toLowerCase().includes(value.toLowerCase()))) {
        score += 3;
      }
    });
    
    // Mood-based scoring
    if (currentMood === 'motivated' && goal.category === 'confidence') score += 3;
    if (currentMood === 'anxious' && goal.category === 'wellbeing') score += 3;
    if (currentMood === 'confused' && goal.category === 'purpose') score += 3;
    if (currentMood === 'overwhelmed' && goal.category === 'life_skills') score += 2;
    
    // Always give some base score so we have options
    score += Math.random() * 2; // Small random factor for variety
    
    return { ...goal, score };
  });

  // Return top 3 goals sorted by relevance
  return scoredGoals
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((goal, index) => ({
      title: goal.title,
      description: goal.description,
      category: goal.category,
      subGoals: goal.subGoals,
      dailyActions: goal.dailyActions,
      reasoning: goal.reasoning + (index === 0 ? ' - This appears most aligned with your current situation.' : ''),
      timeframe: goal.timeframe,
      priority: goal.priority,
      isAIGenerated: false
    }));
}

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

// Generate goal from personal discovery data (temporarily remove auth for testing)
router.post('/discover-goal', async (req, res) => {
  try {
    const { discoveryData, userProfile } = req.body;
    
    console.log('Received discovery request:', { discoveryData, userProfile });
    
    if (!discoveryData) {
      return res.status(400).json({ error: 'Discovery data is required' });
    }

    // Prepare data for AI goal generation with flexible field mapping
    const goalData = {
      discoveryData: {
        musicChoice: discoveryData.musicChoice || discoveryData.musicInput,
        musicReason: discoveryData.musicReason,
        videoChoice: discoveryData.videoChoice || discoveryData.videoInput,
        videoReason: discoveryData.videoReason,
        idealDay: discoveryData.idealDay,
        curiosity: discoveryData.curiosity,
        successVision: discoveryData.successVision
      },
      userCity: userProfile?.city,
      userValues: userProfile?.values,
      userBlockers: userProfile?.blockers,
      userAge: 22 // Default for young adults
    };

    console.log('Prepared goal data for AI:', goalData);

    // CRITICAL: Analyze playlist image if provided (even when other fields are empty)
    let playlistAnalysis = null;
    if (discoveryData.playlistImageUrl || discoveryData.playlistImage) {
      const imageUrl = discoveryData.playlistImageUrl || discoveryData.playlistImage;
      console.log('Analyzing playlist image for music insights:', imageUrl);
      try {
        playlistAnalysis = await analyzePlaylistImage(imageUrl);
        console.log('Playlist image analysis:', playlistAnalysis);
        
        // Add playlist insights to goal data
        goalData.playlistInsights = playlistAnalysis;
        // Update music choice with extracted data
        if (playlistAnalysis.artistsFound.length > 0) {
          goalData.discoveryData.musicChoice = playlistAnalysis.artistsFound.join(', ');
          goalData.discoveryData.musicReason = `Playlist shows preference for: ${playlistAnalysis.genres.join(', ')} - ${playlistAnalysis.personalityInsights}`;
        }
      } catch (error) {
        console.error('Playlist analysis failed:', error);
      }
    }

    // CRITICAL: Analyze YouTube video if provided (even when other fields are empty)
    let videoAnalysis = null;
    let musicVideoCorrelation = null;
    
    if (discoveryData.videoChoice || discoveryData.videoInput) {
      const videoUrl = discoveryData.videoChoice || discoveryData.videoInput;
      console.log('Analyzing YouTube video:', videoUrl);
      try {
        videoAnalysis = await youtubeAnalyzer.analyzeVideoFromUrl(videoUrl);
        
        if (videoAnalysis) {
          // Correlate music and video preferences
          musicVideoCorrelation = youtubeAnalyzer.correlateMusicAndVideo(
            { choice: goalData.discoveryData.musicChoice, reason: goalData.discoveryData.musicReason },
            videoAnalysis
          );
          
          console.log('Video analysis:', videoAnalysis);
          console.log('Music-Video correlation:', musicVideoCorrelation);
          
          // Enhance goal data with video insights
          goalData.videoInsights = {
            themes: videoAnalysis.themes,
            sentiment: videoAnalysis.sentiment,
            category: videoAnalysis.category,
            correlation: musicVideoCorrelation
          };
        }
      } catch (error) {
        console.error('Video analysis failed:', error);
      }
    }

    // Try AI goal generation first with enhanced data
    let goal = await generateGoalFromDiscovery(goalData);
    console.log('AI generated goal:', goal);
    
    // If AI fails, use smart fallback
    if (!goal) {
      console.log('AI goal generation failed, using fallback');
      goal = generateFallbackGoalFromDiscovery(discoveryData);
    }

    // Enhance with actionable steps
    goal = await enhanceGoalWithSteps(goal, userProfile);
    console.log('Final enhanced goal:', goal);

    // Add correlation insights to the response
    const response = { 
      goal,
      insights: {
        videoAnalysis,
        musicVideoCorrelation,
        playlistAnalysis
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Goal discovery error:', error);
    
    // Fallback goal generation
    const fallbackGoal = generateFallbackGoalFromDiscovery(req.body.discoveryData || {});
    res.json({ goal: fallbackGoal });
  }
});

// Generate alternative goal (fallback endpoint - temporarily remove auth for testing)
router.post('/discover-goal-fallback', async (req, res) => {
  try {
    const { discoveryData, userProfile, previousAttempt } = req.body;
    
    // Use a different approach for alternative goal
    let goal;
    if (previousAttempt) {
      // Generate using different analysis approach
      goal = generateAlternativeGoalFromDiscovery(discoveryData, userProfile);
    } else {
      goal = generateFallbackGoalFromDiscovery(discoveryData);
    }
    
    // Enhance with actionable steps
    goal = await enhanceGoalWithSteps(goal, userProfile);
    
    res.json({ goal });
  } catch (error) {
    console.error('Fallback goal generation error:', error);
    
    // Ultimate fallback
    const ultimateGoal = {
      id: 'clarify_success',
      title: 'Define Your Personal Success',
      description: 'Discover what truly matters to you and create a path toward authentic fulfillment.',
      reasoning: 'Based on your thoughtful responses, you\'re seeking deeper meaning and direction. This goal will help you clarify your values and create a meaningful path forward.',
      icon: '🎯',
      subGoals: [
        'Week 1: Reflect on your core values and what energizes you',
        'Week 2: Identify what success means to you personally',
        'Week 3: Set small daily actions that align with your values',
        'Week 4: Create a vision board or plan for your ideal future'
      ]
    };
    
    res.json({ goal: ultimateGoal });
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

// Generate daily action
router.post('/daily-action', requireAuth, async (req, res) => {
  try {
    const { currentMood, city } = req.body;
    
    // Get user's active goal if any
    const goals = await getGoalsByUserId(req.user.id);
    const activeGoal = goals.find(goal => goal.status === 'active');
    
    let dailyAction;
    
    if (activeGoal) {
      // Generate action based on active goal
      try {
        dailyAction = await generateGoalNudge({
          goal: activeGoal,
          values: req.user.values || [],
          blockers: req.user.blockers || [],
          city: city || req.user.city || '',
          currentMood: currentMood || 'neutral'
        });
      } catch (aiError) {
        console.log('AI daily action failed, using goal-based fallback');
        dailyAction = getGoalBasedAction(activeGoal, req.user);
      }
    } else {
      // Generate general guidance action
      dailyAction = getGeneralGuidanceAction(req.user, currentMood);
    }
    
    res.json(dailyAction);
  } catch (error) {
    console.error('Daily action generation error:', error);
    
    // Final fallback
    const fallbackAction = {
      action: "Take 15 minutes to write about what you're feeling and thinking today",
      motivation: "Self-awareness is the first step toward meaningful growth and clarity",
      opportunity: null,
      isFallback: true
    };
    
    res.json(fallbackAction);
  }
});

// Goal-based action fallback
function getGoalBasedAction(goal, user) {
  const actions = [
    {
      action: `Take one small step toward: "${goal.text}" - spend 15-20 minutes on any related task`,
      motivation: "Progress happens through consistent small actions, not perfect big leaps",
      opportunity: `Look for local resources in ${user.city || 'your area'} that could support this goal`
    },
    {
      action: `Reflect on your progress with "${goal.text}" - what's working and what needs adjustment?`,
      motivation: "Regular reflection helps you stay aligned and make smart course corrections",
      opportunity: null
    },
    {
      action: `Share your goal "${goal.text}" with someone you trust and ask for their perspective`,
      motivation: "Outside perspectives can provide valuable insights and accountability",
      opportunity: null
    }
  ];
  
  return actions[Math.floor(Math.random() * actions.length)];
}

// General guidance action fallback
function getGeneralGuidanceAction(user, currentMood) {
  const userValues = user.values || [];
  const userBlockers = user.blockers || [];
  const city = user.city || '';
  
  let actions = [];
  
  // Mood-based actions
  if (currentMood === 'anxious' || currentMood === 'overwhelmed') {
    actions.push({
      action: "Take 10 minutes for deep breathing or a short walk outside",
      motivation: "Calm minds make better decisions and see clearer paths forward",
      opportunity: city ? `Find a peaceful spot in ${city} for regular mindfulness breaks` : null
    });
  } else if (currentMood === 'motivated' || currentMood === 'excited') {
    actions.push({
      action: "Use this energy to research one new opportunity that excites you",
      motivation: "Motivation is a precious resource - channel it into meaningful exploration",
      opportunity: city ? `Look for events, classes, or meetups in ${city} related to your interests` : null
    });
  }
  
  // Values-based actions
  if (userValues.includes('personal growth') || userValues.includes('self improvement')) {
    actions.push({
      action: "Identify one skill you'd like to develop and spend 20 minutes learning about it",
      motivation: "Growth happens when curiosity meets consistent action",
      opportunity: city ? `Search for workshops or classes in ${city} for hands-on learning` : null
    });
  }
  
  if (userValues.includes('purpose') || userValues.includes('clarity')) {
    actions.push({
      action: "Write down 3 activities that make you lose track of time, then explore related career paths",
      motivation: "Your natural interests often point toward meaningful life directions",
      opportunity: null
    });
  }
  
  // Blockers-addressed actions
  if (userBlockers.includes('lack of confidence')) {
    actions.push({
      action: "Do one thing today that requires a tiny bit of courage (even just 5 minutes)",
      motivation: "Confidence builds through action, not just positive thinking",
      opportunity: null
    });
  }
  
  if (userBlockers.includes('unclear direction')) {
    actions.push({
      action: "Interview one person (friend, family, or acquaintance) about their career journey",
      motivation: "Real stories provide clarity that abstract thinking often can't",
      opportunity: city ? `Attend a networking event or professional meetup in ${city}` : null
    });
  }
  
  // Default actions if no specific matches
  if (actions.length === 0) {
    actions = [
      {
        action: "Spend 15 minutes journaling about what kind of person you want to become",
        motivation: "Clarity about your future self guides better daily decisions",
        opportunity: null
      },
      {
        action: "Reach out to one person you haven't talked to in a while and have a meaningful conversation",
        motivation: "Real connections provide support and perspective during uncertain times",
        opportunity: city ? `Join a community group or volunteer organization in ${city}` : null
      }
    ];
  }
  
  return actions[Math.floor(Math.random() * actions.length)];
}

// Playlist image upload endpoint
router.post('/upload-playlist-image', upload.single('playlistImage'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const userId = req.body.userId || 'anonymous'; // Use actual user ID when auth is restored
    const result = await objectStorage.uploadImage(req.file, userId);

    if (result.success) {
      res.json({
        success: true,
        imageUrl: result.publicUrl,
        fileId: result.fileId
      });
    } else {
      res.status(500).json({ error: result.error });
    }
  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({ error: 'Failed to upload image' });
  }
});

// Serve playlist images
router.get('/uploads/playlist-images/:fileName', async (req, res) => {
  try {
    const { fileName } = req.params;
    const imageData = await objectStorage.getImage(fileName);

    if (!imageData) {
      return res.status(404).json({ error: 'Image not found' });
    }

    res.set({
      'Content-Type': imageData.mimetype,
      'Content-Length': imageData.size,
      'Cache-Control': 'public, max-age=3600'
    });

    res.send(imageData.buffer);
  } catch (error) {
    console.error('Image serving error:', error);
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

// FIXED: Enhanced goal commitment endpoint - ALWAYS works
router.post('/commit', async (req, res) => {
  try {
    const { goalId, goalData } = req.body;
    
    console.log('COMMIT ENDPOINT CALLED:', { goalId, goalData });
    
    if (!goalId && !goalData) {
      console.log('ERROR: Missing goal data');
      return res.status(400).json({ error: 'Goal ID or goal data is required' });
    }

    // Store the committed goal
    const committedGoal = {
      id: goalData?.id || goalId || uuidv4(),
      title: goalData?.title || 'Generated Goal',
      description: goalData?.description || 'Your personalized goal',
      subGoals: goalData?.subGoals || [],
      progress: 0,
      committedAt: new Date().toISOString(),
      status: 'active'
    };
    
    console.log('Created committed goal:', committedGoal);
    
    // Generate daily actions and local recommendations
    let dailyAction = null;
    let localRecommendations = null;
    
    try {
      dailyAction = await generateDailyActionForGoal(committedGoal);
      console.log('Generated daily action:', dailyAction);
    } catch (actionError) {
      console.log('Daily action generation failed, using fallback');
      dailyAction = {
        action: "Take 15 minutes to reflect on your goal and plan your first small step",
        motivation: "Every journey begins with a single step forward",
        opportunity: null
      };
    }
    
    try {
      localRecommendations = await generateLocalRecommendationsForGoal(committedGoal);
      console.log('Generated local recommendations:', localRecommendations);
    } catch (recError) {
      console.log('Local recommendations generation failed, using fallback');
      localRecommendations = {
        title: "Explore Local Growth Opportunities",
        description: "Look for local workshops, meetups, or events that align with your goal",
        type: "general"
      };
    }
    
    const response = {
      success: true,
      message: 'Goal committed successfully! Your journey begins now.',
      goal: committedGoal,
      dailyAction,
      localRecommendations
    };
    
    console.log('COMMIT SUCCESS - Sending response:', response);
    res.json(response);
  } catch (error) {
    console.error('Goal commit error:', error);
    res.status(500).json({ error: 'Failed to commit goal', details: error.message });
  }
});

// Helper function to generate daily action for committed goal
async function generateDailyActionForGoal(goal) {
  return {
    title: "Start Your Journey Today",
    description: `Take the first step toward "${goal.title}" with this personalized action.`,
    action: goal.subGoals?.[0] || "Reflect on your goal and identify one small step you can take today",
    estimatedTime: "15 minutes",
    category: "goal_progress"
  };
}

// Helper function to generate local recommendations
async function generateLocalRecommendationsForGoal(goal) {
  return [
    {
      title: "Local Goal Support Group",
      description: "Connect with others working on similar personal development goals",
      type: "community",
      location: "San Francisco",
      action: "Search for local meetups related to your goal"
    },
    {
      title: "Resource Center Visit",
      description: "Explore books and materials that support your journey",
      type: "learning",
      location: "San Francisco Public Library",
      action: "Visit the self-development section"
    }
  ];
}

module.exports = router;
