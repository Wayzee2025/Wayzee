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

// Generate goal from personal discovery data (music, videos, personal questions)
async function generateGoalFromDiscovery(data) {
  try {
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-default-key') {
      console.log('OpenAI API key not configured, using fallback goal');
      return null;
    }

    const { discoveryData, userCity, userAge } = data;
    
    const prompt = `You are a life coach specializing in young adults. Create a highly personalized goal based on this unique discovery data about a ${userAge || 22}-year-old from ${userCity || 'their location'}.

**Personal Discovery Data:**

🎵 **Music Input:**
- Music/Playlist: "${discoveryData.musicInput || 'Not provided'}"
- Why it represents them: "${discoveryData.musicReason || 'Not provided'}"

📺 **Video Content:**
- Video: "${discoveryData.videoInput || 'Not provided'}"
- Why it stood out: "${discoveryData.videoReason || 'Not provided'}"

✨ **Personal Insights:**
- Ideal day vision: "${discoveryData.idealDay || 'Not provided'}"
- Natural curiosities: "${discoveryData.curiosity || 'Not provided'}"
- 6-month success vision: "${discoveryData.successVision || 'Not provided'}"

**Your Task:**
Analyze these inputs to understand their personality, interests, values, and aspirations. Then create ONE perfect goal that feels personally meaningful and exciting to them.

**Return valid JSON object only:**
{
  "id": "goal_category_identifier",
  "title": "Compelling goal title that speaks to their soul",
  "description": "2-3 sentences explaining what they'll achieve and why it matters to them specifically",
  "reasoning": "3-4 sentences connecting their music taste, video interests, and personal insights to explain why this goal is perfect for them. Reference specific details they shared.",
  "icon": "relevant emoji that captures the goal's essence"
}

**Goal Categories to choose from:**
- creative_reconnection (for artistic/creative pursuits)
- build_confidence (for self-development and courage)
- explore_paths (for discovery and direction-finding)
- daily_rhythm (for structure and wellness)
- improve_relationships (for social connections)
- clarify_success (for purpose and meaning)

Make this goal feel like it was designed specifically for them based on what they shared about their personality through music, videos, and personal reflections.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.8,
      max_tokens: 800
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) return null;

    // Parse the JSON response
    let goal;
    try {
      goal = JSON.parse(content);
    } catch (parseError) {
      // Try to extract JSON object from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        goal = JSON.parse(jsonMatch[0]);
      } else {
        console.log('No valid JSON found in AI goal response');
        return null;
      }
    }

    // Validate goal structure
    if (!goal || typeof goal !== 'object') {
      console.log('Invalid goal object from AI');
      return null;
    }

    // Ensure required fields
    return {
      id: goal.id || 'explore_paths',
      title: goal.title || 'Explore Your Unique Path',
      description: goal.description || 'Discover opportunities that align with your interests and personality.',
      reasoning: goal.reasoning || 'Based on your shared interests, this goal will help you grow in meaningful ways.',
      icon: goal.icon || '🎯'
    };

  } catch (error) {
    console.error('Error generating goal from discovery:', error);
    return null;
  }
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

  // Goal determination logic based on keywords
  if (allText.includes('creative') || allText.includes('art') || allText.includes('music') || 
      allText.includes('design') || allText.includes('writing') || allText.includes('express')) {
    return {
      id: 'creative_reconnection',
      title: 'Reconnect With Your Creative Self',
      description: 'Explore and develop your creative talents through meaningful projects that align with your artistic interests.',
      reasoning: 'Your responses show a strong connection to creative expression. This goal will help you tap into that creative energy and develop it further.',
      icon: '🎨'
    };
  } else if (allText.includes('confident') || allText.includes('courage') || allText.includes('brave') || 
             allText.includes('overcome') || allText.includes('challenge') || allText.includes('grow')) {
    return {
      id: 'build_confidence',
      title: 'Build Confidence Through Daily Challenges',
      description: 'Develop unshakeable self-confidence through small daily wins and stepping outside your comfort zone.',
      reasoning: 'Your vision for success suggests a desire to feel more confident and capable. This goal focuses on building that inner strength.',
      icon: '💪'
    };
  } else if (allText.includes('learn') || allText.includes('discover') || allText.includes('explore') || 
             allText.includes('curious') || allText.includes('understand') || allText.includes('find')) {
    return {
      id: 'explore_paths',
      title: 'Explore Life Paths That Align With You',
      description: 'Systematically discover opportunities and directions that match your unique interests and values.',
      reasoning: 'Your curiosity and desire to explore come through clearly in your responses. This goal will help you channel that exploration productively.',
      icon: '🗺️'
    };
  } else if (allText.includes('routine') || allText.includes('daily') || allText.includes('habit') || 
             allText.includes('structure') || allText.includes('balance') || allText.includes('wellness')) {
    return {
      id: 'daily_rhythm',
      title: 'Establish a Daily Rhythm That Energizes You',
      description: 'Create sustainable daily habits and routines that support your wellbeing and goals.',
      reasoning: 'Your ideal day vision suggests you value structure and balance. This goal will help you create the daily rhythm you crave.',
      icon: '⏰'
    };
  } else {
    // Default fallback
    return {
      id: 'clarify_success',
      title: 'Clarify What Success Means to You',
      description: 'Define your personal vision of success and create a path to achieve it authentically.',
      reasoning: 'Your thoughtful responses show you\'re seeking deeper meaning and purpose. This goal will help you define what truly matters to you.',
      icon: '🎯'
    };
  }
}

module.exports = {
  generatePersonalizedGoals,
  generateGoalNudge,
  transcribeAudio,
  analyzeMoodFromText,
  extractJournalInsights,
  generateGoalFromDiscovery,
  generateFallbackGoalFromDiscovery
};
