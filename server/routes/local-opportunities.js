const express = require('express');
const https = require('https');
const http = require('http');
const { spawn } = require('child_process');
const router = express.Router();

// Function to validate if a URL contains content matching the event details
const validateEventContent = (url, eventTitle, eventVenue, city) => {
  return new Promise((resolve) => {
    // Use Python script with trafilatura to extract and validate page content
    const pythonCode = `
import sys
import trafilatura
import requests
from urllib.parse import quote
import re

def validate_event_content(url, title, venue, city):
    try:
        # Fetch the page content
        downloaded = trafilatura.fetch_url(url, timeout=5)
        if not downloaded:
            return False
            
        # Extract clean text content
        text = trafilatura.extract(downloaded)
        if not text:
            return False
            
        # Convert to lowercase for case-insensitive matching
        text_lower = text.lower()
        title_lower = title.lower()
        venue_lower = venue.lower()
        city_lower = city.lower()
        
        # Extract key terms from title and venue
        title_words = [word for word in re.findall(r'\\b\\w+\\b', title_lower) if len(word) > 3]
        venue_words = [word for word in re.findall(r'\\b\\w+\\b', venue_lower) if len(word) > 3]
        
        # Check if at least 2 key words from title appear in content
        title_matches = sum(1 for word in title_words if word in text_lower)
        
        # Check if city appears in content
        city_match = city_lower in text_lower
        
        # Check if any venue words appear (for real venues)
        venue_matches = sum(1 for word in venue_words if word in text_lower)
        
        # Content is valid if:
        # - At least 2 title words match AND city matches
        # - OR venue has good matches (for real venue pages)
        is_valid = (title_matches >= 2 and city_match) or venue_matches >= 2
        
        print(f"Content validation: title_matches={title_matches}, city_match={city_match}, venue_matches={venue_matches}, valid={is_valid}", file=sys.stderr)
        return is_valid
        
    except Exception as e:
        print(f"Validation error: {e}", file=sys.stderr)
        return False

# Get arguments
if len(sys.argv) != 5:
    print("false")
    sys.exit(0)
    
url = sys.argv[1]
title = sys.argv[2] 
venue = sys.argv[3]
city = sys.argv[4]

result = validate_event_content(url, title, venue, city)
print("true" if result else "false")
`;
    
    const pythonScript = spawn('python3', ['-c', pythonCode, url, eventTitle, eventVenue, city]);

    let output = '';
    let errorOutput = '';
    
    pythonScript.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    pythonScript.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });
    
    pythonScript.on('close', (code) => {
      if (errorOutput) {
        console.log('Content validation debug:', errorOutput);
      }
      const isValid = output.trim() === 'true';
      resolve(isValid);
    });
    
    pythonScript.on('error', (error) => {
      console.log('Python validation error:', error);
      resolve(false);
    });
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

// Generate specific event links that match the recommended content
const generateSpecificEventLink = async (city, goalCategory, eventTitle, eventVenue) => {
  console.log(`Searching for specific event: "${eventTitle}" at "${eventVenue}" in ${city}`);
  
  // Search for real events that match our criteria using Python web scraping
  return new Promise((resolve) => {
    const pythonCode = `
import sys
import requests
import trafilatura
from urllib.parse import quote
import re
import json

def search_real_events(city, goal_category, event_title, event_venue):
    try:
        # Create search terms from event details
        title_words = [word for word in re.findall(r'\\b\\w+\\b', event_title.lower()) if len(word) > 3]
        venue_words = [word for word in re.findall(r'\\b\\w+\\b', event_venue.lower()) if len(word) > 3]
        
        # Build search queries for different platforms
        search_terms = ' '.join(title_words[:3])  # Use top 3 title words
        
        # Try multiple search strategies
        search_urls = [
            f"https://www.eventbrite.com/d/{city.lower().replace(' ', '-')}/{search_terms.replace(' ', '-')}/",
            f"https://www.meetup.com/find/?keywords={quote(search_terms)}&location={quote(city)}",
        ]
        
        # Also try venue-specific searches if we have a real venue
        if any(word in venue_words for word in ['library', 'center', 'hub', 'space', 'hall']):
            venue_search = ' '.join(venue_words[:2])
            search_urls.append(f"https://www.eventbrite.com/d/{city.lower().replace(' ', '-')}/{venue_search.replace(' ', '-')}/")
        
        # Test each URL and return the first one that works
        for url in search_urls:
            try:
                response = requests.head(url, timeout=3, allow_redirects=True)
                if response.status_code in [200, 301, 302]:
                    return url
            except:
                continue
                
        # Fallback to general category search
        category_map = {
            'improve_relationships': 'communication',
            'build_confidence': 'personal-development', 
            'explore_paths': 'business',
            'daily_rhythm': 'health--wellness',
            'creative_reconnection': 'arts'
        }
        
        category = category_map.get(goal_category, 'personal-development')
        fallback_url = f"https://www.eventbrite.com/d/{city.lower().replace(' ', '-')}/{category}/"
        
        return fallback_url
        
    except Exception as e:
        print(f"Error searching events: {e}", file=sys.stderr)
        return f"https://www.meetup.com/find/?location={quote(city)}"

# Get arguments
if len(sys.argv) != 5:
    print("https://www.meetup.com/find/")
    sys.exit(0)
    
city = sys.argv[1]
goal_category = sys.argv[2]
event_title = sys.argv[3]
event_venue = sys.argv[4]

result = search_real_events(city, goal_category, event_title, event_venue)
print(result)
`;
    
    const pythonScript = spawn('python3', ['-c', pythonCode, city, goalCategory, eventTitle, eventVenue]);

    let output = '';
    let errorOutput = '';
    
    pythonScript.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    pythonScript.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });
    
    pythonScript.on('close', (code) => {
      if (errorOutput) {
        console.log('Event search debug:', errorOutput);
      }
      const specificLink = output.trim();
      console.log(`Generated specific event link: ${specificLink}`);
      resolve(specificLink);
    });
    
    pythonScript.on('error', (error) => {
      console.log('Python event search error:', error);
      const fallback = `https://www.meetup.com/find/?location=${encodeURIComponent(city)}`;
      resolve(fallback);
    });
  });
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
    
    // Generate and validate a specific event link that matches the content
    let validatedLink = opportunity.link;
    if (validatedLink) {
      try {
        // First validate if the AI-generated link contains matching content
        const contentMatches = await validateEventContent(validatedLink, opportunity.title, opportunity.venue, city);
        if (!contentMatches) {
          console.log('AI-generated link content does not match event details, generating specific link');
          validatedLink = await generateSpecificEventLink(city, goalCategory, opportunity.title, opportunity.venue);
        } else {
          console.log('AI-generated link content validated successfully');
        }
      } catch (error) {
        console.log('Link content validation error, generating specific link');
        validatedLink = await generateSpecificEventLink(city, goalCategory, opportunity.title, opportunity.venue);
      }
    } else {
      validatedLink = await generateSpecificEventLink(city, goalCategory, opportunity.title, opportunity.venue);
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
        link: await generateSpecificEventLink(city, 'improve_relationships', `Values-Based Communication Workshop - ${searchArea}`, relationshipVenue),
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
        link: await generateSpecificEventLink(city, 'build_confidence', opportunity.title, confidenceVenue),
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
        link: await generateSpecificEventLink(city, 'explore_paths', opportunity.title, careerVenue),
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
        link: await generateSpecificEventLink(city, 'daily_rhythm', opportunity.title, wellnessVenue),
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
        link: await generateSpecificEventLink(city, goalCategory, opportunity.title, generalVenue),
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