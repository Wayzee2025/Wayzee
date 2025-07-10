# Wayzee Platform - Replit Guide

## Overview

Wayzee is a React-based web application designed to help parents and young adults find clarity, purpose, and motivation. The platform features AI-powered goal generation, voice journaling, mood tracking, and daily nudges. It includes a subscription model with trial periods and Stripe payment integration.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

- **July 10, 2025**: Complete branding integration with consistent green color scheme (#6B9B7F)
- **July 10, 2025**: Enhanced voice journal with dedicated action recording tab for progress tracking
- **July 10, 2025**: Added voice-to-action backend endpoint with AI-powered next action suggestions
- **July 10, 2025**: Improved goal progress tracking with visual timeline estimates and green progress bars
- **July 10, 2025**: Implemented cross-component action suggestion system for momentum building
- **July 10, 2025**: Added "Today's Action" tracker with automatic follow-up suggestions
- **July 10, 2025**: Fixed Daily Nudges to only appear after user analysis and goal setting
- **July 10, 2025**: Implemented voice transcript visibility functionality
- **July 10, 2025**: Fixed OpenAI API integration for goal generation and voice transcription

## System Architecture

### Frontend Architecture
- **Framework**: Vanilla React using CDN (no build system)
- **Styling**: Tailwind CSS via CDN with custom CSS for animations
- **State Management**: React hooks (useState, useEffect)
- **Routing**: Custom simple router implementation in `src/index.js`
- **File Structure**: Component-based architecture organized by feature areas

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

### Onboarding Flow
1. **Email Signup**: Simple email-based registration
2. **Location Input**: City collection for localized resources
3. **Value Selection**: 2-3 core values from predefined list
4. **Blocker Selection**: 2 main challenges/obstacles identification

### Dashboard Features
1. **Mood Tracker**: Daily emoji-based mood logging
2. **Voice Journal**: Three-tab interface (Voice, Text, Action) with AI transcription and mood analysis
3. **Goal Engine**: AI-generated personalized goals with visual progress tracking and timeline estimates
4. **Today's Action**: Daily action logging with AI-powered follow-up suggestions
5. **Daily Nudges**: Contextual motivation based on recent activity and user progress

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