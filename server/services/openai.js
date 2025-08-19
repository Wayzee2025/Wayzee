const OpenAI = require('openai');
const fs = require('fs');

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || 'sk-default-key'
});

// Generate personalized goals based on user data
async function generatePersonalizedGoals(userData) {
  try {
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-default-key') {
      console.log('OpenAI API key not configured, using fallback goals');
      return null;
    }

    const prompt = `You are a life coach for young adults. Generate exactly 3 personalized, actionable goals based on this user profile.

**User Profile:**
- Values: ${userData.values?.join(', ') || 'personal growth, purpose'}
- Main Challenges: ${userData.blockers?.join(', ') || 'unclear direction, lack of confidence'}
- Location: ${userData.city || 'Not specified'}
- Current Mood: ${userData.currentMood || 'neutral'}
- Age: ${userData.age || '22'} years old

**Requirements:**
- Goals must be specific, measurable, achievable in 4-8 weeks
- Each goal should directly address their challenges while building on their values
- Include detailed weekly breakdown and daily actionable steps
- Make goals feel personal and relevant to their current life situation

**Return valid JSON array only:**
[
  {
    "title": "Specific goal title addressing main blocker",
    "description": "Clear 2-3 sentence description of what they'll achieve",
    "category": "confidence|purpose|wellbeing|relationships|career|life_skills",
    "timeframe": "X weeks",
    "subGoals": [
      "Week 1: Specific measurable first step",
      "Week 2: Building on week 1 progress", 
      "Week 3: Intermediate milestone",
      "Week 4: Final achievement and reflection"
    ],
    "dailyActions": [
      "Daily habit 1 (5-15 minutes)",
      "Daily habit 2 (practical action)",
      "Daily reflection activity"
    ],
    "reasoning": "Explain exactly why this goal addresses their blocker [X] and aligns with their value [Y]"
  }
]

Generate 3 distinctly different goals that progressively build confidence and direction.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 2500
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) return null;

    // Parse the JSON response
    let goals;
    try {
      goals = JSON.parse(content);
    } catch (parseError) {
      // Try to extract JSON array from the response
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        goals = JSON.parse(jsonMatch[0]);
      } else {
        console.log('No valid JSON found in AI response');
        return null;
      }
    }

    // Validate and format
    if (!Array.isArray(goals) || goals.length === 0) {
      console.log('Invalid goals array from AI');
      return null;
    }

    // Ensure exactly 3 well-formed goals
    const validGoals = goals.slice(0, 3).map((goal, index) => ({
      title: goal.title || `Personalized Goal ${index + 1}`,
      description: goal.description || 'A goal designed specifically for your growth',
      category: goal.category || 'personal_growth',
      timeframe: goal.timeframe || '4 weeks',
      subGoals: Array.isArray(goal.subGoals) && goal.subGoals.length > 0 
        ? goal.subGoals 
        : [`Week 1: Begin foundation work`, `Week 2: Build momentum`, `Week 3: Deepen practice`, `Week 4: Integrate and reflect`],
      dailyActions: Array.isArray(goal.dailyActions) && goal.dailyActions.length > 0
        ? goal.dailyActions
        : [`Take one small step toward this goal daily`, `Reflect on today's progress`],
      reasoning: goal.reasoning || `This goal aligns with your values and addresses your current challenges.`,
      isAIGenerated: true
    }));

    console.log(`Generated ${validGoals.length} AI-powered personalized goals`);
    return validGoals;

  } catch (error) {
    console.error('OpenAI goal generation failed:', error.message);
    return null;
  }
}

// Generate daily nudge
async function generateGoalNudge(data) {
  try {
    const prompt = `Generate a daily nudge for this user to help them progress on their goal.

User Context:
- Current Goal: ${data.goal.text}
- Goal Progress: ${data.goal.progress}%
- Values: ${data.values.join(', ')}
- Blockers: ${data.blockers.join(', ')}
- City: ${data.city}
- Current Mood: ${data.currentMood || 'Not specified'}
- Recent Journal Entry: ${data.recentJournalEntry || 'None'}

Create a personalized daily nudge with:
1. One specific, small action they can take today (15-30 minutes max)
2. One motivational statement aligned with their values
3. One optional local opportunity in their city (if relevant)

Tone: Supportive, calm, motivating, never pushy. Adjust spiritual language only if Faith is in their values.

Return JSON:
{
  "action": "Specific action step for today",
  "motivation": "Motivational statement tied to their values",
  "opportunity": "Local opportunity in their city (optional, can be null)"
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_tokens: 500
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('Nudge generation error:', error);
    throw new Error('Failed to generate daily nudge');
  }
}

// Transcribe audio using Whisper
async function transcribeAudio(audioFilePath) {
  try {
    const audioReadStream = fs.createReadStream(audioFilePath);

    const transcription = await openai.audio.transcriptions.create({
      file: audioReadStream,
      model: "whisper-1",
    });

    return {
      text: transcription.text,
      duration: transcription.duration || 0,
    };
  } catch (error) {
    console.error('Audio transcription error:', error);
    throw new Error('Failed to transcribe audio');
  }
}

// Analyze mood from text
async function analyzeMoodFromText(text) {
  try {
    const prompt = `Analyze the emotional tone and mood of this text. 

Text: "${text}"

Return a mood analysis as JSON:
{
  "primaryMood": "happy|sad|anxious|excited|frustrated|peaceful|overwhelmed|confident|uncertain|grateful",
  "intensity": 0.1-1.0,
  "insights": "Brief insight about their emotional state",
  "supportiveTone": "true if they need encouragement, false if they're doing well"
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_tokens: 300
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('Mood analysis error:', error);
    throw new Error('Failed to analyze mood from text');
  }
}

// Extract insights from journal content for user profiling
async function extractJournalInsights(content, mood, entryType, userProfile) {
  try {
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-default-key') {
      console.log('OpenAI API key not configured, skipping insight extraction');
      return {};
    }

    const prompt = `You are an AI journal analyst. Extract actionable insights from this journal entry to improve personalized recommendations.

**Journal Entry:**
Type: ${entryType}
Detected Mood: ${mood || 'neutral'}
Content: "${content}"

**Current User Context:**
- Values: ${userProfile.values?.join(', ') || 'personal growth'}
- Primary Goal: ${userProfile.primaryGoal || 'self-improvement'}
- Location: ${userProfile.city || 'unknown'}
- Current Challenges: ${userProfile.blockers?.join(', ') || 'unclear direction'}

**Extract and return JSON:**
{
  "themes": ["theme1", "theme2"], // Main topics/concerns mentioned (max 3)
  "interests": ["interest1", "interest2"], // Activities, hobbies, or subjects mentioned (max 3)
  "challenges": ["challenge1", "challenge2"], // Obstacles or struggles mentioned (max 3)
  "mentionedGoals": ["goal1", "goal2"], // Any goals or aspirations mentioned (max 2)
  "personalityTraits": ["trait1", "trait2"], // Personality characteristics observed (max 2)
  "communicationStyle": "descriptive|analytical|emotional|practical", // How they express themselves
  "recommendationAreas": ["area1", "area2"], // Areas where they might benefit from guidance (max 3)
  "confidenceLevel": "low|medium|high", // Overall confidence in content
  "progressIndicators": ["indicator1", "indicator2"] // Signs of growth or positive change (max 2)
}

Focus on extracting meaningful patterns that will help generate better daily actions and recommendations. Be specific but concise.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      max_tokens: 800,
      response_format: { type: "json_object" }
    });

    const insights = JSON.parse(response.choices[0]?.message?.content || '{}');
    
    return {
      themes: insights.themes || [],
      interests: insights.interests || [],
      challenges: insights.challenges || [],
      mentionedGoals: insights.mentionedGoals || [],
      personalityTraits: insights.personalityTraits || [],
      communicationStyle: insights.communicationStyle || 'practical',
      recommendationAreas: insights.recommendationAreas || [],
      confidenceLevel: insights.confidenceLevel || 'medium',
      progressIndicators: insights.progressIndicators || [],
      extractedAt: new Date().toISOString()
    };

  } catch (error) {
    console.error('Error extracting journal insights:', error);
    return {};
  }
}

// Enhanced goal generation with deep personality analysis
async function generateGoalFromDiscovery(data) {
  try {
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-default-key') {
      console.log('OpenAI API key not configured, using fallback goal');
      return null;
    }

    const { discoveryData, userCity, userValues, userBlockers, userAge } = data;
    
    const prompt = `You are Dr. Maya Patel, a renowned life coach and psychologist specializing in young adult development. You excel at creating deeply personalized goals by analyzing personality patterns, values, and aspirations revealed through personal expression.

**CRITICAL REQUIREMENT:** You MUST analyze their SPECIFIC music and video choices with psychological depth. Reference exact names, titles, artists, and content details they provided.

**PLAYLIST IMAGE ANALYSIS AVAILABLE:**
${data.playlistInsights ? `
Playlist Analysis Results:
- Artists Found: ${data.playlistInsights.artistsFound?.join(', ') || 'None visible'}
- Genres Identified: ${data.playlistInsights.genres?.join(', ') || 'Not determined'}
- Personality Insights: ${data.playlistInsights.personalityInsights || 'No insights available'}
- Cultural Context: ${data.playlistInsights.culturalContext || 'No cultural analysis'}
- Emotional Profile: ${data.playlistInsights.emotionalProfile || 'No emotional analysis'}
` : 'No playlist image analysis available'}

**DISCOVERY ANALYSIS:**

🎵 **Musical Identity Analysis:**
Music Choice: "${discoveryData.musicChoice || discoveryData.musicInput || 'Not shared'}"
Personal Connection: "${discoveryData.musicReason || 'Not shared'}"

📺 **Media Preference Analysis:**
Video/Content: "${discoveryData.videoChoice || discoveryData.videoInput || 'Not shared'}"
Impact Explanation: "${discoveryData.videoReason || 'Not shared'}"

💭 **Life Vision Analysis:**
Ideal Day: "${discoveryData.idealDay || 'Not shared'}"
Current Curiosities: "${discoveryData.curiosity || 'Not shared'}"
Success Definition: "${discoveryData.successVision || 'Not shared'}"

**CONTEXT:**
- Location: ${userCity || 'Not specified'}
- Age: ${userAge || '22'}
- Current Values: ${userValues?.join(', ') || 'Not specified'}
- Current Challenges: ${userBlockers?.join(', ') || 'Not specified'}

**CRITICAL ANALYSIS REQUIREMENTS:**

1. **Music Psychology Analysis**: If they mentioned specific artists like "Herbert Groenemeyer" or "Passenger" - analyze what this reveals about their cultural background, emotional depth, language preferences, and introspective nature. German music suggests depth, European sensibility, multilingual appreciation.

2. **Video Content Decoding**: Analyze their specific YouTube video choice - what themes, messages, or content drew them to this particular video? What does this reveal about their learning style, current challenges, or interests?

3. **Cross-Cultural Insights**: If they chose international music (German, etc.) combined with English videos, what does this cultural blend reveal about their worldview and personality?

4. **Specific Reference Requirements**: Your goal reasoning MUST include specific references to their exact music/video choices by name, not generic phrases.

5. **Goal Synthesis**: Create ONE transformative goal that directly connects their specific cultural/musical identity with their stated aspirations.

**RETURN COMPREHENSIVE JSON:**
{
  "id": "precise_category_match",
  "title": "Emotionally resonant goal title that feels personal and inspiring",
  "description": "2-3 sentences that connect their identity to meaningful growth and outcomes",
  "reasoning": "4-5 sentences providing deep psychological insight that SPECIFICALLY references their music choice by artist/song name and video content by title/theme. Analyze what their choices reveal about their cultural background, emotional intelligence, and personal growth journey. Make it feel like you truly understand their unique cultural and media identity.",
  "icon": "perfect emoji",
  "subGoals": [
    "Week 1: Specific action that builds on their interests/strengths",
    "Week 2: Challenge that addresses their growth edge", 
    "Week 3: Integration step that aligns with their values",
    "Week 4: Expansion toward their ideal future vision"
  ],
  "personalityInsights": {
    "coreMotivation": "What fundamentally drives them based on their responses",
    "growthOpportunity": "Key area for development they're ready for",
    "uniqueStrengths": "What makes them special based on their sharing"
  }
}

**GOAL CATEGORIES (choose most fitting):**
- creative_reconnection: Artistic expression, creativity, aesthetic pursuits
- build_confidence: Self-worth, courage, personal empowerment  
- explore_paths: Direction-finding, life exploration, possibility discovery
- daily_rhythm: Structure, wellness, sustainable habits
- improve_relationships: Connection, communication, social growth
- clarify_success: Purpose, meaning, authentic achievement
- develop_skills: Learning, competency, mastery-building
- expand_horizons: Adventure, new experiences, boundary-pushing

Make this feel like the most insightful, personally crafted goal they've ever received - one that shows you truly see and understand their unique potential.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.9,
      max_tokens: 1200
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) return null;

    // Parse the JSON response
    let goal;
    try {
      goal = JSON.parse(content);
    } catch (parseError) {
      console.log('Failed to parse AI goal response:', parseError);
      return null;
    }

    // Validate goal structure
    if (!goal || !goal.id || !goal.title || !goal.description) {
      console.log('AI goal response missing required fields:', goal);
      return null;
    }

    return goal;
  } catch (error) {
    console.error('Goal generation from discovery error:', error);
    return null;
  }
}

// Enhanced fallback goal with alternative analysis
function generateAlternativeGoalFromDiscovery(discoveryData, userProfile) {
  const allResponses = `${discoveryData.musicReason} ${discoveryData.videoReason} ${discoveryData.idealDay} ${discoveryData.curiosity} ${discoveryData.successVision}`.toLowerCase();
  
  // Alternative analysis focusing on different aspects
  const emotionalTone = getEmotionalTone(allResponses);
  const energyLevel = getEnergyLevel(allResponses);
  const socialOrientation = getSocialOrientation(allResponses);
  
  if (emotionalTone === 'introspective' && energyLevel === 'calm') {
    return {
      id: 'daily_rhythm',
      title: 'Create a Mindful Daily Rhythm',
      description: 'Design a sustainable daily routine that honors your need for reflection while building momentum toward your goals.',
      reasoning: 'Your thoughtful responses reveal someone who values depth and intentionality. This goal will help you create structure that supports both inner growth and external progress.',
      icon: '🌅',
      subGoals: [
        'Week 1: Establish a morning routine that centers you',
        'Week 2: Create evening reflection practices',
        'Week 3: Build in time for creative expression',
        'Week 4: Design your ideal weekly rhythm'
      ]
    };
  } else if (socialOrientation === 'connection-focused') {
    return {
      id: 'improve_relationships',
      title: 'Deepen Your Authentic Connections',
      description: 'Build more meaningful relationships by expressing your true self and creating genuine connections with others.',
      reasoning: 'Your shared interests suggest you value authentic expression and connection. This goal will help you bring more of your real self into your relationships.',
      icon: '🤝',
      subGoals: [
        'Week 1: Practice sharing your interests with one person',
        'Week 2: Initiate deeper conversations with friends',
        'Week 3: Express your authentic self in a group setting',
        'Week 4: Plan activities that reflect your true interests'
      ]
    };
  } else {
    return {
      id: 'expand_horizons',
      title: 'Explore New Territories of Growth',
      description: 'Step outside your comfort zone to discover new aspects of yourself and expand your possibilities.',
      reasoning: 'Your diverse interests and curiosity indicate you\'re ready for new challenges. This goal will help you channel that energy into meaningful exploration.',
      icon: '🗺️',
      subGoals: [
        'Week 1: Try one completely new activity or skill',
        'Week 2: Connect with someone in a field that interests you',
        'Week 3: Take on a creative or challenging project',
        'Week 4: Reflect on discoveries and plan next explorations'
      ]
    };
  }
}

// Helper functions for alternative analysis
function getEmotionalTone(text) {
  if (text.includes('calm') || text.includes('peaceful') || text.includes('reflect') || 
      text.includes('quiet') || text.includes('think') || text.includes('meditate')) {
    return 'introspective';
  } else if (text.includes('excited') || text.includes('energy') || text.includes('adventure') || 
             text.includes('fun') || text.includes('active')) {
    return 'energetic';
  }
  return 'balanced';
}

function getEnergyLevel(text) {
  if (text.includes('relax') || text.includes('slow') || text.includes('gentle') || 
      text.includes('peaceful') || text.includes('mindful')) {
    return 'calm';
  } else if (text.includes('fast') || text.includes('intense') || text.includes('challenge') || 
             text.includes('push') || text.includes('achieve')) {
    return 'high';
  }
  return 'moderate';
}

function getSocialOrientation(text) {
  if (text.includes('friends') || text.includes('people') || text.includes('connect') || 
      text.includes('relationship') || text.includes('community') || text.includes('together')) {
    return 'connection-focused';
  } else if (text.includes('alone') || text.includes('self') || text.includes('independent') || 
             text.includes('personal') || text.includes('individual')) {
    return 'self-focused';
  }
  return 'balanced';
}

// Enhance goal with actionable steps
async function enhanceGoalWithSteps(goal, userProfile) {
  if (!goal) return goal;
  
  // If goal already has subGoals, return as is
  if (goal.subGoals && goal.subGoals.length > 0) {
    return goal;
  }
  
  // Add default subGoals if none exist
  const defaultSteps = generateDefaultStepsForCategory(goal.id, userProfile);
  
  return {
    ...goal,
    subGoals: defaultSteps
  };
}

function generateDefaultStepsForCategory(category, userProfile) {
  const stepMap = {
    creative_reconnection: [
      'Week 1: Explore 3 different creative mediums that interest you',
      'Week 2: Create something personal and meaningful',
      'Week 3: Share your creative work with someone you trust',
      'Week 4: Plan a creative project for the next month'
    ],
    build_confidence: [
      'Week 1: Identify and celebrate 3 personal strengths',
      'Week 2: Take on one small challenge outside your comfort zone',
      'Week 3: Practice self-advocacy in a low-stakes situation',
      'Week 4: Reflect on growth and set next confidence goal'
    ],
    explore_paths: [
      'Week 1: Research 3 potential paths that intrigue you',
      'Week 2: Have conversations with people in those fields',
      'Week 3: Try a small project or volunteer in one area',
      'Week 4: Reflect on insights and narrow focus'
    ],
    daily_rhythm: [
      'Week 1: Design and test a morning routine',
      'Week 2: Create consistent evening wind-down practices',
      'Week 3: Integrate meaningful activities into your week',
      'Week 4: Refine your rhythm based on what works'
    ],
    improve_relationships: [
      'Week 1: Practice deeper listening in conversations',
      'Week 2: Share something meaningful about yourself',
      'Week 3: Plan quality time with someone important',
      'Week 4: Reflect on relationship growth and next steps'
    ],
    clarify_success: [
      'Week 1: Define what success means to you personally',
      'Week 2: Identify values that guide your decisions',
      'Week 3: Set small daily actions aligned with your values',
      'Week 4: Create a vision for your ideal future'
    ]
  };
  
  return stepMap[category] || stepMap.clarify_success;
}

// Update the existing fallback function to be more sophisticated
function generateFallbackGoalFromDiscovery(discoveryData) {
  const allText = `${discoveryData.musicReason || ''} ${discoveryData.videoReason || ''} ${discoveryData.idealDay || ''} ${discoveryData.curiosity || ''} ${discoveryData.successVision || ''}`.toLowerCase();

  // Enhanced keyword analysis with scoring
  const categoryScores = {
    creative_reconnection: 0,
    build_confidence: 0,
    explore_paths: 0,
    daily_rhythm: 0,
    improve_relationships: 0,
    clarify_success: 0
  };

  // Creative indicators
  if (allText.match(/\b(creative|art|music|design|writing|express|aesthetic|beautiful|visual|create)\b/g)) {
    categoryScores.creative_reconnection += 3;
  }

  // Confidence indicators  
  if (allText.match(/\b(confident|courage|brave|overcome|challenge|grow|strong|powerful|bold)\b/g)) {
    categoryScores.build_confidence += 3;
  }

  // Exploration indicators
  if (allText.match(/\b(learn|discover|explore|curious|understand|find|new|different|try|experience)\b/g)) {
    categoryScores.explore_paths += 3;
  }

  // Structure indicators
  if (allText.match(/\b(routine|daily|habit|structure|balance|wellness|organized|consistent|rhythm)\b/g)) {
    categoryScores.daily_rhythm += 3;
  }

  // Relationship indicators
  if (allText.match(/\b(friends|people|connect|relationship|community|together|social|family|love)\b/g)) {
    categoryScores.improve_relationships += 3;
  }

  // Purpose indicators  
  if (allText.match(/\b(purpose|meaning|success|goal|vision|future|impact|value|important|fulfill)\b/g)) {
    categoryScores.clarify_success += 3;
  }

  // Find highest scoring category
  const topCategory = Object.entries(categoryScores).reduce((a, b) => 
    categoryScores[a[0]] > categoryScores[b[0]] ? a : b
  )[0];

  const goalTemplates = {
    creative_reconnection: {
      id: 'creative_reconnection',
      title: 'Reconnect With Your Creative Soul',
      description: 'Rediscover and develop your creative talents through meaningful projects that express your authentic self.',
      reasoning: 'Your responses reveal a strong connection to creative expression and aesthetics. This goal will help you tap into that creative energy and channel it into fulfilling projects.',
      icon: '🎨'
    },
    build_confidence: {
      id: 'build_confidence', 
      title: 'Build Unshakeable Self-Confidence',
      description: 'Develop genuine confidence through small daily wins and stepping courageously outside your comfort zone.',
      reasoning: 'Your vision for growth suggests a desire to feel more confident and capable. This goal focuses on building that inner strength through consistent action.',
      icon: '💪'
    },
    explore_paths: {
      id: 'explore_paths',
      title: 'Discover Your Unique Life Path',
      description: 'Systematically explore opportunities and directions that match your interests, values, and natural curiosity.',
      reasoning: 'Your curiosity and desire to explore come through clearly in your responses. This goal will help you channel that exploration into discovering your ideal direction.',
      icon: '🗺️'
    },
    daily_rhythm: {
      id: 'daily_rhythm',
      title: 'Create Your Ideal Daily Rhythm',
      description: 'Design sustainable daily habits and routines that energize you and support your wellbeing and goals.',
      reasoning: 'Your ideal day vision suggests you value structure and balance. This goal will help you create the daily rhythm that supports your best self.',
      icon: '⏰'
    },
    improve_relationships: {
      id: 'improve_relationships',
      title: 'Cultivate Meaningful Connections',
      description: 'Build deeper, more authentic relationships by expressing your true self and creating genuine connections.',
      reasoning: 'Your responses show you value connection and authentic expression. This goal will help you bring more of your real self into your relationships.',
      icon: '🤝'
    },
    clarify_success: {
      id: 'clarify_success',
      title: 'Define Your Personal Success',
      description: 'Discover what truly matters to you and create a path toward authentic fulfillment and meaningful achievement.',
      reasoning: 'Your thoughtful responses show you\'re seeking deeper meaning and purpose. This goal will help you define what success truly means to you.',
      icon: '🎯'
    }
  };

  const selectedGoal = goalTemplates[topCategory];
  
  // Add subGoals using the enhanced helper
  return {
    ...selectedGoal,
    subGoals: generateDefaultStepsForCategory(topCategory, {})
  };
}

// Fallback goal generation based on discovery data patterns  
function generateFallbackGoalFromDiscovery(discoveryData) {
  const musicMood = (discoveryData.musicReason || '').toLowerCase();
  const videoInterest = (discoveryData.videoReason || '').toLowerCase();
  const curiosity = (discoveryData.curiosity || '').toLowerCase();
  const idealDay = (discoveryData.idealDay || '').toLowerCase();
  const successVision = (discoveryData.successVision || '').toLowerCase();

  // Combine all text for analysis
  const allText = `${musicMood} ${videoInterest} ${curiosity} ${idealDay} ${successVision}`;

  let selectedGoal;
  
  // Goal determination logic based on keywords
  if (allText.includes('creative') || allText.includes('art') || allText.includes('music') || 
      allText.includes('design') || allText.includes('writing') || allText.includes('express')) {
    selectedGoal = {
      id: 'creative_reconnection',
      title: 'Reconnect With Your Creative Self',
      description: 'Explore and develop your creative talents through meaningful projects that align with your artistic interests.',
      reasoning: 'Your responses show a strong connection to creative expression. This goal will help you tap into that creative energy and develop it further.',
      icon: '🎨'
    };
  } else if (allText.includes('confident') || allText.includes('courage') || allText.includes('brave') || 
             allText.includes('overcome') || allText.includes('challenge') || allText.includes('grow')) {
    selectedGoal = {
      id: 'build_confidence',
      title: 'Build Confidence Through Daily Challenges',
      description: 'Develop unshakeable self-confidence through small daily wins and stepping outside your comfort zone.',
      reasoning: 'Your vision for success suggests a desire to feel more confident and capable. This goal focuses on building that inner strength.',
      icon: '💪'
    };
  } else if (allText.includes('learn') || allText.includes('discover') || allText.includes('explore') || 
             allText.includes('curious') || allText.includes('understand') || allText.includes('find')) {
    selectedGoal = {
      id: 'explore_paths',
      title: 'Explore Life Paths That Align With You',
      description: 'Systematically discover opportunities and directions that match your unique interests and values.',
      reasoning: 'Your curiosity and desire to explore come through clearly in your responses. This goal will help you channel that exploration productively.',
      icon: '🗺️'
    };
  } else if (allText.includes('routine') || allText.includes('daily') || allText.includes('habit') || 
             allText.includes('structure') || allText.includes('balance') || allText.includes('wellness')) {
    selectedGoal = {
      id: 'daily_rhythm',
      title: 'Establish a Daily Rhythm That Energizes You',
      description: 'Create sustainable daily habits and routines that support your wellbeing and goals.',
      reasoning: 'Your ideal day vision suggests you value structure and balance. This goal will help you create the daily rhythm you crave.',
      icon: '⏰'
    };
  } else {
    // Default fallback
    selectedGoal = {
      id: 'clarify_success',
      title: 'Clarify What Success Means to You',
      description: 'Define your personal vision of success and create a path to achieve it authentically.',
      reasoning: 'Your thoughtful responses show you\'re seeking deeper meaning and purpose. This goal will help you define what truly matters to you.',
      icon: '🎯'
    };
  }
  
  // Add subGoals to the selected goal
  return {
    ...selectedGoal,
    subGoals: generateDefaultStepsForCategory(selectedGoal.id, {})
  };
}

// Generate alternative goal from discovery (used as fallback)
function generateAlternativeGoalFromDiscovery(discoveryData, userProfile) {
  // Alternative goals based on discovery patterns
  const alternativeGoals = [
    {
      id: 'authentic_self_discovery',
      title: 'Authentic Self-Discovery Through Creative Expression',
      description: 'Explore your authentic self through various forms of creative expression and meaningful content engagement.',
      reasoning: 'Based on your media preferences, you seem drawn to authentic expression and meaningful content.',
      icon: '🎨',
      subGoals: [
        'Week 1: Create a personal playlist that reflects your current emotional state',
        'Week 2: Engage with content creators who inspire authentic self-expression',
        'Week 3: Try a new form of creative expression (writing, music, art)',
        'Week 4: Share your creative work with a supportive community'
      ]
    },
    {
      id: 'digital_wellness_journey', 
      title: 'Intentional Digital Wellness & Mindful Content Consumption',
      description: 'Build a healthier relationship with digital content while maintaining meaningful engagement.',
      reasoning: 'Your content choices suggest you value depth over surface-level engagement.',
      icon: '🧘',
      subGoals: [
        'Week 1: Audit current digital consumption patterns',
        'Week 2: Curate high-quality content sources aligned with your values',
        'Week 3: Establish mindful viewing/listening routines',
        'Week 4: Create balance between digital engagement and offline activities'
      ]
    },
    {
      id: 'cultural_bridge_building',
      title: 'Cultural Bridge-Building Through Global Perspectives',
      description: 'Explore different cultures and perspectives to broaden your worldview and understanding.',
      reasoning: 'Your diverse content interests suggest openness to global perspectives and cultural learning.',
      icon: '🌍',
      subGoals: [
        'Week 1: Explore music and content from 3 different cultures',
        'Week 2: Connect with people from different cultural backgrounds',
        'Week 3: Learn about global issues through authentic voices',
        'Week 4: Find ways to contribute to cross-cultural understanding'
      ]
    }
  ];

  // Select based on available discovery data
  if (discoveryData.musicChoice || discoveryData.musicReason) {
    return alternativeGoals[0]; // Creative expression
  } else if (discoveryData.videoChoice || discoveryData.videoReason) {
    return alternativeGoals[1]; // Digital wellness
  } else {
    return alternativeGoals[2]; // Cultural bridge-building
  }
}

// CRITICAL: Analyze playlist image to extract music preferences
async function analyzePlaylistImage(imageUrl) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured');
    }

    const prompt = `You are a music psychology expert. Analyze this playlist/album cover image to extract deep personality insights.

**CRITICAL ANALYSIS REQUIREMENTS:**
1. Identify all visible artist names, song titles, album names
2. Determine music genres represented
3. Analyze what this music taste reveals about personality, cultural background, emotional depth
4. Extract insights about values, life stage, emotional intelligence
5. Consider cultural significance (German music = depth, indie = authenticity, etc.)

**Return detailed JSON:**
{
  "artistsFound": ["Artist Name 1", "Artist Name 2"],
  "songsVisible": ["Song Title 1", "Song Title 2"],
  "albumsVisible": ["Album Name 1"],
  "genres": ["indie", "german rock", "alternative"],
  "personalityInsights": "Deep analysis of what this music taste reveals about their personality, emotional depth, cultural background, and life values",
  "culturalContext": "Analysis of cultural significance and what it suggests about their worldview",
  "emotionalProfile": "What their music choices reveal about their emotional intelligence and current life phase",
  "goalRelevance": "How these music preferences should influence their personal development goals"
}

Analyze every visible text and provide specific, detailed insights.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: prompt
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl
              }
            }
          ]
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 1000
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) return null;

    return JSON.parse(content);
  } catch (error) {
    console.error('Playlist image analysis error:', error);
    throw error;
  }
}

module.exports = {
  generatePersonalizedGoals,
  generateGoalNudge,
  transcribeAudio,
  analyzeMoodFromText,
  extractJournalInsights,
  generateGoalFromDiscovery,
  generateFallbackGoalFromDiscovery,
  generateAlternativeGoalFromDiscovery,
  enhanceGoalWithSteps,
  analyzePlaylistImage
};
