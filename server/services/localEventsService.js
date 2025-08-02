const OpenAI = require('openai');
const { spawn } = require('child_process');
const path = require('path');

class LocalEventsService {
  constructor() {
    this.openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
  }

  // City-specific platform URLs and resources
  getCityResources(city) {
    const normalizedCity = city.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    
    const resources = {
      'boston': {
        meetup: 'https://www.meetup.com/find/us--ma--boston/',
        eventbrite: 'https://www.eventbrite.com/d/ma--boston/events/',
        cityEvents: 'https://www.boston.gov/events',
        localCalendar: 'https://www.thebostoncalendar.com/',
        libraries: [
          { name: 'Boston Public Library', url: 'https://www.bpl.org/events/', events: 'Free lectures, workshops, book clubs' },
          { name: 'Cambridge Public Library', url: 'https://www.cambridgema.gov/cpl/events', events: 'Tech talks, language classes' }
        ],
        universities: [
          { name: 'Harvard Extension School', url: 'https://www.extension.harvard.edu/community-learning', events: 'Free public lectures' },
          { name: 'MIT Events', url: 'https://events.mit.edu/', events: 'Tech talks, seminars' },
          { name: 'Boston University', url: 'https://www.bu.edu/today/events/', events: 'Academic lectures, cultural events' }
        ],
        specific: [
          { name: 'Boston Globe Events', url: 'https://www.bostonglobe.com/events/', type: 'Community events, networking' },
          { name: 'ICA Boston', url: 'https://www.icaboston.org/events', type: 'Free museum events, lectures' }
        ]
      },
      'chicago': {
        meetup: 'https://www.meetup.com/find/us--il--chicago/',
        eventbrite: 'https://www.eventbrite.com/d/il--chicago/events/',
        cityEvents: 'https://www.chicago.gov/city/en/depts/dca/supp_info/chicago_culturalcalendar.html',
        libraries: [
          { name: 'Chicago Public Library', url: 'https://www.chipublib.org/events/', events: 'Author talks, skill workshops' },
          { name: 'Newberry Library', url: 'https://www.newberry.org/calendar', events: 'Research seminars, lectures' }
        ],
        universities: [
          { name: 'University of Chicago', url: 'https://events.uchicago.edu/', events: 'Academic lectures, symposiums' },
          { name: 'Northwestern University', url: 'https://www.northwestern.edu/events/', events: 'Public lectures, cultural events' }
        ],
        specific: [
          { name: 'Chicago Social Events Meetup', url: 'https://www.meetup.com/chicago-social-events/', type: 'Networking, recreational sports' },
          { name: 'Second City', url: 'https://www.secondcity.com/shows/chicago/', type: 'Comedy shows, improv classes' }
        ]
      },
      'austin': {
        meetup: 'https://www.meetup.com/find/us--tx--austin/',
        eventbrite: 'https://www.eventbrite.com/d/tx--austin/events/',
        cityEvents: 'https://www.austintexas.gov/department/special-events',
        libraries: [
          { name: 'Austin Public Library', url: 'https://library.austintexas.gov/events', events: 'Tech meetups, creative workshops' }
        ],
        universities: [
          { name: 'UT Austin Events', url: 'https://calendar.utexas.edu/', events: 'SXSW edu talks, tech lectures' }
        ],
        specific: [
          { name: 'Austin Tech Meetups', url: 'https://www.meetup.com/topics/technology/us/tx/austin/', type: 'Startup events, tech talks' },
          { name: 'Keep Austin Weird', url: 'https://www.keepaustinweird.com/events', type: 'Creative events, local culture' }
        ]
      },
      'phoenix': {
        meetup: 'https://www.meetup.com/find/us--az--phoenix/',
        eventbrite: 'https://www.eventbrite.com/d/az--phoenix/events/',
        libraries: [
          { name: 'Phoenix Public Library', url: 'https://www.phoenixpubliclibrary.org/events', events: 'Digital literacy, career workshops' }
        ],
        universities: [
          { name: 'ASU Events', url: 'https://events.asu.edu/', events: 'Innovation talks, entrepreneurship' }
        ],
        specific: [
          { name: 'Phoenix Startup Week', url: 'https://phxstartupweek.com/', type: 'Entrepreneurship, networking' }
        ]
      },
      'denver': {
        meetup: 'https://www.meetup.com/find/us--co--denver/',
        eventbrite: 'https://www.eventbrite.com/d/co--denver/events/',
        libraries: [
          { name: 'Denver Public Library', url: 'https://www.denverlibrary.org/events', events: 'Career development, creative workshops' }
        ],
        universities: [
          { name: 'University of Colorado Denver', url: 'https://events.ucdenver.edu/', events: 'Public health talks, sustainability' }
        ],
        specific: [
          { name: 'Denver Startup Week', url: 'https://www.denverstartupweek.org/', type: 'Innovation, entrepreneurship' }
        ]
      }
    };

    // Return city-specific resources or fallback to general resources
    return resources[normalizedCity] || this.getGeneralResources(city);
  }

  getGeneralResources(city) {
    return {
      meetup: `https://www.meetup.com/find/?keywords=${encodeURIComponent(city)}`,
      eventbrite: `https://www.eventbrite.com/d/events/?q=${encodeURIComponent(city)}`,
      libraries: [
        { name: 'Local Library System', url: `https://www.google.com/search?q=${encodeURIComponent(city + ' public library events')}`, events: 'Community programs, workshops' }
      ],
      universities: [
        { name: 'Local Universities', url: `https://www.google.com/search?q=${encodeURIComponent(city + ' university public lectures')}`, events: 'Academic lectures, seminars' }
      ],
      specific: [
        { name: 'Community Centers', url: `https://www.google.com/search?q=${encodeURIComponent(city + ' community center events')}`, type: 'Local activities, classes' }
      ]
    };
  }

  // Generate specific local recommendations based on user goals and location
  async generateLocalRecommendations(userCity, userGoals, userValues) {
    const cityResources = this.getCityResources(userCity);
    
    if (!this.openai) {
      return this.getFallbackRecommendations(cityResources, userCity);
    }

    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: `You are a local events expert. Generate 3 specific, actionable local recommendations for someone in ${userCity}. Each recommendation should include:
            - Specific event/venue name
            - Direct URL link when possible
            - Brief description of what they'll do/learn
            - Why it aligns with their goals
            
            Focus on real, current opportunities like:
            - Free library workshops and lectures
            - University extension programs and public talks
            - Community college continuing education
            - Meetup groups and networking events
            - Museum programs and cultural events
            - Community center classes
            - Professional development workshops
            
            Return as JSON with format:
            {
              "recommendations": [
                {
                  "title": "Event Name",
                  "description": "What they'll do/learn",
                  "url": "Direct link",
                  "venue": "Location name",
                  "alignment": "Why this helps their goals"
                }
              ]
            }`
          },
          {
            role: "user",
            content: `City: ${userCity}
            Goals: ${userGoals}
            Values: ${userValues}
            
            Generate 3 specific local opportunities with real links they can click today.`
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 800
      });

      const aiRecommendations = JSON.parse(response.choices[0].message.content);
      
      // Combine AI recommendations with structured city resources
      return {
        aiRecommendations: aiRecommendations.recommendations || [],
        cityResources: cityResources,
        quickLinks: this.getQuickActionLinks(cityResources, userGoals)
      };

    } catch (error) {
      console.error('Error generating AI recommendations:', error);
      return this.getFallbackRecommendations(cityResources, userCity);
    }
  }

  getFallbackRecommendations(cityResources, userCity) {
    return {
      aiRecommendations: [
        {
          title: `${userCity} Library Workshop Series`,
          description: "Free skill-building workshops, career development sessions, and community lectures",
          url: cityResources.libraries[0]?.url || `https://www.google.com/search?q=${encodeURIComponent(userCity + ' library events')}`,
          venue: cityResources.libraries[0]?.name || 'Local Library',
          alignment: "Perfect for personal growth and learning new skills in a supportive environment"
        },
        {
          title: `${userCity} Meetup Community Groups`,
          description: "Connect with like-minded people through professional networking, hobby groups, and learning circles",
          url: cityResources.meetup,
          venue: 'Various Local Venues',
          alignment: "Build relationships and explore new interests while working toward your goals"
        },
        {
          title: `${userCity} University Extension Programs`,
          description: "Audit classes, attend public lectures, and participate in community education programs",
          url: cityResources.universities[0]?.url || `https://www.google.com/search?q=${encodeURIComponent(userCity + ' university extension')}`,
          venue: cityResources.universities[0]?.name || 'Local University',
          alignment: "Expand knowledge and credentials while exploring potential career paths"
        }
      ],
      cityResources: cityResources,
      quickLinks: this.getQuickActionLinks(cityResources, 'personal development')
    };
  }

  getQuickActionLinks(cityResources, userGoals) {
    return [
      {
        category: 'Find Events Now',
        links: [
          { name: 'Meetup Groups', url: cityResources.meetup },
          { name: 'Eventbrite Events', url: cityResources.eventbrite },
          { name: 'City Events', url: cityResources.cityEvents || cityResources.meetup }
        ]
      },
      {
        category: 'Learning Opportunities',
        links: cityResources.libraries.slice(0, 2).map(lib => ({
          name: lib.name,
          url: lib.url
        }))
      },
      {
        category: 'Academic Events',
        links: cityResources.universities.slice(0, 2).map(uni => ({
          name: uni.name,
          url: uni.url
        }))
      }
    ];
  }

  // Format recommendations for display in the app
  formatRecommendationsForDisplay(recommendations) {
    const { aiRecommendations, cityResources, quickLinks } = recommendations;
    
    let html = '<div class="local-opportunities">';
    
    // AI-generated specific recommendations
    if (aiRecommendations && aiRecommendations.length > 0) {
      html += '<div class="ai-recommendations">';
      aiRecommendations.forEach(rec => {
        html += `
          <div class="opportunity-card">
            <h4>${rec.title}</h4>
            <p class="opportunity-description">${rec.description}</p>
            <p class="opportunity-venue">📍 ${rec.venue}</p>
            <p class="opportunity-alignment">${rec.alignment}</p>
            <a href="${rec.url}" target="_blank" class="opportunity-link btn btn-small">
              Take Action Now →
            </a>
          </div>
        `;
      });
      html += '</div>';
    }
    
    // Quick action links
    if (quickLinks && quickLinks.length > 0) {
      html += '<div class="quick-links-section">';
      html += '<h4>Quick Links to Find More:</h4>';
      quickLinks.forEach(category => {
        if (category.links && category.links.length > 0) {
          html += `<div class="quick-links-category">`;
          html += `<h5>${category.category}</h5>`;
          html += '<div class="quick-links-grid">';
          category.links.forEach(link => {
            html += `<a href="${link.url}" target="_blank" class="quick-link">${link.name}</a>`;
          });
          html += '</div></div>';
        }
      });
      html += '</div>';
    }
    
    html += '</div>';
    return html;
  }
}

module.exports = new LocalEventsService();