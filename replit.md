# Wayzee Platform - Replit Guide

## Overview

Wayzee.net is a location-based guidance platform designed to help young adults find clarity, purpose, and direction in life. The core focus is goal identification through guided questioning, followed by personalized daily actions and location-specific opportunities. Features the original green pin logo branding and maintains the essential flow: email signup → location input → goal identification questions → daily guidance with regional resources.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

- **August 6, 2025**: CRITICAL UX FLOW ENHANCEMENT - Implemented Goal-First Onboarding System
- **August 6, 2025**: Added mandatory goal creation step after registration with intermediate "Goal Welcome" screen
- **August 6, 2025**: Updated dashboard access to require active goal - users redirected to goal creation if no goal exists
- **August 6, 2025**: Enhanced goal commitment and activation flows to properly set active goal data for dashboard access
- **August 6, 2025**: Added benefit-focused goal welcome page explaining value of goal creation with clear call-to-action
- **August 6, 2025**: Streamlined user journey: Registration → Location → Values/Blockers → Goal Welcome → Goal Creation → Dashboard
- **August 4, 2025**: EXPANDED RADIUS ENHANCEMENT - Added 20-mile radius search for local opportunities
- **August 4, 2025**: Enhanced local recommendations with nearby cities within 20-mile radius (Oakland, Berkeley, San Jose, etc.)
- **August 4, 2025**: Implemented metro area mapping for major cities to expand opportunity coverage
- **August 4, 2025**: Added travel guidance when venues are located outside primary city
- **August 4, 2025**: PERSONALIZATION BREAKTHROUGH - AI-powered specific opportunity generation
- **August 4, 2025**: Replaced generic event searches with highly personalized, values-based recommendations
- **August 4, 2025**: Created specific workshop titles that incorporate user's exact goals and values
- **August 4, 2025**: Added concrete venue details and actionable participation steps
- **July 31, 2025**: MAJOR HOMEPAGE ENHANCEMENT - Full-Screen Hero Section Implementation
- **July 31, 2025**: Created Slack-style immersive hero experience with dynamic message animation
- **July 31, 2025**: Added rotating question endings: "...what do you see?" / "...how does it feel?" / "...what's your next step?"
- **July 31, 2025**: Implemented smooth fade animations every 3 seconds with soft white/lavender styling
- **July 31, 2025**: Added scroll indicator and auto-hide functionality (12 seconds or on scroll)
- **July 31, 2025**: Enhanced purple gradient background with floating decorative elements
- **July 31, 2025**: Fixed font visibility issues across goal creation module - white text on dark backgrounds, dark text on light
- **July 31, 2025**: Added comprehensive error handling and debugging to goal completion navigation flow
- **July 31, 2025**: Verified final step properly activates goals and navigates to dashboard
- **July 31, 2025**: ANIMATION ENHANCEMENT - Added AOS (Animate On Scroll) library integration
- **July 31, 2025**: Implemented fade-up animations for value selection cards with staggered delays (100ms increments)
- **July 31, 2025**: Added scroll-based animations to dashboard cards with progressive delay timing
- **July 31, 2025**: Configured AOS refresh on dynamic content updates to ensure animations work properly
- **July 27, 2025**: MAJOR PERSONALIZATION BREAKTHROUGH - Complete Connected Goal Flow Implementation
- **July 27, 2025**: Enhanced Discovery Questions - Added strategic data capture for personalized action planning:
  - Success feeling anchor questions for motivation connection
  - Obstacle strategy identification from past wins
  - Motivation killer prevention planning 
  - Ideal support style preferences for personalized nudging
- **July 27, 2025**: Implemented Goal Bridge Component - Seamlessly connects discovery insights to action planning
- **July 27, 2025**: Added Personalized Milestone Planning - Generates suggestions based on user values, obstacles, and motivation style
- **July 27, 2025**: Built Personalized Action Planning - Creates weekly actions using past strategies and obstacle prevention
- **July 27, 2025**: Created Personalized Support System - Tailors reminders and encouragement to user preferences
- **July 27, 2025**: Enhanced Goal Activation - Comprehensive data persistence with discovery insights for ongoing personalization
- **July 27, 2025**: Added complete CSS styling for all personalized components with purple theme consistency
- **July 27, 2025**: BRANDING UPDATE - Implemented new PNG logo with purple theme transformation
- **July 27, 2025**: Updated all app components with dramatically larger logo sizing (3-4x increase) for optimal readability
- **July 27, 2025**: Transformed complete color scheme from green to purple (#8B5CF6, #7C3AED) with three-dimensional glow effects
- **July 27, 2025**: Added comprehensive responsive breakpoints and enhanced spacing for logo integration
- **July 27, 2025**: Removed duplicate tagline text from welcome page since logo includes the slogan
- **July 27, 2025**: MAJOR ENHANCEMENT - Complete Goal Flow Integration System
- **July 27, 2025**: Fixed "start over" issue - Discovery now flows seamlessly to goal creation and action planning
- **July 27, 2025**: Added comprehensive 3-step action planning: Milestones → Weekly Actions → Schedule
- **July 27, 2025**: Implemented goal summary with discovery insights and confidence tracking
- **July 27, 2025**: Created milestone planning with intelligent suggestions based on user values
- **July 27, 2025**: Built weekly action planning with personalized recommendations
- **July 27, 2025**: Added reminder scheduling system for ongoing goal support
- **July 27, 2025**: Integrated goal activation with complete data persistence and dashboard connection
- **July 27, 2025**: Enhanced Goal Discovery System - Implemented comprehensive 4-phase interactive questionnaire
- **July 27, 2025**: Added research-backed goal generation based on user values, challenges, and vision
- **July 27, 2025**: Created advanced question types: emoji sliders, multi-select, checkboxes, and confidence sliders
- **July 15, 2025**: Enhanced journaling with daily reflection prompts feature inspired by user's simple reflection app
- **July 15, 2025**: Added rotating daily questions for self-reflection and growth
- **July 15, 2025**: Implemented progress tracking for reflection entries (+8 points each)
- **July 15, 2025**: Created modern, focused reflection interface with card-based design
- **July 15, 2025**: Fixed subscription redirect issues with working payment interface
- **July 11, 2025**: MAJOR RESTORATION - Reverted to original Wayzee app intent and design
- **July 11, 2025**: Restored green pin logo branding (#6B9B7F) matching original Wayzee.net identity
- **July 11, 2025**: Rebuilt core flow: Welcome → Email Signup → Location Input → Goal Questions → Dashboard
- **July 11, 2025**: Implemented original goal identification through 3 focused questions (values, blockers, primary goal)
- **July 11, 2025**: Restored location-based daily actions and regional opportunity suggestions
- **July 11, 2025**: Maintained subscription system with 7-day free trial ($19.95/month or $199/year)

## System Architecture

### Frontend Architecture
- **Framework**: Vanilla JavaScript (no build system for simplicity)
- **Styling**: Custom CSS with original Wayzee green pin theme (#6B9B7F)
- **State Management**: Class-based JavaScript application state
- **Routing**: Single-page application with method-based navigation
- **File Structure**: Original Wayzee flow focused on goal identification and location guidance

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **API Design**: RESTful API with JSON responses
- **Authentication**: Simple token-based authentication with in-memory session storage
- **File Uploads**: Multer middleware for voice journal audio files
- **Error Handling**: Try-catch blocks with appropriate HTTP status codes

### Data Storage
- **Primary Storage**: File-based JSON database for development (located in `server/data/`)
- **File Structure**: Separate JSON files for users, goals, subgoals, and journal entries
- **Models**: Defined classes for User, Goal, and JournalEntry with validation
- **File Uploads**: Local filesystem storage in `server/uploads/`

## Key Components

### Onboarding Flow (Original Wayzee Intent)
1. **Welcome Screen**: Original green pin logo and Wayzee.net branding
2. **Email Signup**: Registration with 7-day free trial information
3. **Location Input**: City collection for location-based opportunities and resources
4. **Goal Questions**: Three-step process for goal identification:
   - **Values Selection**: Choose 2-3 core values (Faith, Personal Growth, Purpose, etc.)
   - **Blockers Selection**: Identify 2 main challenges (social media overwhelm, fear of failure, etc.)
   - **Primary Goal**: Select initial focus area (daily rhythm, explore paths, build confidence, etc.)

### Dashboard Features (Core Wayzee Purpose)
1. **Today's Action**: Location-specific daily guidance with:
   - One specific action step (15-30 minutes)
   - Motivational statement aligned with user values
   - Optional local opportunity in their city
2. **Enhanced Journaling**: Multi-tab system with:
   - Daily Reflection (primary focus with rotating thoughtful questions)
   - Voice recording for progress tracking
   - Text journaling for free-form thoughts
   - My Entries for reviewing past reflections
3. **Mood Check-in**: Simple emoji-based daily mood logging
4. **Complete Goal Discovery & Action Planning System**:
   - **Enhanced 4-Phase Discovery**: Let's Connect → Your Vision → Where You Are → Your Commitment
   - **Strategic Data Capture**: Motivation anchors, obstacle strategies, motivation killers, support preferences
   - **Goal Bridge Component**: Connects discovery insights to personalized action planning
   - **Personalized Milestone Planning**: Suggestions based on values, obstacles, and motivation style
   - **Personalized Action Planning**: Weekly actions using past strategies and obstacle prevention
   - **Personalized Support System**: Tailored reminders and encouragement based on user preferences
   - **Goal Activation**: Complete data persistence with discovery insights for ongoing personalization
5. **AI-Powered Goal Generation**: Personalized recommendations based on comprehensive discovery responses
6. **Regional Guidance**: Location-based resources, events, and opportunities

### Subscription System
- **Trial Period**: 7-day trial for new users
- **Plans**: Monthly ($19.95) and Yearly ($199.00) options
- **Payment Processing**: Stripe integration with secure payment forms
- **Status Tracking**: Trial countdown and subscription state management

## Data Flow

### User Registration & Onboarding
1. Email submission creates user record with trial period
2. Onboarding steps collect values, blockers, and location
3. Completion updates user profile and enables full features

### AI-Powered Features
1. **Goal Generation**: User data (values, blockers, mood, journal entries) → OpenAI API → Personalized goals with timeline estimates
2. **Voice Processing**: Audio upload → OpenAI Whisper → Text transcription → Mood analysis + Action extraction
3. **Action Suggestions**: Completed actions → AI analysis → Follow-up suggestions for momentum building
4. **Daily Nudges**: Recent activity + user profile → Contextual motivation messages

### Subscription Flow
1. Trial status check determines feature access
2. Payment intent creation via Stripe API
3. Successful payment updates user subscription status
4. Ongoing access based on subscription state

## External Dependencies

### AI Services
- **OpenAI API**: GPT-4o for goal generation and mood analysis
- **Whisper API**: Audio transcription for voice journals
- **Anthropic SDK**: Additional AI capabilities (configured but not actively used)

### Payment Processing
- **Stripe**: Complete payment infrastructure including:
  - Customer management
  - Subscription billing
  - Payment intents
  - Webhook handling for status updates

### Frontend Libraries
- **Tailwind CSS**: Utility-first styling framework
- **Font Awesome**: Icon library for UI elements
- **Google Fonts**: Inter font family for typography

### Backend Utilities
- **CORS**: Cross-origin request handling
- **Multer**: Multipart form data and file upload processing

## Deployment Strategy

### Development Setup
- File-based database for rapid prototyping
- Local file storage for uploaded audio
- Environment variables for API keys (OpenAI, Stripe)
- No build process required - direct browser execution

### Production Considerations
- **Database Migration**: Ready for PostgreSQL/Drizzle ORM integration
- **File Storage**: Can be migrated to cloud storage (AWS S3, etc.)
- **Environment Security**: API keys and secrets management
- **Session Management**: Should migrate to Redis or database-backed sessions

### Key Environment Variables
- `OPENAI_API_KEY`: OpenAI API authentication
- `STRIPE_SECRET_KEY`: Stripe server-side API key
- `VITE_STRIPE_PUBLIC_KEY`: Stripe client-side public key
- `PORT`: Server port configuration (defaults to 8000)

### File Structure Notes
- Server runs on port 8000 by default
- Static files served from `public/` directory
- API endpoints prefixed with `/api/`
- Upload directory auto-created on server start
- Database files auto-initialized on first run