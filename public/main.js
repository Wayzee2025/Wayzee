// main.js - Enhanced Wayzee Navigator Application
class WayzeeNavigator {
    constructor() {
        this.currentView = 'welcome';
        this.initialized = false;
    }

    async init() {
        try {
            // Initialize all systems
            await wayzeeDB.init();
            profileBuilder = new ProfileBuilder(wayzeeDB.db);
            await profileBuilder.initializeProfile();
            
            psychologyQuestions = new PsychologyQuestions();
            goalRecommendations = new GoalRecommendations();
            recommendationEngine = new RecommendationEngine(profileBuilder);
            
            this.initialized = true;
            console.log('Wayzee Navigator fully initialized');
            
            // Check if user has completed initial assessment
            const profile = profileBuilder.currentProfile;
            if (profile && profile.metrics && profile.metrics.totalInteractions === 0) {
                this.showWelcome();
            } else {
                this.showDashboard();
            }
            
        } catch (error) {
            console.error('Initialization failed:', error);
            this.showError('Failed to initialize application: ' + error.message);
        }
    }

    showWelcome() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="card fade-in-up">
                <div class="card-header">
                    <h1 class="card-title">Welcome to Your Personal Growth Journey</h1>
                    <p class="card-subtitle">
                        In an AI-driven world, your emotional intelligence and human skills are your greatest assets. 
                        Let's discover and develop what makes you uniquely valuable.
                    </p>
                </div>
                <div class="welcome-content">
                    <div class="value-proposition">
                        <h3>Why Emotional Intelligence Matters More Than Ever</h3>
                        <p>As AI handles more analytical tasks, your ability to understand emotions, build relationships, 
                        communicate effectively, and lead with empathy becomes your competitive advantage.</p>
                    </div>
                    <div class="journey-preview">
                        <h3>Your Personalized Journey</h3>
                        <ul>
                            <li>🧠 <strong>Psychological Assessment:</strong> Research-based questions to understand your unique profile</li>
                            <li>🎯 <strong>Personalized Goals:</strong> Evidence-based development targets aligned with your values</li>
                            <li>📈 <strong>Adaptive Learning:</strong> Recommendations that evolve as you grow</li>
                            <li>💪 <strong>Human-Centered Skills:</strong> Focus on capabilities that make you irreplaceable</li>
                        </ul>
                    </div>
                    <button class="btn btn-primary" onclick="wayzeeApp.startAssessment()">
                        Begin Your Journey
                    </button>
                </div>
            </div>
        `;
    }

    startAssessment() {
        this.currentView = 'assessment';
        this.showCurrentQuestion();
    }

    showCurrentQuestion() {
        const question = psychologyQuestions.getCurrentQuestion();
        if (!question) {
            this.completeAssessment();
            return;
        }

        const progress = psychologyQuestions.getProgress();
        const container = document.querySelector('.container');
        
        container.innerHTML = `
            <div class="progress-indicator">
                <div class="progress-text">Question ${progress.current} of ${progress.total}</div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${progress.percentage}%"></div>
                </div>
            </div>
            
            <div class="question-card fade-in-up">
                <div class="question-number">${question.number}</div>
                <h2 class="question-title">${question.title}</h2>
                <p class="question-description">${question.description}</p>
                
                <div class="option-grid" id="options-${question.id}">
                    ${this.renderOptions(question)}
                </div>
                
                <div class="question-actions">
                    ${progress.current > 1 ? `<button class="btn btn-secondary" onclick="wayzeeApp.previousQuestion()">Previous</button>` : ''}
                    <button class="btn btn-primary" id="next-btn" onclick="wayzeeApp.nextQuestion()" disabled>
                        ${progress.current === progress.total ? 'Complete Assessment' : 'Next Question'}
                    </button>
                </div>
            </div>
        `;

        // Add click handlers for options
        this.attachOptionHandlers(question);
    }

    renderOptions(question) {
        return question.options.map(option => `
            <div class="option-btn" data-value="${option.value}">
                <div class="option-icon">${option.icon}</div>
                <div class="option-text">
                    <div class="option-title">${option.title}</div>
                    <div class="option-desc">${option.description}</div>
                </div>
            </div>
        `).join('');
    }

    attachOptionHandlers(question) {
        const options = document.querySelectorAll('.option-btn');
        const nextBtn = document.getElementById('next-btn');
        let selectedValues = [];

        options.forEach(option => {
            option.addEventListener('click', () => {
                const value = option.dataset.value;
                
                if (question.type === 'multiple_choice') {
                    // Handle multiple selection
                    if (option.classList.contains('selected')) {
                        option.classList.remove('selected');
                        selectedValues = selectedValues.filter(v => v !== value);
                    } else {
                        if (selectedValues.length < (question.maxSelections || 3)) {
                            option.classList.add('selected');
                            selectedValues.push(value);
                        }
                    }
                } else {
                    // Handle single selection
                    options.forEach(opt => opt.classList.remove('selected'));
                    option.classList.add('selected');
                    selectedValues = [value];
                }
                
                nextBtn.disabled = selectedValues.length === 0;
                
                // Store the response
                psychologyQuestions.recordResponse(
                    question.id, 
                    question.type === 'multiple_choice' ? selectedValues : selectedValues[0]
                );
            });
        });
    }

    nextQuestion() {
        const nextQuestion = psychologyQuestions.nextQuestion();
        if (nextQuestion) {
            this.showCurrentQuestion();
        } else {
            this.completeAssessment();
        }
    }

    previousQuestion() {
        psychologyQuestions.previousQuestion();
        this.showCurrentQuestion();
    }

    async completeAssessment() {
        const responses = psychologyQuestions.getAllResponses();
        
        // Update profile with responses
        Object.keys(responses).forEach(questionId => {
            const response = responses[questionId];
            profileBuilder.updatePersonalityTrait(questionId, response.response);
        });

        await profileBuilder.recordInteraction('assessment_completed', {
            responses: responses,
            timestamp: new Date().toISOString()
        });

        profileBuilder.currentProfile.metrics.assessmentCompletions++;
        await profileBuilder.saveProfile();

        this.showAssessmentResults();
    }

    showAssessmentResults() {
        const profile = profileBuilder.getPersonalityProfile();
        const recommendations = recommendationEngine.generateRecommendations();
        const goalRecs = recommendations.filter(rec => rec.type === 'goal');
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="card fade-in-up">
                <div class="card-header">
                    <h1 class="card-title">Your Personal Development Profile</h1>
                    <p class="card-subtitle">Based on your responses, we've identified your unique strengths and growth opportunities.</p>
                </div>
                
                <div class="personality-insights">
                    <h3>Your Development Areas</h3>
                    <div class="insights-grid">
                        ${profile.developmentAreas.map(area => `
                            <div class="insight-item">
                                <strong>${area.replace('_', ' ').toUpperCase()}</strong>
                                <p>Key focus area for your growth</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="recommendations-section">
                    <h2>Your Personalized Goals</h2>
                    <p>These evidence-based goals are specifically chosen for your personality and development needs:</p>
                    
                    ${goalRecs.map(goal => `
                        <div class="recommendation-card">
                            <div class="recommendation-header">
                                <div class="recommendation-icon">${goal.category.charAt(0).toUpperCase()}</div>
                                <h3 class="recommendation-title">${goal.title}</h3>
                            </div>
                            <p class="recommendation-description">${goal.description}</p>
                            <div class="recommendation-meta">
                                <span class="meta-item">⏱️ ${goal.timeframe}</span>
                                <span class="meta-item">📊 ${goal.difficulty}</span>
                            </div>
                            <div class="evidence-note">
                                <strong>Research Evidence:</strong> ${goal.evidence}
                            </div>
                            <div class="recommendation-reasoning">
                                ${goal.personalizedReason}
                            </div>
                            <div class="milestones-preview">
                                <h4>Key Milestones:</h4>
                                <ul>
                                    ${goal.milestones.map(milestone => `<li>${milestone}</li>`).join('')}
                                </ul>
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <div class="trial-signup-section">
                    <div class="signup-prompt">
                        <h3>🎯 Ready to Transform Your Life?</h3>
                        <p>Create your account to access your personalized development plan and start your 7-day free trial!</p>
                    </div>
                </div>
                
                <div class="actions">
                    <button class="btn btn-primary" onclick="wayzeeApp.showSignup()">
                        Start Your 7-Day Free Trial
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeApp.retakeAssessment()">
                        Retake Assessment
                    </button>
                </div>
            </div>
        `;
    }

    async showDashboard() {
        // Load subscription status
        await this.loadSubscriptionStatus();
        
        const profile = profileBuilder.currentProfile;
        const recommendations = recommendationEngine.generateRecommendations();
        const goalRecs = recommendations.filter(rec => rec.type === 'goal').slice(0, 2);
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="dashboard-header">
                <div class="user-info">
                    <h1>Your Development Dashboard</h1>
                    <p>Welcome back, ${this.currentUser?.email || 'User'}</p>
                </div>
                <div class="subscription-status">
                    ${this.subscriptionStatus ? this.renderSubscriptionBadge() : ''}
                </div>
            </div>
            
            <div class="dashboard-grid">
                <div class="dashboard-card">
                    <h3>Today's Focus</h3>
                    <p>What would you like to work on today?</p>
                    <div class="quick-actions">
                        <button class="btn btn-primary" onclick="wayzeeApp.showJournal()">
                            Voice Journal
                        </button>
                        <button class="btn btn-secondary" onclick="wayzeeApp.showMoodTracker()">
                            Mood Tracker
                        </button>
                    </div>
                </div>
                
                <div class="dashboard-card">
                    <h3>Your Goals</h3>
                    ${goalRecs.length > 0 ? goalRecs.map(goal => `
                        <div class="goal-summary">
                            <h4>${goal.title}</h4>
                            <p>${goal.category.replace('_', ' ')}</p>
                            <div class="goal-category">${goal.difficulty}</div>
                        </div>
                    `).join('') : '<p>Complete the assessment to see your personalized goals.</p>'}
                </div>
                
                <div class="dashboard-card">
                    <h3>Progress Insights</h3>
                    <p>Track your development journey with AI-powered insights</p>
                    <div class="quick-actions">
                        <button class="btn btn-secondary" onclick="wayzeeApp.reviewProgress()">
                            View Progress
                        </button>
                    </div>
                </div>
            </div>
            
            ${this.subscriptionStatus && !this.subscriptionStatus.isSubscribed && !this.subscriptionStatus.isTrialActive ? 
                this.renderSubscriptionPrompt() : ''}
            
            <div class="dashboard-actions">
                <button class="btn btn-secondary" onclick="wayzeeApp.retakeAssessment()">
                    Retake Assessment
                </button>
                <button class="btn btn-secondary" onclick="wayzeeApp.logout()">
                    Sign Out
                </button>
            </div>
        `;
    }

    showJournal() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="card">
                <div class="card-header">
                    <h2 class="card-title">Journal Entry</h2>
                    <p class="card-subtitle">Reflect on your thoughts, experiences, and growth.</p>
                </div>
                
                <div class="form-group">
                    <label class="form-label">What's on your mind today?</label>
                    <textarea class="form-input form-textarea" id="journal-entry" placeholder="Write about your thoughts, challenges, achievements, or anything that's important to you right now..."></textarea>
                </div>
                
                <div class="actions">
                    <button class="btn btn-primary" onclick="wayzeeApp.saveJournalEntry()">
                        Save Entry
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeApp.showDashboard()">
                        Cancel
                    </button>
                </div>
            </div>
        `;
    }

    async saveJournalEntry() {
        const content = document.getElementById('journal-entry').value.trim();
        if (!content) {
            alert('Please write something before saving.');
            return;
        }

        await profileBuilder.recordInteraction('journal_entry', {
            content: content,
            timestamp: new Date().toISOString(),
            topics: this.extractTopics(content)
        });

        alert('Journal entry saved! Your insights are helping us personalize your journey.');
        this.showDashboard();
    }

    extractTopics(content) {
        // Simple topic extraction
        const keywords = ['work', 'stress', 'happy', 'challenge', 'goal', 'progress', 'relationship', 'team', 'leadership'];
        const foundTopics = keywords.filter(keyword => 
            content.toLowerCase().includes(keyword)
        );
        return foundTopics;
    }

    reviewProgress() {
        const profile = profileBuilder.currentProfile;
        const container = document.querySelector('.container');
        
        container.innerHTML = `
            <div class="card">
                <div class="card-header">
                    <h2 class="card-title">Your Progress Overview</h2>
                    <p class="card-subtitle">See how far you've come on your development journey.</p>
                </div>
                
                <div class="progress-stats">
                    <div class="stat-card">
                        <div class="stat-number">${profile.metrics.totalInteractions}</div>
                        <div class="stat-label">Total Interactions</div>
                    </div>
                    
                    <div class="stat-card">
                        <div class="stat-number">${profile.metrics.journalEntries}</div>
                        <div class="stat-label">Journal Entries</div>
                    </div>
                    
                    <div class="stat-card">
                        <div class="stat-number">${profile.metrics.goalsSet}</div>
                        <div class="stat-label">Goals Set</div>
                    </div>
                    
                    <div class="stat-card">
                        <div class="stat-number">${Math.round((profile.metrics.recommendationsAccepted / Math.max(profile.metrics.recommendationsAccepted + profile.metrics.recommendationsRejected, 1)) * 100)}%</div>
                        <div class="stat-label">Acceptance Rate</div>
                    </div>
                </div>
                
                <div class="actions">
                    <button class="btn btn-primary" onclick="wayzeeApp.showDashboard()">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        `;
    }

    retakeAssessment() {
        if (confirm('This will reset your assessment and update your personality profile. Continue?')) {
            psychologyQuestions = new PsychologyQuestions();
            this.startAssessment();
        }
    }

    showSignup() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="card fade-in-up">
                <div class="card-header">
                    <h1 class="card-title">Create Your Account</h1>
                    <p class="card-subtitle">Start your personalized development journey with a 7-day free trial</p>
                </div>
                
                <div class="signup-form">
                    <div class="form-group">
                        <label for="email">Email Address</label>
                        <input type="email" id="email" placeholder="Enter your email" required>
                        <div id="email-error" class="error-message" style="display: none;"></div>
                    </div>
                    
                    <div class="trial-info">
                        <div class="trial-features">
                            <h3>What's included in your trial:</h3>
                            <ul>
                                <li>✓ Complete personality assessment results</li>
                                <li>✓ Personalized goal recommendations</li>
                                <li>✓ AI-powered voice journaling</li>
                                <li>✓ Daily mood tracking</li>
                                <li>✓ Progress analytics</li>
                                <li>✓ Smart daily nudges</li>
                            </ul>
                            <p class="trial-note">No credit card required for trial. Cancel anytime.</p>
                        </div>
                    </div>
                    
                    <div class="actions">
                        <button class="btn btn-primary" onclick="wayzeeApp.createAccount()">
                            Start My Free Trial
                        </button>
                        <button class="btn btn-secondary" onclick="wayzeeApp.showAssessmentResults()">
                            Back to Results
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    async createAccount() {
        const email = document.getElementById('email').value.trim();
        const errorDiv = document.getElementById('email-error');
        
        if (!email) {
            this.showFormError('email-error', 'Please enter your email address');
            return;
        }
        
        if (!this.isValidEmail(email)) {
            this.showFormError('email-error', 'Please enter a valid email address');
            return;
        }
        
        try {
            // Show loading state
            const button = document.querySelector('.btn-primary');
            button.disabled = true;
            button.textContent = 'Creating Account...';
            
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    email: email,
                    assessmentData: {
                        responses: psychologyQuestions.getAllResponses(),
                        profile: profileBuilder.getPersonalityProfile()
                    }
                })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Failed to create account');
            }
            
            // Store auth token
            localStorage.setItem('wayzee_token', data.token);
            this.currentUser = data.user;
            
            // Show onboarding
            this.showOnboarding();
            
        } catch (error) {
            console.error('Account creation error:', error);
            this.showFormError('email-error', error.message);
            
            // Reset button
            const button = document.querySelector('.btn-primary');
            button.disabled = false;
            button.textContent = 'Start My Free Trial';
        }
    }

    showOnboarding() {
        this.onboardingStep = 1;
        this.showOnboardingStep();
    }

    showOnboardingStep() {
        const container = document.querySelector('.container');
        
        switch(this.onboardingStep) {
            case 1:
                container.innerHTML = `
                    <div class="card fade-in-up">
                        <div class="card-header">
                            <h1 class="card-title">Welcome to Your Journey!</h1>
                            <p class="card-subtitle">Let's personalize your experience with a few quick questions</p>
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: 33%"></div>
                            </div>
                            <p class="progress-text">Step 1 of 3</p>
                        </div>
                        
                        <div class="onboarding-section">
                            <h3>What city are you in?</h3>
                            <p>This helps us provide relevant local resources and opportunities</p>
                            <div class="form-group">
                                <input type="text" id="city" placeholder="Enter your city" required>
                            </div>
                        </div>
                        
                        <div class="actions">
                            <button class="btn btn-primary" onclick="wayzeeApp.nextOnboardingStep()">
                                Continue
                            </button>
                        </div>
                    </div>
                `;
                break;
                
            case 2:
                container.innerHTML = `
                    <div class="card fade-in-up">
                        <div class="card-header">
                            <h1 class="card-title">Your Core Values</h1>
                            <p class="card-subtitle">Select 2-3 values that matter most to you</p>
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: 66%"></div>
                            </div>
                            <p class="progress-text">Step 2 of 3</p>
                        </div>
                        
                        <div class="onboarding-section">
                            <div class="values-grid">
                                ${this.getValueOptions().map(value => `
                                    <div class="value-option" data-value="${value.id}">
                                        <div class="value-icon">${value.icon}</div>
                                        <h4>${value.name}</h4>
                                        <p>${value.description}</p>
                                    </div>
                                `).join('')}
                            </div>
                            <p class="selection-note">Selected: <span id="selected-count">0</span>/3</p>
                        </div>
                        
                        <div class="actions">
                            <button class="btn btn-secondary" onclick="wayzeeApp.previousOnboardingStep()">
                                Back
                            </button>
                            <button class="btn btn-primary" onclick="wayzeeApp.nextOnboardingStep()" disabled>
                                Continue
                            </button>
                        </div>
                    </div>
                `;
                this.attachValueSelectionHandlers();
                break;
                
            case 3:
                container.innerHTML = `
                    <div class="card fade-in-up">
                        <div class="card-header">
                            <h1 class="card-title">What's Holding You Back?</h1>
                            <p class="card-subtitle">Select your top 2 challenges so we can help you overcome them</p>
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: 100%"></div>
                            </div>
                            <p class="progress-text">Step 3 of 3</p>
                        </div>
                        
                        <div class="onboarding-section">
                            <div class="blockers-grid">
                                ${this.getBlockerOptions().map(blocker => `
                                    <div class="blocker-option" data-blocker="${blocker.id}">
                                        <div class="blocker-icon">${blocker.icon}</div>
                                        <h4>${blocker.name}</h4>
                                        <p>${blocker.description}</p>
                                    </div>
                                `).join('')}
                            </div>
                            <p class="selection-note">Selected: <span id="selected-count">0</span>/2</p>
                        </div>
                        
                        <div class="actions">
                            <button class="btn btn-secondary" onclick="wayzeeApp.previousOnboardingStep()">
                                Back
                            </button>
                            <button class="btn btn-primary" onclick="wayzeeApp.completeOnboarding()" disabled>
                                Complete Setup
                            </button>
                        </div>
                    </div>
                `;
                this.attachBlockerSelectionHandlers();
                break;
        }
    }

    nextOnboardingStep() {
        if (this.onboardingStep === 1) {
            const city = document.getElementById('city').value.trim();
            if (!city) {
                alert('Please enter your city');
                return;
            }
            this.onboardingData = { city };
        }
        
        this.onboardingStep++;
        this.showOnboardingStep();
    }

    previousOnboardingStep() {
        this.onboardingStep--;
        this.showOnboardingStep();
    }

    async completeOnboarding() {
        try {
            const button = document.querySelector('.btn-primary');
            button.disabled = true;
            button.textContent = 'Completing Setup...';
            
            const response = await fetch('/api/auth/complete-onboarding', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify(this.onboardingData)
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Failed to complete onboarding');
            }
            
            this.currentUser = data.user;
            this.showDashboard();
            
        } catch (error) {
            console.error('Onboarding completion error:', error);
            alert('Failed to complete setup: ' + error.message);
            
            const button = document.querySelector('.btn-primary');
            button.disabled = false;
            button.textContent = 'Complete Setup';
        }
    }

    showFormError(elementId, message) {
        const errorDiv = document.getElementById(elementId);
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    }

    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    getValueOptions() {
        return [
            { id: 'family', name: 'Family', icon: '👨‍👩‍👧‍👦', description: 'Strong family relationships' },
            { id: 'career', name: 'Career', icon: '💼', description: 'Professional growth and success' },
            { id: 'health', name: 'Health', icon: '💪', description: 'Physical and mental wellbeing' },
            { id: 'creativity', name: 'Creativity', icon: '🎨', description: 'Artistic expression and innovation' },
            { id: 'learning', name: 'Learning', icon: '📚', description: 'Continuous growth and education' },
            { id: 'adventure', name: 'Adventure', icon: '🌟', description: 'New experiences and challenges' },
            { id: 'community', name: 'Community', icon: '🤝', description: 'Making a positive impact' },
            { id: 'independence', name: 'Independence', icon: '🦅', description: 'Freedom and self-reliance' },
            { id: 'security', name: 'Security', icon: '🛡️', description: 'Stability and peace of mind' }
        ];
    }

    getBlockerOptions() {
        return [
            { id: 'procrastination', name: 'Procrastination', icon: '⏰', description: 'Putting things off until later' },
            { id: 'fear', name: 'Fear of Failure', icon: '😰', description: 'Anxiety about making mistakes' },
            { id: 'motivation', name: 'Lack of Motivation', icon: '😴', description: 'Struggling to stay driven' },
            { id: 'overwhelm', name: 'Feeling Overwhelmed', icon: '🌪️', description: 'Too much to handle at once' },
            { id: 'confidence', name: 'Low Confidence', icon: '😞', description: 'Self-doubt and insecurity' },
            { id: 'focus', name: 'Difficulty Focusing', icon: '🎯', description: 'Getting distracted easily' },
            { id: 'perfectionism', name: 'Perfectionism', icon: '🔍', description: 'Never feeling good enough' },
            { id: 'time', name: 'Time Management', icon: '⏱️', description: 'Struggling to manage time effectively' }
        ];
    }

    attachValueSelectionHandlers() {
        const options = document.querySelectorAll('.value-option');
        const selectedValues = [];
        
        options.forEach(option => {
            option.addEventListener('click', () => {
                const value = option.dataset.value;
                
                if (option.classList.contains('selected')) {
                    option.classList.remove('selected');
                    const index = selectedValues.indexOf(value);
                    selectedValues.splice(index, 1);
                } else if (selectedValues.length < 3) {
                    option.classList.add('selected');
                    selectedValues.push(value);
                }
                
                document.getElementById('selected-count').textContent = selectedValues.length;
                document.querySelector('.btn-primary').disabled = selectedValues.length < 2;
            });
        });
        
        this.onboardingData.values = selectedValues;
    }

    attachBlockerSelectionHandlers() {
        const options = document.querySelectorAll('.blocker-option');
        const selectedBlockers = [];
        
        options.forEach(option => {
            option.addEventListener('click', () => {
                const blocker = option.dataset.blocker;
                
                if (option.classList.contains('selected')) {
                    option.classList.remove('selected');
                    const index = selectedBlockers.indexOf(blocker);
                    selectedBlockers.splice(index, 1);
                } else if (selectedBlockers.length < 2) {
                    option.classList.add('selected');
                    selectedBlockers.push(blocker);
                }
                
                document.getElementById('selected-count').textContent = selectedBlockers.length;
                document.querySelector('.btn-primary').disabled = selectedBlockers.length !== 2;
            });
        });
        
        this.onboardingData.blockers = selectedBlockers;
    }

    async loadSubscriptionStatus() {
        if (!this.currentUser) return;
        
        try {
            const response = await fetch('/api/subscription/status', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                }
            });
            
            if (response.ok) {
                this.subscriptionStatus = await response.json();
            }
        } catch (error) {
            console.error('Failed to load subscription status:', error);
        }
    }

    renderSubscriptionBadge() {
        if (!this.subscriptionStatus) return '';
        
        if (this.subscriptionStatus.isSubscribed) {
            return `<span class="subscription-badge active">Subscribed</span>`;
        } else if (this.subscriptionStatus.isTrialActive) {
            return `<span class="subscription-badge trial">Trial: ${this.subscriptionStatus.daysRemaining} days left</span>`;
        } else {
            return `<span class="subscription-badge expired">Trial Expired</span>`;
        }
    }

    renderSubscriptionPrompt() {
        return `
            <div class="subscription-prompt">
                <div class="prompt-content">
                    <h3>🚀 Continue Your Journey</h3>
                    <p>Your free trial has ended. Subscribe to continue accessing your personalized development plan.</p>
                    <div class="subscription-options">
                        <div class="plan-option">
                            <h4>Monthly Plan</h4>
                            <p class="price">$19.95/month</p>
                            <button class="btn btn-primary" onclick="wayzeeApp.startSubscription('monthly')">
                                Subscribe Monthly
                            </button>
                        </div>
                        <div class="plan-option popular">
                            <h4>Yearly Plan</h4>
                            <p class="price">$199/year</p>
                            <p class="savings">Save $40!</p>
                            <button class="btn btn-primary" onclick="wayzeeApp.startSubscription('yearly')">
                                Subscribe Yearly
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async startSubscription(planType) {
        try {
            const response = await fetch('/api/subscription/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({ planType })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Failed to create subscription');
            }
            
            // Redirect to Stripe checkout
            window.location.href = data.url;
            
        } catch (error) {
            console.error('Subscription creation error:', error);
            alert('Failed to start subscription: ' + error.message);
        }
    }

    showMoodTracker() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="card fade-in-up">
                <div class="card-header">
                    <h2 class="card-title">Daily Mood Tracker</h2>
                    <p class="card-subtitle">How are you feeling today?</p>
                </div>
                
                <div class="mood-options">
                    <div class="mood-grid">
                        <div class="mood-option" data-mood="excited">
                            <div class="mood-emoji">😄</div>
                            <p>Excited</p>
                        </div>
                        <div class="mood-option" data-mood="happy">
                            <div class="mood-emoji">😊</div>
                            <p>Happy</p>
                        </div>
                        <div class="mood-option" data-mood="neutral">
                            <div class="mood-emoji">😐</div>
                            <p>Neutral</p>
                        </div>
                        <div class="mood-option" data-mood="sad">
                            <div class="mood-emoji">😢</div>
                            <p>Sad</p>
                        </div>
                        <div class="mood-option" data-mood="stressed">
                            <div class="mood-emoji">😰</div>
                            <p>Stressed</p>
                        </div>
                        <div class="mood-option" data-mood="angry">
                            <div class="mood-emoji">😠</div>
                            <p>Angry</p>
                        </div>
                    </div>
                </div>
                
                <div class="actions">
                    <button class="btn btn-secondary" onclick="wayzeeApp.showDashboard()">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        `;
        
        // Attach mood selection handlers
        document.querySelectorAll('.mood-option').forEach(option => {
            option.addEventListener('click', () => {
                const mood = option.dataset.mood;
                this.saveMoodEntry(mood);
            });
        });
    }

    async saveMoodEntry(mood) {
        try {
            const response = await fetch('/api/journaling/mood', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({ mood })
            });
            
            if (response.ok) {
                alert('Mood saved successfully!');
                this.showDashboard();
            } else {
                throw new Error('Failed to save mood');
            }
        } catch (error) {
            console.error('Failed to save mood:', error);
            alert('Failed to save mood entry');
        }
    }

    logout() {
        localStorage.removeItem('wayzee_token');
        this.currentUser = null;
        this.subscriptionStatus = null;
        this.showWelcome();
    }

    showError(message) {
        console.error('Application Error:', message);
        const container = document.querySelector('.container');
        if (container) {
            container.innerHTML = `
                <div class="card">
                    <div class="card-header">
                        <h2 class="card-title">Something went wrong</h2>
                        <p class="card-subtitle">${message}</p>
                    </div>
                    <div class="actions">
                        <button class="btn btn-primary" onclick="location.reload()">
                            Reload Page
                        </button>
                    </div>
                </div>
            `;
        }
    }
}

// Initialize the application
let wayzeeApp;

document.addEventListener('DOMContentLoaded', async () => {
    wayzeeApp = new WayzeeNavigator();
    await wayzeeApp.init();
});