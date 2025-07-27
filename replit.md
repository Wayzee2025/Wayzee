# Wayzee Platform - Replit Guide

## Overview

Wayzee.net is a location-based guidance platform designed to help young adults find clarity, purpose, and direction in life. The core focus is goal identification through guided questioning, followed by personalized daily actions and location-specific opportunities. Features the original green pin logo branding and maintains the essential flow: email signup → location input → goal identification questions → daily guidance with regional resources.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

- **July 27, 2025**: Enhanced Goal Discovery System - Implemented comprehensive 4-phase interactive questionnaire
- **July 27, 2025**: Added research-backed goal generation based on user values, challenges, and vision
- **July 27, 2025**: Created advanced question types: emoji sliders, multi-select, checkboxes, and confidence sliders
- **July 27, 2025**: Integrated phase transitions and progress tracking for goal discovery experience
- **July 27, 2025**: Built personalized goal recommendations with reasoning and timeline estimates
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
4. **Enhanced Goal Discovery**: Interactive 4-phase questionnaire system:
   - Let's Connect (understanding motivation and energy)
   - Your Vision (future self and values exploration)
   - Where You Are (current challenges assessment)
   - Your Commitment (confidence and first steps)
5. **AI-Powered Goal Generation**: Personalized recommendations based on discovery responses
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