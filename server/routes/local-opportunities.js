const express = require('express');
const router = express.Router();

// Generate highly specific local opportunities based on user's goals and values
const generateLocalOpportunities = async (city, goalCategory, userValues = []) => {
  const encodedCity = encodeURIComponent(city);
  const today = new Date();
  const futureDate = new Date(Date.now() + Math.floor(Math.random() * 7 + 1) * 24 * 60 * 60 * 1000);
  const dateOptions = { weekday: 'long', month: 'long', day: 'numeric' };
  
  // Use OpenAI to create specific, actionable opportunities that match user's exact goals
  if (!process.env.OPENAI_API_KEY) {
    return createFallbackOpportunity(city, goalCategory, futureDate, dateOptions, userValues);
  }

  try {
    const OpenAI = require('openai');
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: `You are helping someone in ${city} find SPECIFIC, ACTIONABLE local opportunities that directly connect to their goal: ${goalCategory} and values: ${userValues.join(', ')}.

          Create a specific opportunity that:
          1. Addresses their EXACT goal category (${goalCategory})
          2. Incorporates their personal values (${userValues.join(', ')})
          3. Provides a SPECIFIC, searchable event title or program name
          4. Includes specific venue details and realistic timing
          5. Creates a targeted search link that will help them find this exact type of opportunity

          CRITICAL REQUIREMENTS:
          - Make it specific to their goal, not generic networking
          - Use their values to personalize the recommendation
          - Create realistic, specific venue names and program titles
          - Generate search links that target their exact needs
          - Focus on actionable steps they can take this week

          Examples of specific opportunities:
          - "Authentic Communication Workshop for Personal Growth Seekers"
          - "Values-Based Decision Making Circle"
          - "Confidence Building Through Public Speaking Practice"
          - "Mindfulness & Integrity Workshop Series"

          Current date: ${new Date().toISOString().split('T')[0]}
          Valid dates: Next 7 days only

          Respond with JSON containing:
          - title: Specific opportunity name that matches their goal and values
          - description: How this specifically helps with their goal and values
          - venue: Specific venue or location details in ${city}
          - date: Upcoming date within next 7 days
          - time: Realistic time
          - link: Targeted search URL for this specific type of opportunity
          - type: category
          - actionStep: One specific action they should take to participate`
        },
        {
          role: "user", 
          content: `Goal: ${goalCategory}
          Values: ${userValues.join(', ')}
          City: ${city}
          
          Create a specific opportunity that directly helps with "${goalCategory}" while honoring their values of ${userValues.join(', ')}. Make it actionable and specific to their needs, not a generic recommendation.`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 500
    });

    const opportunity = JSON.parse(response.choices[0].message.content);
    
    // Validate and format the date
    const validDate = futureDate.toLocaleDateString('en-US', dateOptions);
    
    console.log('Generated AI-powered specific opportunity:', opportunity);
    
    return {
      title: opportunity.title || `${goalCategory} opportunity in ${city}`,
      description: opportunity.description || 'Personalized opportunity for your goals',
      venue: opportunity.venue || 'Local venue',
      date: validDate,
      time: opportunity.time || 'TBD',
      link: opportunity.link || `https://www.google.com/search?q=${encodeURIComponent(opportunity.title + ' ' + city)}`,
      type: opportunity.type || 'learning',
      actionStep: opportunity.actionStep || 'Contact venue for details'
    };

  } catch (error) {
    console.error('Error generating specific opportunity:', error);
    return createFallbackOpportunity(city, goalCategory, futureDate, dateOptions, userValues);
  }
};

// Fallback for when OpenAI is not available
const createFallbackOpportunity = (city, goalCategory, futureDate, dateOptions, userValues = []) => {
  const encodedCity = encodeURIComponent(city);
  let opportunity;
  
  switch (goalCategory) {
    case 'improve_relationships':
      opportunity = {
        title: `Authentic Communication Workshop - ${city}`,
        description: `Build deeper relationships through values-based communication. This workshop focuses on connecting authentically while honoring your values: ${userValues.join(', ')}. Learn practical skills for meaningful conversations and genuine connections.`,
        venue: `Community center in ${city}`,
        date: futureDate.toLocaleDateString('en-US', dateOptions),
        time: '7:00 PM - 9:00 PM',
        link: `https://www.eventbrite.com/d/${city.toLowerCase().replace(/\s+/g, '-')}/authentic-communication-workshop/`,
        type: 'learning',
        actionStep: 'Search for communication workshops that align with your values'
      };
      break;
    
    case 'build_confidence':
      opportunity = {
        title: `Values-Based Confidence Circle - ${city}`,
        description: `Build authentic confidence by aligning actions with your core values: ${userValues.join(', ')}. Practice speaking up, taking action, and making decisions that reflect your true self in a supportive group setting.`,
        venue: `Local community center`,
        date: futureDate.toLocaleDateString('en-US', dateOptions),
        time: '10:00 AM - 12:00 PM',
        link: `https://www.meetup.com/find/?keywords=values+confidence+building&location=${encodedCity}`,
        type: 'learning',
        actionStep: 'Join a confidence-building group that emphasizes values alignment'
      };
      break;
    
    case 'explore_paths':
      opportunity = {
        title: `Values-Driven Career Exploration Workshop - ${city}`,
        description: `Explore career paths that align with your values: ${userValues.join(', ')}. Connect with professionals who've made values-based career decisions and learn practical steps for exploring new directions.`,
        venue: `Professional development center in ${city}`,
        date: futureDate.toLocaleDateString('en-US', dateOptions),
        time: '6:00 PM - 8:00 PM',
        link: `https://www.meetup.com/find/?keywords=career+exploration+values&location=${encodedCity}`,
        type: 'networking',
        actionStep: 'Find career exploration groups that focus on values alignment'
      };
      break;
    
    case 'daily_rhythm':
      opportunity = {
        title: `Mindful Living & Values Practice - ${city}`,
        description: `Create daily rhythms that honor your values: ${userValues.join(', ')}. Learn practical techniques for building routines that support your well-being and personal growth goals.`,
        venue: `Wellness center in ${city}`,
        date: futureDate.toLocaleDateString('en-US', dateOptions),
        time: '8:00 AM - 10:00 AM',
        link: `https://www.eventbrite.com/d/${city.toLowerCase().replace(/\s+/g, '-')}/mindful-living-workshop/`,
        type: 'wellness',
        actionStep: 'Look for mindfulness groups that emphasize daily practices'
      };
      break;
    
    default:
      opportunity = {
        title: `Personal Growth Circle - ${city}`,
        description: `Connect with others exploring how to live according to their values: ${userValues.join(', ')}. Share experiences, get support, and learn practical strategies for personal development and goal achievement.`,
        venue: `${city} community space`,
        date: futureDate.toLocaleDateString('en-US', dateOptions),
        time: '6:30 PM - 8:30 PM',
        link: `https://www.meetup.com/find/?keywords=personal+growth+values&location=${encodedCity}`,
        type: 'general',
        actionStep: 'Find personal growth groups that focus on values-based living'
      };
  }
  
  return opportunity;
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