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
                
                <div class="actions">
                    <button class="btn btn-primary" onclick="wayzeeApp.showDashboard()">
                        Start Your Journey
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeApp.retakeAssessment()">
                        Retake Assessment
                    </button>
                </div>
            </div>
        `;
    }

    showDashboard() {
        const profile = profileBuilder.currentProfile;
        const recommendations = recommendationEngine.generateRecommendations();
        const goalRecs = recommendations.filter(rec => rec.type === 'goal').slice(0, 2);
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="dashboard-header">
                <h1>Your Development Dashboard</h1>
                <p>Continue your journey with personalized recommendations and insights</p>
            </div>
            
            <div class="dashboard-grid">
                <div class="dashboard-card">
                    <h3>Today's Focus</h3>
                    <p>What would you like to work on today?</p>
                    <div class="quick-actions">
                        <button class="btn btn-primary" onclick="wayzeeApp.showJournal()">
                            Journal Entry
                        </button>
                        <button class="btn btn-secondary" onclick="wayzeeApp.reviewProgress()">
                            Review Progress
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
            </div>
            
            <div class="quick-actions">
                <button class="btn btn-secondary" onclick="wayzeeApp.retakeAssessment()">
                    Retake Assessment
                </button>
                <button class="btn btn-secondary" onclick="wayzeeApp.reviewProgress()">
                    View Progress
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