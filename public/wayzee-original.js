/**
 * Original Wayzee Navigator - Goal Identification and Location-Based Guidance
 * Restoring the core intent: Goal identification through questioning with location-specific daily actions
 */

class WayzeeNavigator {
    constructor() {
        this.initialized = false;
        this.currentUser = null;
        this.userGoals = [];
        this.currentStep = 'welcome';
        this.userAnswers = {};
        this.onboardingData = {};
        this.subscriptionStatus = null;
    }

    async init() {
        try {
            console.log('Initializing Original Wayzee Navigator...');
            
            // Check if user is already logged in
            const token = localStorage.getItem('wayzee_token');
            if (token) {
                await this.checkExistingSession(token);
            } else {
                this.showWelcome();
            }
            
            this.initialized = true;
            console.log('Wayzee Navigator fully initialized');
            
        } catch (error) {
            console.error('Initialization failed:', error);
            this.showError('Failed to initialize application: ' + error.message);
        }
    }

    async checkExistingSession(token) {
        try {
            const response = await fetch('/api/auth/me', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.currentUser = data.user;
                
                if (data.user.onboardingCompleted) {
                    this.showDashboard();
                } else {
                    this.showLocationInput();
                }
            } else {
                localStorage.removeItem('wayzee_token');
                this.showWelcome();
            }
        } catch (error) {
            localStorage.removeItem('wayzee_token');
            this.showWelcome();
        }
    }

    showWelcome() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-welcome">
                <div class="wayzee-logo-section">
                    <div class="wayzee-pin-logo">
                        <div class="pin-circle">
                            <span class="pin-w">W</span>
                        </div>
                    </div>
                    <h1 class="wayzee-brand">WAYZEE.NET</h1>
                    <p class="wayzee-tagline">Guidance for Young Adults</p>
                </div>
                
                <div class="welcome-content">
                    <h2>Find Your Path Forward</h2>
                    <p>Get personalized daily guidance, goal recommendations, and location-based opportunities to help you navigate your next steps in life.</p>
                    
                    <div class="wayzee-features">
                        <div class="feature-item">
                            <span class="feature-icon">🎯</span>
                            <span>Goal identification through guided questions</span>
                        </div>
                        <div class="feature-item">
                            <span class="feature-icon">📍</span>
                            <span>Location-based daily actions and opportunities</span>
                        </div>
                        <div class="feature-item">
                            <span class="feature-icon">💝</span>
                            <span>7-day free trial to explore your journey</span>
                        </div>
                    </div>
                    
                    <div class="trial-highlight">
                        <h3>🚀 Start Your Free 7-Day Trial</h3>
                        <p>Full access to personalized goal setting, daily nudges, and location-based guidance</p>
                    </div>
                </div>
                
                <div class="welcome-actions">
                    <button class="btn btn-primary btn-large" onclick="wayzeeNavigator.showEmailSignup()">
                        Begin Your Journey
                    </button>
                </div>
            </div>
        `;
    }

    showEmailSignup() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-signup">
                <div class="wayzee-header">
                    <div class="wayzee-pin-small">W</div>
                    <h2>Let's Get Started</h2>
                    <p>Enter your email to begin your personalized journey</p>
                </div>
                
                <div class="signup-form">
                    <div class="form-group">
                        <label for="email">Email Address</label>
                        <input type="email" id="email" class="form-input" placeholder="your@email.com" required>
                        <div id="email-error" class="error-message" style="display: none;"></div>
                    </div>
                    
                    <div class="trial-info">
                        <h3>Your Free Trial Includes:</h3>
                        <div class="trial-features">
                            <ul>
                                <li>✓ Personalized goal identification</li>
                                <li>✓ Daily action recommendations</li>
                                <li>✓ Location-based opportunities</li>
                                <li>✓ Mood tracking and voice journaling</li>
                                <li>✓ Progress insights and motivation</li>
                            </ul>
                        </div>
                        <p class="trial-note">
                            After 7 days, continue with Wayzee for $19.95/month or $199/year. 
                            Cancel anytime during your trial.
                        </p>
                    </div>
                    
                    <div class="signup-actions">
                        <button class="btn btn-primary btn-large" onclick="wayzeeNavigator.createAccount()">
                            Start Free Trial
                        </button>
                        <button class="btn btn-secondary" onclick="wayzeeNavigator.showWelcome()">
                            Back
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    async createAccount() {
        const email = document.getElementById('email').value;
        const errorDiv = document.getElementById('email-error');
        
        if (!email || !this.isValidEmail(email)) {
            this.showFormError('email-error', 'Please enter a valid email address');
            return;
        }

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem('wayzee_token', data.token);
                this.currentUser = data.user;
                this.showLocationInput();
            } else {
                this.showFormError('email-error', data.error || 'Failed to create account');
            }
        } catch (error) {
            this.showFormError('email-error', 'Network error. Please try again.');
        }
    }

    showLocationInput() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-location">
                <div class="wayzee-header">
                    <div class="wayzee-pin-small">W</div>
                    <h2>Where Are You Located?</h2>
                    <p>We'll provide location-specific opportunities and resources in your area</p>
                </div>
                
                <div class="location-form">
                    <div class="form-group">
                        <label for="city">City</label>
                        <input type="text" id="city" class="form-input" placeholder="e.g., San Francisco, CA" required>
                        <div id="city-error" class="error-message" style="display: none;"></div>
                    </div>
                    
                    <div class="location-benefits">
                        <h3>Location helps us provide:</h3>
                        <div class="benefit-list">
                            <div class="benefit-item">
                                <span class="benefit-icon">🎯</span>
                                <span>Local volunteer opportunities</span>
                            </div>
                            <div class="benefit-item">
                                <span class="benefit-icon">📚</span>
                                <span>Nearby educational resources</span>
                            </div>
                            <div class="benefit-item">
                                <span class="benefit-icon">🤝</span>
                                <span>Community events and meetups</span>
                            </div>
                            <div class="benefit-item">
                                <span class="benefit-icon">💼</span>
                                <span>Career and internship opportunities</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="location-actions">
                        <button class="btn btn-primary btn-large" onclick="wayzeeNavigator.saveLocationAndContinue()">
                            Continue
                        </button>
                        <button class="btn btn-secondary" onclick="wayzeeNavigator.showEmailSignup()">
                            Back
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    async saveLocationAndContinue() {
        const city = document.getElementById('city').value.trim();
        
        if (!city) {
            this.showFormError('city-error', 'Please enter your city');
            return;
        }

        this.onboardingData.city = city;
        this.showGoalQuestions();
    }

    showGoalQuestions() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-goals">
                <div class="wayzee-header">
                    <div class="wayzee-pin-small">W</div>
                    <h2>Let's Identify Your Goals</h2>
                    <p>Answer a few questions to help us understand what matters most to you</p>
                </div>
                
                <div class="goal-questions">
                    <div class="progress-indicator">
                        <div class="progress-bar">
                            <div class="progress-fill" id="question-progress" style="width: 0%"></div>
                        </div>
                        <span class="progress-text">Question <span id="current-q">1</span> of 3</span>
                    </div>
                    
                    <div id="question-container">
                        <!-- Questions will be dynamically inserted here -->
                    </div>
                    
                    <div class="question-actions">
                        <button class="btn btn-secondary" id="prev-btn" onclick="wayzeeNavigator.previousGoalQuestion()" style="display: none;">
                            Previous
                        </button>
                        <button class="btn btn-primary" id="next-btn" onclick="wayzeeNavigator.nextGoalQuestion()">
                            Next
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        this.currentQuestionIndex = 0;
        this.goalAnswers = {};
        this.showCurrentGoalQuestion();
    }

    showCurrentGoalQuestion() {
        const questions = [
            {
                id: 'values',
                title: 'What values are most important to you?',
                subtitle: 'Select 2-3 values that guide your decisions',
                type: 'multiple_choice',
                min: 2,
                max: 3,
                options: [
                    { value: 'faith', label: 'Faith', icon: '🙏' },
                    { value: 'personal_growth', label: 'Personal Growth', icon: '🌱' },
                    { value: 'discipline', label: 'Discipline', icon: '💪' },
                    { value: 'purpose', label: 'Purpose', icon: '🎯' },
                    { value: 'integrity', label: 'Integrity', icon: '⚖️' },
                    { value: 'family_connection', label: 'Family & Connection', icon: '👨‍👩‍👧‍👦' },
                    { value: 'creativity', label: 'Creativity & Expression', icon: '🎨' },
                    { value: 'security', label: 'Security & Stability', icon: '🏠' }
                ]
            },
            {
                id: 'blockers',
                title: 'What challenges are you currently facing?',
                subtitle: 'Select 2 main obstacles you want to overcome',
                type: 'multiple_choice',
                min: 2,
                max: 2,
                options: [
                    { value: 'social_media_overwhelm', label: 'Overwhelm from social media', icon: '📱' },
                    { value: 'unrealistic_expectations', label: 'Unrealistic expectations from social media', icon: '📸' },
                    { value: 'fear_of_failure', label: 'Fear of failure', icon: '😰' },
                    { value: 'lack_of_confidence', label: 'Lack of confidence', icon: '😔' },
                    { value: 'not_knowing_where_to_start', label: 'Not knowing where to start', icon: '🤷' },
                    { value: 'school_family_pressure', label: 'Pressure from school or family', icon: '📚' },
                    { value: 'doubt_traditional_paths', label: 'Doubt about traditional paths', icon: '🤔' },
                    { value: 'ai_future_anxiety', label: 'Anxiety about AI and the future', icon: '🤖' },
                    { value: 'loneliness', label: 'Loneliness or disconnection', icon: '😞' },
                    { value: 'burnout', label: 'Burnout or emotional fatigue', icon: '😴' }
                ]
            },
            {
                id: 'goals',
                title: 'What do you want to focus on first?',
                subtitle: 'Choose your primary area of growth',
                type: 'single_choice',
                options: [
                    { value: 'daily_rhythm', label: 'Establish a daily rhythm to reduce anxiety', icon: '⏰' },
                    { value: 'explore_paths', label: 'Explore life paths that align with my values', icon: '🗺️' },
                    { value: 'creative_reconnection', label: 'Reconnect with my creative self', icon: '🎨' },
                    { value: 'build_confidence', label: 'Build confidence with small daily challenges', icon: '💪' },
                    { value: 'clarify_success', label: 'Clarify what success means to me', icon: '🎯' },
                    { value: 'improve_relationships', label: 'Improve my relationships and connections', icon: '🤝' }
                ]
            }
        ];

        const question = questions[this.currentQuestionIndex];
        const container = document.getElementById('question-container');
        
        const progress = ((this.currentQuestionIndex + 1) / questions.length) * 100;
        document.getElementById('question-progress').style.width = progress + '%';
        document.getElementById('current-q').textContent = this.currentQuestionIndex + 1;

        container.innerHTML = `
            <div class="question-card">
                <h3>${question.title}</h3>
                <p class="question-subtitle">${question.subtitle}</p>
                
                <div class="options-grid ${question.type === 'multiple_choice' ? 'multi-select' : 'single-select'}">
                    ${question.options.map(option => `
                        <div class="option-card" data-value="${option.value}" onclick="wayzeeNavigator.selectOption('${question.id}', '${option.value}', ${question.type === 'multiple_choice'})">
                            <div class="option-icon">${option.icon}</div>
                            <div class="option-label">${option.label}</div>
                            ${question.type === 'multiple_choice' ? '<div class="option-checkbox">✓</div>' : ''}
                        </div>
                    `).join('')}
                </div>
                
                ${question.type === 'multiple_choice' ? `
                    <div class="selection-note">
                        Select ${question.min}${question.max > question.min ? '-' + question.max : ''} options
                    </div>
                ` : ''}
            </div>
        `;

        // Update button states
        document.getElementById('prev-btn').style.display = this.currentQuestionIndex > 0 ? 'block' : 'none';
        document.getElementById('next-btn').textContent = this.currentQuestionIndex === questions.length - 1 ? 'Complete' : 'Next';
    }

    selectOption(questionId, value, isMultiple) {
        if (isMultiple) {
            if (!this.goalAnswers[questionId]) this.goalAnswers[questionId] = [];
            
            const index = this.goalAnswers[questionId].indexOf(value);
            if (index > -1) {
                this.goalAnswers[questionId].splice(index, 1);
            } else {
                this.goalAnswers[questionId].push(value);
            }
        } else {
            this.goalAnswers[questionId] = value;
        }

        // Update UI
        const optionCard = document.querySelector(`[data-value="${value}"]`);
        optionCard.classList.toggle('selected');
    }

    nextGoalQuestion() {
        const questions = [
            { id: 'values', min: 2, max: 3 },
            { id: 'blockers', min: 2, max: 2 },
            { id: 'goals', min: 1, max: 1 }
        ];

        const currentQuestion = questions[this.currentQuestionIndex];
        const answers = this.goalAnswers[currentQuestion.id];

        // Validate selection
        if (!answers || (Array.isArray(answers) ? answers.length < currentQuestion.min : !answers)) {
            alert(`Please select at least ${currentQuestion.min} option${currentQuestion.min > 1 ? 's' : ''}`);
            return;
        }

        if (this.currentQuestionIndex < questions.length - 1) {
            this.currentQuestionIndex++;
            this.showCurrentGoalQuestion();
        } else {
            this.completeGoalQuestions();
        }
    }

    previousGoalQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.showCurrentGoalQuestion();
        }
    }

    async completeGoalQuestions() {
        this.onboardingData.values = this.goalAnswers.values || [];
        this.onboardingData.blockers = this.goalAnswers.blockers || [];
        this.onboardingData.primaryGoal = this.goalAnswers.goals;

        try {
            const response = await fetch('/api/auth/complete-onboarding', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify(this.onboardingData)
            });

            if (response.ok) {
                const data = await response.json();
                this.currentUser = data.user;
                this.showDashboard();
            } else {
                const error = await response.json();
                alert('Failed to complete setup: ' + error.error);
            }
        } catch (error) {
            alert('Network error. Please try again.');
        }
    }

    async showDashboard() {
        await this.loadSubscriptionStatus();
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-dashboard">
                <div class="dashboard-header">
                    <div class="user-welcome">
                        <div class="wayzee-pin-small">W</div>
                        <div class="welcome-text">
                            <h1>Welcome back!</h1>
                            <p>${this.currentUser?.email}</p>
                        </div>
                    </div>
                    <div class="subscription-status">
                        ${this.renderSubscriptionBadge()}
                    </div>
                </div>
                
                <div class="dashboard-content">
                    <div class="today-section">
                        <h2>Today's Action</h2>
                        <div class="action-card" id="daily-action">
                            <div class="loading-spinner">Loading your personalized action...</div>
                        </div>
                    </div>
                    
                    <div class="dashboard-grid">
                        <div class="dashboard-card">
                            <h3>Voice Journal</h3>
                            <p>Record your thoughts and progress</p>
                            <button class="btn btn-primary" onclick="wayzeeNavigator.showVoiceJournal()">
                                Start Recording
                            </button>
                        </div>
                        
                        <div class="dashboard-card">
                            <h3>Mood Check-in</h3>
                            <p>How are you feeling today?</p>
                            <button class="btn btn-secondary" onclick="wayzeeNavigator.showMoodTracker()">
                                Track Mood
                            </button>
                        </div>
                        
                        <div class="dashboard-card">
                            <h3>Your Goals</h3>
                            <p>View and update your progress</p>
                            <button class="btn btn-secondary" onclick="wayzeeNavigator.showGoals()">
                                Manage Goals
                            </button>
                        </div>
                    </div>
                </div>
                
                ${this.renderSubscriptionPrompt()}
                
                <div class="dashboard-footer">
                    <button class="btn btn-link" onclick="wayzeeNavigator.logout()">
                        Sign Out
                    </button>
                </div>
            </div>
        `;

        // Load today's action
        this.loadDailyAction();
    }

    async loadDailyAction() {
        try {
            const response = await fetch('/api/goals/daily-action', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.renderDailyAction(data);
            } else {
                this.renderDailyAction({
                    action: "Take 10 minutes to reflect on one thing you're grateful for today",
                    motivation: "Gratitude builds resilience and helps clarify what truly matters to you",
                    opportunity: null
                });
            }
        } catch (error) {
            console.error('Failed to load daily action:', error);
        }
    }

    renderDailyAction(actionData) {
        const container = document.getElementById('daily-action');
        container.innerHTML = `
            <div class="action-content">
                <div class="action-main">
                    <h3>Today's Action</h3>
                    <p class="action-text">${actionData.action}</p>
                </div>
                
                <div class="motivation-section">
                    <h4>Why This Matters</h4>
                    <p class="motivation-text">${actionData.motivation}</p>
                </div>
                
                ${actionData.opportunity ? `
                    <div class="opportunity-section">
                        <h4>Local Opportunity</h4>
                        <p class="opportunity-text">${actionData.opportunity}</p>
                    </div>
                ` : ''}
                
                <div class="action-buttons">
                    <button class="btn btn-primary" onclick="wayzeeNavigator.markActionComplete()">
                        Mark Complete
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.skipAction()">
                        Skip Today
                    </button>
                </div>
            </div>
        `;
    }

    // Utility methods
    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    showFormError(elementId, message) {
        const errorDiv = document.getElementById(elementId);
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
    }

    // Additional methods for subscription, mood tracking, etc.
    async loadSubscriptionStatus() {
        // Implementation similar to previous version
    }

    renderSubscriptionBadge() {
        if (!this.subscriptionStatus) return '';
        
        if (this.subscriptionStatus.isSubscribed) {
            return '<span class="subscription-badge active">Subscribed</span>';
        } else if (this.subscriptionStatus.isTrialActive) {
            return `<span class="subscription-badge trial">Trial: ${this.subscriptionStatus.daysRemaining} days left</span>`;
        } else {
            return '<span class="subscription-badge expired">Trial Expired</span>';
        }
    }

    renderSubscriptionPrompt() {
        if (this.subscriptionStatus?.isSubscribed || this.subscriptionStatus?.isTrialActive) {
            return '';
        }

        return `
            <div class="subscription-prompt">
                <h3>Continue Your Journey</h3>
                <p>Your free trial has ended. Subscribe to continue receiving personalized guidance.</p>
                <div class="subscription-options">
                    <div class="plan-option">
                        <h4>Monthly</h4>
                        <p class="price">$19.95/month</p>
                        <button class="btn btn-primary" onclick="wayzeeNavigator.subscribe('monthly')">
                            Subscribe
                        </button>
                    </div>
                    <div class="plan-option popular">
                        <h4>Yearly</h4>
                        <p class="price">$199/year</p>
                        <p class="savings">Save $40!</p>
                        <button class="btn btn-primary" onclick="wayzeeNavigator.subscribe('yearly')">
                            Subscribe
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    logout() {
        localStorage.removeItem('wayzee_token');
        this.currentUser = null;
        this.subscriptionStatus = null;
        this.showWelcome();
    }

    showError(message) {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="error-card">
                <h2>Something went wrong</h2>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="location.reload()">
                    Reload Page
                </button>
            </div>
        `;
    }
}

// Initialize the original Wayzee Navigator
const wayzeeNavigator = new WayzeeNavigator();

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => wayzeeNavigator.init());
} else {
    wayzeeNavigator.init();
}