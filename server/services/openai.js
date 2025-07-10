const OpenAI = require('openai');
const fs = require('fs');

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || 'sk-default-key'
});

// Generate personalized goals based on user data
async function generatePersonalizedGoals(userData) {
  try {
    const prompt = `You are an AI coach helping users find clarity and direction. Generate 2-3 personalized goals for this user.

User Data:
- Values: ${userData.values.join(', ')}
- Blockers: ${userData.blockers.join(', ')}
- City: ${userData.city}
- Current Mood: ${userData.currentMood || 'Not specified'}
- Recent Journal Insights: ${userData.recentJournalEntries.join('. ') || 'None'}

Guidelines:
- Goals should be achievable within 2-4 weeks
- Address their specific blockers
- Align with their selected values
- Include actionable steps
- Use supportive, non-judgmental tone
- Consider their location for relevant opportunities

Return JSON with this structure:
{
  "goals": [
    {
      "title": "Goal title",
      "description": "Detailed description",
      "category": "personal_growth|creativity|relationships|purpose|wellbeing",
      "subGoals": ["Sub-goal 1", "Sub-goal 2", "Sub-goal 3"],
      "reasoning": "Why this goal fits their values and addresses their blockers"
    }
  ]
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_tokens: 1500
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('Goal generation error:', error);
    throw new Error('Failed to generate personalized goals');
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

module.exports = {
  generatePersonalizedGoals,
  generateGoalNudge,
  transcribeAudio,
  analyzeMoodFromText
};
