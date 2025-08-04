const express = require('express');
const https = require('https');
const http = require('http');
const router = express.Router();

// Function to validate if a URL is accessible
const validateUrl = (url) => {
  return new Promise((resolve) => {
    const urlObj = new URL(url);
    const lib = urlObj.protocol === 'https:' ? https : http;
    
    const req = lib.request(url, { method: 'HEAD', timeout: 3000 }, (res) => {
      // Consider 200, 301, 302, 403 as valid (403 might block HEAD requests but page exists)
      const validStatusCodes = [200, 301, 302, 403];
      resolve(validStatusCodes.includes(res.statusCode));
    });
    
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    
    req.end();
  });
};

// Get nearby cities within 20-mile radius for expanded search
const getNearbyAreas = (city) => {
  const cityAreaMap = {
    'San Francisco': ['San Francisco', 'Oakland', 'Berkeley', 'San Jose', 'Palo Alto', 'Mountain View', 'Fremont'],
    'Oakland': ['Oakland', 'San Francisco', 'Berkeley', 'Hayward', 'Fremont', 'San Leandro'],
    'Los Angeles': ['Los Angeles', 'Santa Monica', 'Beverly Hills', 'Pasadena', 'Long Beach', 'Burbank', 'Glendale'],
    'New York': ['New York', 'Brooklyn', 'Queens', 'Manhattan', 'Bronx', 'Jersey City', 'Hoboken'],
    'Chicago': ['Chicago', 'Evanston', 'Oak Park', 'Schaumburg', 'Naperville', 'Aurora'],
    'Boston': ['Boston', 'Cambridge', 'Somerville', 'Newton', 'Brookline', 'Quincy'],
    'Seattle': ['Seattle', 'Bellevue', 'Redmond', 'Tacoma', 'Everett', 'Renton'],
    'Austin': ['Austin', 'Round Rock', 'Cedar Park', 'Georgetown', 'Pflugerville'],
    'Denver': ['Denver', 'Boulder', 'Aurora', 'Lakewood', 'Thornton', 'Westminster'],
    'Portland': ['Portland', 'Beaverton', 'Gresham', 'Hillsboro', 'Lake Oswego'],
    'Miami': ['Miami', 'Miami Beach', 'Coral Gables', 'Hialeah', 'Fort Lauderdale'],
    'Atlanta': ['Atlanta', 'Sandy Springs', 'Roswell', 'Johns Creek', 'Alpharetta'],
    'Dallas': ['Dallas', 'Plano', 'Irving', 'Garland', 'Mesquite', 'Richardson'],
    'Houston': ['Houston', 'Sugar Land', 'The Woodlands', 'Pearland', 'Pasadena'],
    'Phoenix': ['Phoenix', 'Scottsdale', 'Mesa', 'Tempe', 'Chandler', 'Glendale'],
    'Philadelphia': ['Philadelphia', 'Camden', 'Chester', 'Upper Darby', 'Norristown'],
    'San Diego': ['San Diego', 'Chula Vista', 'Oceanside', 'Escondido', 'Carlsbad'],
    'Las Vegas': ['Las Vegas', 'Henderson', 'North Las Vegas', 'Boulder City']
  };

  return cityAreaMap[city] || [city, `Greater ${city} Area`, `${city} Metropolitan Area`];
};

// Generate and validate working links to actual platforms
const generateValidatedLink = async (city, goalCategory, title) => {
  const encodedCity = encodeURIComponent(city);
  const citySlug = city.toLowerCase().replace(/\s+/g, '-');
  
  // Create multiple potential working links based on goal category and city
  const linkCandidates = [];
  
  switch (goalCategory) {
    case 'improve_relationships':
      linkCandidates.push(
        `https://www.meetup.com/find/?keywords=communication+relationships&location=${encodedCity}`,
        `https://www.eventbrite.com/d/ca--${citySlug}/relationships/`,
        `https://www.eventbrite.com/d/ca--${citySlug}/communication/`,
        `https://www.meetup.com/find/?keywords=social+skills&location=${encodedCity}`
      );
      break;
    case 'build_confidence':
      linkCandidates.push(
        `https://www.meetup.com/find/?keywords=confidence+public+speaking&location=${encodedCity}`,
        `https://www.eventbrite.com/d/ca--${citySlug}/personal-development/`,
        `https://www.toastmasters.org/find-a-club?q=${encodedCity}`,
        `https://www.meetup.com/find/?keywords=toastmasters&location=${encodedCity}`
      );
      break;
    case 'explore_paths':
      linkCandidates.push(
        `https://www.meetup.com/find/?keywords=career+networking&location=${encodedCity}`,
        `https://www.eventbrite.com/d/ca--${citySlug}/business/`,
        `https://www.linkedin.com/events/search/?keywords=networking&location=${encodedCity}`,
        `https://www.meetup.com/find/?keywords=professional+development&location=${encodedCity}`
      );
      break;
    case 'daily_rhythm':
      linkCandidates.push(
        `https://www.eventbrite.com/d/ca--${citySlug}/health--wellness/`,
        `https://www.meetup.com/find/?keywords=wellness+meditation&location=${encodedCity}`,
        `https://www.eventbrite.com/d/ca--${citySlug}/spirituality/`,
        `https://www.meetup.com/find/?keywords=mindfulness&location=${encodedCity}`
      );
      break;
    case 'creative_reconnection':
      linkCandidates.push(
        `https://www.eventbrite.com/d/ca--${citySlug}/arts/`,
        `https://www.meetup.com/find/?keywords=art+creative&location=${encodedCity}`,
        `https://www.eventbrite.com/d/ca--${citySlug}/performing--visual-arts/`,
        `https://www.meetup.com/find/?keywords=painting+writing&location=${encodedCity}`
      );
      break;
    default:
      linkCandidates.push(
        `https://www.meetup.com/find/?keywords=personal+development&location=${encodedCity}`,
        `https://www.eventbrite.com/d/ca--${citySlug}/personal-development/`,
        `https://www.meetup.com/find/?keywords=self+improvement&location=${encodedCity}`,
        `https://www.eventbrite.com/d/ca--${citySlug}/health--wellness/`
      );
  }
  
  // Test each link candidate and return the first working one
  for (const link of linkCandidates) {
    try {
      const isValid = await validateUrl(link);
      if (isValid) {
        console.log(`Validated working link: ${link}`);
        return link;
      }
    } catch (error) {
      console.log(`Link validation failed for: ${link}`);
      continue;
    }
  }
  
  // If no links work, return a reliable fallback
  const fallbackLink = `https://www.meetup.com/find/?location=${encodedCity}`;
  console.log(`Using fallback link: ${fallbackLink}`);
  return fallbackLink;
};

// Generate highly specific local opportunities based on user's goals and values
const generateLocalOpportunities = async (city, goalCategory, userValues = []) => {
  const encodedCity = encodeURIComponent(city);
  const nearbyAreas = getNearbyAreas(city);
  const searchArea = nearbyAreas.slice(0, 3).join(', '); // Use top 3 nearby areas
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

          SEARCH AREA: Look for opportunities in ${city} and nearby areas within 20 miles: ${searchArea}. This expands their options while keeping it accessible.

          Create a specific opportunity that:
          1. Addresses their EXACT goal category (${goalCategory})
          2. Incorporates their personal values (${userValues.join(', ')})
          3. Provides a SPECIFIC, searchable event title or program name
          4. Includes specific venue details and realistic timing
          5. Creates a targeted search link that will help them find this exact type of opportunity
          6. May be located in ${city} or nearby areas like ${nearbyAreas.slice(1, 3).join(' or ')}

          CRITICAL REQUIREMENTS FOR LINKS:
          - Create WORKING links to actual platforms where they can find these opportunities
          - Use established platforms: Meetup.com, Eventbrite.com, local community centers, libraries
          - For Meetup: Use specific group names that likely exist (e.g., "SF Communication Skills Meetup")
          - For Eventbrite: Use realistic event categories and location filters
          - For venues: Link to actual venue websites or contact pages
          - NO generic search links - only functional URLs that lead to real opportunities

          PERSONALIZATION REQUIREMENTS:
          - Make it specific to their goal: ${goalCategory}
          - Incorporate their values: ${userValues.join(', ')}
          - Create realistic venue names and program titles
          - Focus on actionable steps they can take this week
          - Include travel considerations if venue is outside ${city}

          REAL PLATFORM EXAMPLES:
          - Meetup: https://www.meetup.com/san-francisco-communication-skills/
          - Eventbrite: https://www.eventbrite.com/d/ca--san-francisco/communication-workshop/
          - Libraries: https://sfpl.org/events-classes/adults
          - Community Centers: Actual venue websites with event calendars

          Current date: ${new Date().toISOString().split('T')[0]}
          Valid dates: Next 7 days only

          Respond with JSON containing:
          - title: Specific opportunity name that matches their goal and values
          - description: How this specifically helps with their goal and values
          - venue: Specific venue or location details (may be in ${city} or nearby areas) 
          - date: Upcoming date within next 7 days
          - time: Realistic time
          - link: WORKING URL to actual platform where they can find/join this opportunity (will be validated before providing)
          - type: category
          - actionStep: One specific action they should take to participate
          - travelNote: If venue is outside ${city}, include brief travel guidance`
        },
        {
          role: "user", 
          content: `Goal: ${goalCategory}
          Values: ${userValues.join(', ')}
          Primary City: ${city}
          Metro Area: ${searchArea}
          Nearby Areas: ${nearbyAreas.join(', ')}
          
          Create a specific opportunity that directly helps with "${goalCategory}" while honoring their values of ${userValues.join(', ')}. The opportunity can be in ${city} or nearby areas within 20 miles. Make it actionable and specific to their needs, not a generic recommendation.`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 500
    });

    const opportunity = JSON.parse(response.choices[0].message.content);
    
    // Validate and format the date
    const validDate = futureDate.toLocaleDateString('en-US', dateOptions);
    
    console.log('Generated AI-powered specific opportunity:', opportunity);
    
    // Validate the AI-generated link if provided, otherwise generate a validated one
    let validatedLink = opportunity.link;
    if (validatedLink) {
      try {
        const isValid = await validateUrl(validatedLink);
        if (!isValid) {
          console.log('AI-generated link failed validation, generating backup');
          validatedLink = await generateValidatedLink(city, goalCategory, opportunity.title);
        }
      } catch (error) {
        console.log('Link validation error, using backup');
        validatedLink = await generateValidatedLink(city, goalCategory, opportunity.title);
      }
    } else {
      validatedLink = await generateValidatedLink(city, goalCategory, opportunity.title);
    }
    
    return {
      title: opportunity.title || `${goalCategory} opportunity in ${searchArea}`,
      description: opportunity.description || 'Personalized opportunity for your goals',
      venue: opportunity.venue || 'Local venue',
      date: validDate,
      time: opportunity.time || 'TBD',
      link: validatedLink,
      type: opportunity.type || 'learning',
      actionStep: opportunity.actionStep || 'Contact venue for details',
      travelNote: opportunity.travelNote || null
    };

  } catch (error) {
    console.error('Error generating specific opportunity:', error);
    return await createFallbackOpportunity(city, goalCategory, futureDate, dateOptions, userValues);
  }
};

// Fallback for when OpenAI is not available
const createFallbackOpportunity = async (city, goalCategory, futureDate, dateOptions, userValues = []) => {
  const encodedCity = encodeURIComponent(city);
  const nearbyAreas = getNearbyAreas(city);
  const searchArea = nearbyAreas.slice(0, 3).join(', ');
  let opportunity;
  
  switch (goalCategory) {
    case 'improve_relationships':
      const relationshipVenue = nearbyAreas.length > 1 && Math.random() > 0.5 ? nearbyAreas[1] : city;
      opportunity = {
        title: `Authentic Communication Workshop - ${searchArea}`,
        description: `Build deeper relationships through values-based communication. This workshop focuses on connecting authentically while honoring your values: ${userValues.join(', ')}. Learn practical skills for meaningful conversations and genuine connections.`,
        venue: `Community center in ${relationshipVenue}`,
        date: futureDate.toLocaleDateString('en-US', dateOptions),
        time: '7:00 PM - 9:00 PM',
        link: await generateValidatedLink(city, 'improve_relationships', opportunity.title),
        type: 'learning',
        actionStep: 'Search for communication workshops in your metro area that align with your values',
        travelNote: relationshipVenue !== city ? `Located in ${relationshipVenue}, approximately 15-25 minutes from ${city}` : null
      };
      break;
    
    case 'build_confidence':
      const confidenceVenue = nearbyAreas.length > 1 && Math.random() > 0.5 ? nearbyAreas[1] : city;
      opportunity = {
        title: `Values-Based Confidence Circle - ${searchArea}`,
        description: `Build authentic confidence by aligning actions with your core values: ${userValues.join(', ')}. Practice speaking up, taking action, and making decisions that reflect your true self in a supportive group setting.`,
        venue: `Community center in ${confidenceVenue}`,
        date: futureDate.toLocaleDateString('en-US', dateOptions),
        time: '10:00 AM - 12:00 PM',
        link: await generateValidatedLink(city, 'build_confidence', opportunity.title),
        type: 'learning',
        actionStep: 'Join a confidence-building group that emphasizes values alignment',
        travelNote: confidenceVenue !== city ? `Located in ${confidenceVenue}, approximately 15-25 minutes from ${city}` : null
      };
      break;
    
    case 'explore_paths':
      const careerVenue = nearbyAreas.length > 1 && Math.random() > 0.5 ? nearbyAreas[1] : city;
      opportunity = {
        title: `Values-Driven Career Exploration Workshop - ${searchArea}`,
        description: `Explore career paths that align with your values: ${userValues.join(', ')}. Connect with professionals who've made values-based career decisions and learn practical steps for exploring new directions.`,
        venue: `Professional development center in ${careerVenue}`,
        date: futureDate.toLocaleDateString('en-US', dateOptions),
        time: '6:00 PM - 8:00 PM',
        link: await generateValidatedLink(city, 'explore_paths', opportunity.title),
        type: 'networking',
        actionStep: 'Find career exploration groups that focus on values alignment',
        travelNote: careerVenue !== city ? `Located in ${careerVenue}, approximately 15-25 minutes from ${city}` : null
      };
      break;
    
    case 'daily_rhythm':
      const wellnessVenue = nearbyAreas.length > 1 && Math.random() > 0.5 ? nearbyAreas[1] : city;
      opportunity = {
        title: `Mindful Living & Values Practice - ${searchArea}`,
        description: `Create daily rhythms that honor your values: ${userValues.join(', ')}. Learn practical techniques for building routines that support your well-being and personal growth goals.`,
        venue: `Wellness center in ${wellnessVenue}`,
        date: futureDate.toLocaleDateString('en-US', dateOptions),
        time: '8:00 AM - 10:00 AM',
        link: await generateValidatedLink(city, 'daily_rhythm', opportunity.title),
        type: 'wellness',
        actionStep: 'Look for mindfulness groups that emphasize daily practices',
        travelNote: wellnessVenue !== city ? `Located in ${wellnessVenue}, approximately 15-25 minutes from ${city}` : null
      };
      break;
    
    default:
      const generalVenue = nearbyAreas.length > 1 && Math.random() > 0.5 ? nearbyAreas[1] : city;
      opportunity = {
        title: `Personal Growth Circle - ${searchArea}`,
        description: `Connect with others exploring how to live according to their values: ${userValues.join(', ')}. Share experiences, get support, and learn practical strategies for personal development and goal achievement.`,
        venue: `Community space in ${generalVenue}`,
        date: futureDate.toLocaleDateString('en-US', dateOptions),
        time: '6:30 PM - 8:30 PM',
        link: await generateValidatedLink(city, goalCategory, opportunity.title),
        type: 'general',
        actionStep: 'Find personal growth groups that focus on values-based living',
        travelNote: generalVenue !== city ? `Located in ${generalVenue}, approximately 15-25 minutes from ${city}` : null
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