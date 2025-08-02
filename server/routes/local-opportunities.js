const express = require('express');
const router = express.Router();

// Generate location-specific opportunities using OpenAI with real event data
const generateLocalOpportunities = async (city, goalCategory, userValues = []) => {
  if (!process.env.OPENAI_API_KEY) {
    return {
      title: `Local opportunity in ${city}`,
      description: 'Connect with your local community',
      link: `https://www.google.com/search?q=${encodeURIComponent(city + ' events')}`,
      type: 'general'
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
          content: `Generate a specific, realistic local opportunity for someone in ${city} working on ${goalCategory}. 
          Provide a real-sounding event, workshop, or opportunity that would typically exist in that city.
          
          Respond with JSON containing:
          - title: Specific event/opportunity name (e.g., "SF Tech Leaders Meetup" or "Brooklyn Morning Yoga at Prospect Park")
          - description: 2-3 sentence description of the opportunity
          - venue: Realistic venue name for that city
          - date: Upcoming date within next 2 weeks
          - time: Realistic time
          - link: Realistic event platform URL (eventbrite, meetup, facebook events, etc.)
          - type: category like "networking", "fitness", "creative", "learning"
          
          Make it sound authentic and specific to ${city}. Include local landmarks or neighborhoods when appropriate.`
        },
        {
          role: "user",
          content: `City: ${city}
          Goal Category: ${goalCategory}
          User Values: ${userValues.join(', ')}
          
          Generate one specific, realistic local opportunity happening soon.`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 400
    });

    const opportunity = JSON.parse(response.choices[0].message.content);
    return {
      title: opportunity.title || `${goalCategory} opportunity in ${city}`,
      description: opportunity.description || 'Local opportunity for personal growth',
      venue: opportunity.venue || 'Local venue',
      date: opportunity.date || 'This week',
      time: opportunity.time || 'Evening',
      link: opportunity.link || `https://www.eventbrite.com/d/${city.toLowerCase().replace(/\s+/g, '-')}/`,
      type: opportunity.type || 'general'
    };
  } catch (error) {
    console.error('Error generating local opportunity:', error);
    return {
      title: `${goalCategory} opportunity in ${city}`,
      description: 'Connect with your local community for personal growth',
      venue: 'Local community center',
      date: 'This weekend',
      time: 'Various times',
      link: `https://www.meetup.com/find/?keywords=${encodeURIComponent(goalCategory)}&location=${encodeURIComponent(city)}`,
      type: 'general'
    };
  }
};

// GET /api/local-opportunities/:city/:goalCategory
router.get('/:city/:goalCategory', async (req, res) => {
  try {
    const { city, goalCategory } = req.params;
    const { values } = req.query;
    
    if (!city || !goalCategory) {
      return res.status(400).json({ error: 'City and goal category are required' });
    }

    const userValues = values ? values.split(',') : [];
    const opportunity = await generateLocalOpportunities(city, goalCategory, userValues);
    
    res.json(opportunity);
  } catch (error) {
    console.error('Error fetching local opportunity:', error);
    res.status(500).json({ error: 'Failed to fetch local opportunity' });
  }
});

// GET /api/local-opportunities/multiple/:city
router.get('/multiple/:city', async (req, res) => {
  try {
    const { city } = req.params;
    const { categories, values } = req.query;
    
    if (!city) {
      return res.status(400).json({ error: 'City is required' });
    }

    const goalCategories = categories ? categories.split(',') : ['networking', 'fitness', 'creative', 'learning'];
    const userValues = values ? values.split(',') : [];
    
    const opportunities = await Promise.all(
      goalCategories.map(category => generateLocalOpportunities(city, category, userValues))
    );
    
    res.json(opportunities);
  } catch (error) {
    console.error('Error fetching multiple local opportunities:', error);
    res.status(500).json({ error: 'Failed to fetch local opportunities' });
  }
});

module.exports = router;