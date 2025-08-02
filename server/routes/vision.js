const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');

// File-based storage for vision responses
const VISION_RESPONSES_FILE = path.join(__dirname, '../data/vision-responses.json');

// Ensure data directory exists
const ensureDataDirectory = async () => {
  const dataDir = path.dirname(VISION_RESPONSES_FILE);
  try {
    await fs.access(dataDir);
  } catch {
    await fs.mkdir(dataDir, { recursive: true });
  }
};

// Load vision responses from file
const loadVisionResponses = async () => {
  try {
    const data = await fs.readFile(VISION_RESPONSES_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

// Save vision responses to file
const saveVisionResponses = async (responses) => {
  await ensureDataDirectory();
  await fs.writeFile(VISION_RESPONSES_FILE, JSON.stringify(responses, null, 2));
};

// AI sentiment analysis using OpenAI (if API key available)
const analyzeSentiment = async (text) => {
  if (!process.env.OPENAI_API_KEY) {
    return { sentiment: 'neutral', keywords: [] };
  }

  try {
    const OpenAI = require('openai');
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: "Analyze the sentiment and extract key themes from this future vision text. Respond with JSON containing 'sentiment' (positive/neutral/negative) and 'keywords' (array of key themes/concepts)."
        },
        {
          role: "user",
          content: text
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 200
    });

    const analysis = JSON.parse(response.choices[0].message.content);
    return {
      sentiment: analysis.sentiment || 'neutral',
      keywords: analysis.keywords || []
    };
  } catch (error) {
    console.error('Error analyzing sentiment:', error);
    return { sentiment: 'neutral', keywords: [] };
  }
};

// POST /api/vision-response - Save user's vision response
router.post('/', async (req, res) => {
  try {
    const { questionType, response, confidenceLevel, userId } = req.body;

    if (!questionType || !response) {
      return res.status(400).json({ error: 'Question type and response are required' });
    }

    // Analyze the response with AI
    const analysis = await analyzeSentiment(response);

    const visionResponse = {
      id: Date.now().toString(),
      userId: userId || 'anonymous',
      questionType,
      response,
      confidenceLevel: parseInt(confidenceLevel) || 5,
      sentiment: analysis.sentiment,
      keywords: analysis.keywords,
      createdAt: new Date().toISOString()
    };

    // Load existing responses and add new one
    const responses = await loadVisionResponses();
    responses.push(visionResponse);
    await saveVisionResponses(responses);

    console.log('Vision response saved:', visionResponse);

    res.json({ 
      success: true, 
      id: visionResponse.id,
      analysis: {
        sentiment: analysis.sentiment,
        keywords: analysis.keywords
      }
    });
  } catch (error) {
    console.error('Error saving vision response:', error);
    res.status(500).json({ error: 'Failed to save vision response' });
  }
});

// GET /api/vision-response/:userId - Get user's vision responses
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const responses = await loadVisionResponses();
    const userResponses = responses.filter(r => r.userId === userId);
    
    res.json(userResponses);
  } catch (error) {
    console.error('Error fetching vision responses:', error);
    res.status(500).json({ error: 'Failed to fetch vision responses' });
  }
});

module.exports = router;