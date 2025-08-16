# Wayzee Platform

## Overview
Wayzee.net is a location-based guidance platform designed to help young adults find clarity, purpose, and direction. It focuses on goal identification through guided questioning, followed by personalized daily actions and location-specific opportunities. The platform aims to provide personalized recommendations for local opportunities within a 20-mile radius, including nearby cities, and integrates AI-powered goal generation and personalized action planning. Key features include a unified mood tracking system, enhanced journaling, and a comprehensive goal flow integration system that guides users from discovery to personalized action plans and milestones. The platform incorporates a subscription model with a 7-day free trial.

## User Preferences
Preferred communication style: Simple, everyday language.
Goal Discovery: Enhanced system using music playlists and YouTube videos for deep personalization, with automatic video content analysis, music-video correlation insights, playlist image upload capability, and 2-3 research-based questions for comprehensive personality profiling.

## System Architecture

### Frontend Architecture
- **Framework**: Vanilla JavaScript (no build system).
- **Styling**: Custom CSS with a primary purple theme (#8B5CF6, #7C3AED) with three-dimensional glow effects, responsive design, and animations (AOS - Animate On Scroll).
- **State Management**: Class-based JavaScript for application state.
- **Routing**: Single-page application with method-based navigation.
- **UI/UX Decisions**:
    - Original green pin logo branding transformed to purple with dramatically larger sizing.
    - Full-screen hero section on homepage with dynamic message animation and rotating questions.
    - Immersive Slack-style interface elements.
    - Mood reflection integrated directly into daily action completion workflow with a 5-point emoji scale and animated interactions.
    - Personalized success messaging and next action suggestions.
    - Card-based designs for reflections and value selections with fade-up animations.
    - Consistent font visibility (white text on dark backgrounds, dark text on light).

### Backend Architecture
- **Runtime**: Node.js with Express.js framework.
- **API Design**: RESTful API with JSON responses.
- **Authentication**: Simple token-based authentication with in-memory session storage.
- **File Uploads**: Multer middleware for audio files.
- **Error Handling**: Try-catch blocks.

### Data Storage
- **Primary Storage**: File-based JSON database for development (`server/data/`) with separate JSON files for users, goals, subgoals, and journal entries.
- **Models**: Defined classes for User, Goal, and JournalEntry with validation.
- **File Uploads**: Local filesystem storage in `server/uploads/`.

### Key Features & Implementations
- **Onboarding Flow**: Welcome screen, email signup (with trial info), location input, and a three-step goal identification process (values, blockers, primary goal).
- **Dashboard Features**:
    - **Today's Action**: Location-specific daily guidance (action step, motivational statement, optional local opportunity).
    - **Enhanced Journaling**: Multi-tab system with daily reflection prompts, voice recording, text journaling, and entry review.
    - **Unified Mood Tracking**: Integrated into Daily Action completion flow, capturing task difficulty and unexpected events.
    - **Simplified Personal Discovery System**:
        - Three-step discovery flow: Music/Playlist sharing, YouTube video sharing, and personal reflection questions.
        - AI-powered goal generation from personal interests and personality insights.
        - Smart fallback goal generation based on user response patterns.
        - Streamlined onboarding focused on authentic self-expression through media preferences.
    - **AI-Powered Goal Generation**: Personalized recommendations based on discovery responses and user data.
    - **Regional Guidance**: Location-based resources, events, and opportunities within an expanded 20-mile radius.
- **Subscription System**: 7-day trial, monthly ($19.95) and yearly ($199.00) plans, with Stripe integration for payment processing.

## External Dependencies

### AI Services
- **OpenAI API**: Used for GPT-4o (goal generation, mood analysis) and Whisper API (audio transcription for voice journals).

### Payment Processing
- **Stripe**: Complete payment infrastructure for customer management, subscription billing, payment intents, and webhook handling.

### Frontend Libraries
- **Font Awesome**: Icon library.
- **Google Fonts**: Inter font family.
- **AOS (Animate On Scroll)**: For UI animations.

### Backend Utilities
- **CORS**: Cross-origin request handling.
- **Multer**: For multipart form data and file upload processing.