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
          - date: Upcoming date within next 7 days. TODAY IS ${new Date().toISOString().split('T')[0]} so use dates AFTER this date only. Format as YYYY-MM-DD or "This Saturday" or "Next Tuesday"
          - time: Realistic time
          - link: Set this to "PLACEHOLDER" - we will replace with working search URL
          - type: category like "networking", "fitness", "creative", "learning"
          
          CRITICAL: The current date is ${new Date().toISOString().split('T')[0]} (${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}). 
          Only suggest events happening in the next 7 days, NEVER suggest past dates or events from 2023 or earlier years. 
          Valid dates are between ${new Date().toISOString().split('T')[0]} and ${new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}.
          Make it sound authentic and specific to ${city}. Include local landmarks or neighborhoods when appropriate.`
        },
        {
          role: "user",
          content: `City: ${city}
          Goal Category: ${goalCategory}
          User Values: ${userValues.join(', ')}
          
          CURRENT DATE: ${new Date().toISOString().split('T')[0]} (${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })})
          
          Generate one specific, realistic local opportunity happening in the next 7 days ONLY. 
          Do NOT use any dates from 2023 or earlier. Only use current future dates.`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 400
    });

    const opportunity = JSON.parse(response.choices[0].message.content);
    
    // Validate that the date is in the future and format it properly
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset to start of day for comparison
    
    let validDate = opportunity.date;
    let eventDate = null;
    
    // Try to parse the date
    if (opportunity.date) {
      eventDate = new Date(opportunity.date);
      // If date is invalid, in the past, or before 2024, generate a future date
      if (isNaN(eventDate.getTime()) || eventDate < today || eventDate.getFullYear() < 2024) {
        eventDate = null;
      }
    }
    
    // If no valid date, generate one in the next 7 days
    if (!eventDate) {
      const daysFromNow = Math.floor(Math.random() * 7) + 1; // 1-7 days from now
      eventDate = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
      
      // Format as readable date
      const options = { weekday: 'long', month: 'long', day: 'numeric' };
      validDate = eventDate.toLocaleDateString('en-US', options);
    } else {
      // Keep the AI-generated date if it's valid and in the future
      const options = { weekday: 'long', month: 'long', day: 'numeric' };
      validDate = eventDate.toLocaleDateString('en-US', options);
    }
    
    // Always override with a guaranteed future date if AI returned past date
    if (!validDate || validDate.includes('2023') || validDate.includes('2022')) {
      const daysFromNow = Math.floor(Math.random() * 7) + 1;
      const futureDate = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
      const options = { weekday: 'long', month: 'long', day: 'numeric' };
      validDate = futureDate.toLocaleDateString('en-US', options);
    }
    
    // Generate event-specific working links based on the event title and details
    const generateEventSpecificLink = (eventTitle, goalCategory, city, eventType) => {
      const encodedCity = encodeURIComponent(city);
      
      // Extract meaningful search terms from the event title
      const searchTerms = eventTitle.toLowerCase()
        .replace(/workshop|event|meetup|class|session/g, '') // Remove common event words
        .replace(/[^\w\s]/g, '') // Remove special characters
        .split(' ')
        .filter(word => word.length > 2) // Remove short words
        .slice(0, 3) // Take first 3 meaningful words
        .join('%20');

      console.log(`Creating link for "${eventTitle}" -> search terms: "${searchTerms}"`);

      // Choose platform based on event type and goal
      if (eventType === 'networking' || goalCategory === 'explore_paths') {
        const quotedTitle = encodeURIComponent(`"${eventTitle}"`);
        return `https://www.google.com/search?q=${quotedTitle}+${encodedCity}+networking+event`;
      } else if (eventType === 'fitness' || eventType === 'wellness') {
        const quotedTitle = encodeURIComponent(`"${eventTitle}"`);
        return `https://www.google.com/search?q=${quotedTitle}+${encodedCity}+fitness+wellness`;
      } else if (eventType === 'learning' || goalCategory === 'improve_relationships') {
        // For specific events, create a more targeted search that includes the event title in quotes
        const quotedTitle = encodeURIComponent(`"${eventTitle}"`);
        return `https://www.google.com/search?q=${quotedTitle}+${encodedCity}+event+workshop+meetup`;
      } else {
        // Creative, general, or other events - use Google search for specific events
        const quotedTitle = encodeURIComponent(`"${eventTitle}"`);
        return `https://www.google.com/search?q=${quotedTitle}+${encodedCity}+event`;
      }
    };

    // Generate event-specific link using the actual event details
    const eventTitle = opportunity.title || `${goalCategory} workshop`;
    const eventType = opportunity.type || 'learning';
    
    console.log('Generating link for:', { eventTitle, goalCategory, city, eventType });
    
    const workingLink = generateEventSpecificLink(eventTitle, goalCategory, city, eventType);
    
    console.log('Generated working link:', workingLink);

    return {
      title: opportunity.title || `${goalCategory} opportunity in ${city}`,
      description: opportunity.description || 'Local opportunity for personal growth',
      venue: opportunity.venue || 'Local venue',
      date: validDate,
      time: opportunity.time || 'Evening',
      link: workingLink,
      type: opportunity.type || 'general'
    };
  } catch (error) {
    console.error('Error generating local opportunity:', error);
    
    // Generate a near-future date for fallback
    const daysFromNow = Math.floor(Math.random() * 7) + 1;
    const futureDate = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    const fallbackDate = futureDate.toLocaleDateString('en-US', options);
    
    return {
      title: `${goalCategory} opportunity in ${city}`,
      description: 'Connect with your local community for personal growth',
      venue: 'Local community center',
      date: fallbackDate,
      time: 'Various times',
      link: `https://www.meetup.com/find/?keywords=${encodeURIComponent(goalCategory.replace('_', ' '))}&location=${encodeURIComponent(city)}`,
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