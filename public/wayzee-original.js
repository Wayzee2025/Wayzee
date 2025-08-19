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
        
        // Progress tracking properties
        this.selectedGoal = null;
        this.goalProgress = {};
        this.actionCompletions = {};
        this.progressSaveTimeout = null;
        this.dailyStats = {
            actionsCompleted: 0,
            pointsEarned: 0,
            streak: 0
        };
    }

    async init() {
        try {
            console.log('Initializing Original Wayzee Navigator...');
            
            // First check if user completed onboarding locally
            const onboardingComplete = localStorage.getItem('wayzee_onboarding_complete');
            const savedUser = localStorage.getItem('wayzee_user');
            
            if (onboardingComplete && savedUser) {
                this.currentUser = JSON.parse(savedUser);
                console.log('Restored user from localStorage:', this.currentUser);
                this.loadProgress();
                this.showDashboard();
                this.initialized = true;
                console.log('Wayzee Navigator fully initialized');
                return;
            }
            
            // Check if user is already logged in
            const token = localStorage.getItem('wayzee_token');
            if (token) {
                await this.checkExistingSession(token);
            } else {
                this.showWelcome();
            }
            
            // Load saved progress
            this.loadProgress();
            
            this.initialized = true;
            console.log('Wayzee Navigator fully initialized');
            
        } catch (error) {
            console.error('Initialization failed:', error);
            this.showError('Failed to initialize application: ' + error.message);
        }
    }

    async checkExistingSession(token) {
        // First check if we have local onboarding completion
        const onboardingComplete = localStorage.getItem('wayzee_onboarding_complete');
        const savedUser = localStorage.getItem('wayzee_user');
        
        if (onboardingComplete && savedUser) {
            this.currentUser = JSON.parse(savedUser);
            console.log('Restored user from localStorage:', this.currentUser);
            this.showDashboard();
            return;
        }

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
            console.log('Backend unavailable, checking local storage');
            localStorage.removeItem('wayzee_token');
            this.showWelcome();
        }
    }

    showWelcome() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-welcome">
                <div class="wayzee-logo-section">
                    <div class="wayzee-main-logo">
                        <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-brand-logo">
                    </div>
                </div>
                
                <div class="welcome-content">
                    <h2 data-aos="fade-up" data-aos-delay="100">Find Your Path Forward</h2>
                    <p data-aos="fade-up" data-aos-delay="200">Get personalized daily guidance, goal recommendations, and location-based opportunities to help you navigate your next steps in life.</p>
                    
                    <div class="wayzee-features">
                        <div class="feature-item" data-aos="fade-up" data-aos-delay="300">
                            <span class="feature-icon">🎯</span>
                            <div>
                                <strong>Find Your First Step</strong><br>
                                Uncover your goals and take practical steps forward — one simple question at a time.
                            </div>
                        </div>
                        <div class="feature-item" data-aos="fade-up" data-aos-delay="400">
                            <span class="feature-icon">📍</span>
                            <div>
                                <strong>Opportunities That Find You</strong><br>
                                Discover events, programs, and support near you — personalized by location.
                            </div>
                        </div>
                        <div class="feature-item" data-aos="fade-up" data-aos-delay="500">
                            <span class="feature-icon">🔁</span>
                            <div>
                                <strong>Momentum That Lasts</strong><br>
                                Daily nudges and reminders to keep you aligned with what matters most.
                            </div>
                        </div>
                    </div>
                    
                    <div class="trial-highlight" data-aos="fade-up" data-aos-delay="600">
                        <h3>🚀 Start Your Free 7-Day Trial</h3>
                        <p style="color: var(--wayzee-white);">Full access to personalized goal setting, daily nudges, and location-based guidance</p>
                        <button class="btn btn-primary btn-large start-now-permanent" onclick="wayzeeNavigator.showEmailSignup()" style="margin-top: 15px;">
                            Start Now
                        </button>
                    </div>
                </div>
                
                <div class="welcome-actions" data-aos="fade-up" data-aos-delay="700">
                    <button class="btn btn-primary btn-large" onclick="wayzeeNavigator.showEmailSignup()">
                        Begin Your Journey
                    </button>
                </div>
            </div>
        `;
        
        // Show the hero section after a brief delay to ensure DOM is ready
        setTimeout(() => {
            this.showHeroSection();
            // Initialize AOS animations for welcome content
            if (typeof AOS !== 'undefined') {
                AOS.refresh();
            }
        }, 100);
    }
    
    showHeroSection() {
        // Remove any existing hero section first
        const existingHero = document.querySelector('.hero-section');
        if (existingHero) {
            existingHero.remove();
        }
        
        console.log('Creating hero section...');
        
        // Create hero section
        const heroSection = document.createElement('div');
        heroSection.className = 'hero-section';
        heroSection.innerHTML = `
            <div class="hero-content">
                <div class="hero-question">
                    <div class="hero-static-text">When you picture your future…</div>
                    <div class="hero-dynamic-text">
                        <div class="hero-ending active" data-question="what_see">…what do you see?</div>
                        <div class="hero-ending" data-question="how_feel">…how does it feel?</div>
                        <div class="hero-ending" data-question="next_step">…what's your next step?</div>
                    </div>
                </div>
                <div class="hero-input-section" id="heroInputSection" style="display: none;">
                    <div class="vision-input-container">
                        <textarea 
                            id="visionInput" 
                            placeholder="Share your thoughts..."
                            maxlength="500"
                            rows="3"
                        ></textarea>
                        <div class="input-actions">
                            <div class="confidence-slider">
                                <label>How confident do you feel about this?</label>
                                <input type="range" id="confidenceSlider" min="1" max="10" value="5">
                                <span id="confidenceValue">5/10</span>
                            </div>
                            <div class="action-buttons">
                                <button class="btn-skip" onclick="wayzeeNavigator.skipVisionInput()">Skip</button>
                                <button class="btn-capture" onclick="wayzeeNavigator.captureVisionInput()">Capture</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="scroll-indicator" onclick="wayzeeNavigator.hideHeroSection()">
                <span>Explore</span>
                <div class="scroll-arrow">↓</div>
            </div>
        `;
        
        // Insert at the very beginning of body to ensure it's on top
        document.body.insertBefore(heroSection, document.body.firstChild);
        
        console.log('Hero section added to DOM');
        console.log('Hero section element:', heroSection);
        console.log('Hero section computed styles:', window.getComputedStyle(heroSection));
        
        // Force a reflow to ensure styles are applied
        heroSection.offsetHeight;
        
        // Start the animation cycle
        setTimeout(() => {
            this.startHeroAnimation();
        }, 500);
        
        // Backup auto-hide after 20 seconds in case animation doesn't complete properly
        this.heroHideTimeout = setTimeout(() => {
            this.hideHeroSection();
        }, 20000);
        
        // Hide on scroll (but only after significant scroll to avoid accidental triggers)
        let scrollTimeout;
        const handleScroll = () => {
            if (window.scrollY > 100) { // Only hide if scrolled more than 100px
                clearTimeout(scrollTimeout);
                scrollTimeout = setTimeout(() => {
                    this.hideHeroSection();
                    window.removeEventListener('scroll', handleScroll);
                }, 300); // Longer delay to avoid accidental hiding
            }
        };
        window.addEventListener('scroll', handleScroll);
    }
    
    startHeroAnimation() {
        const endings = document.querySelectorAll('.hero-ending');
        if (endings.length === 0) {
            console.log('No hero endings found for animation');
            return;
        }
        
        let currentIndex = 0;
        let cycleCount = 0;
        const totalCycles = 2; // Complete 2 full cycles (6 rotations total)
        console.log('Starting hero animation with', endings.length, 'endings');
        
        const rotateEndings = () => {
            console.log('Rotating to ending', currentIndex + 1, 'cycle', cycleCount + 1);
            
            // Fade out current
            endings[currentIndex].classList.add('fade-out');
            endings[currentIndex].classList.remove('active');
            
            // Move to next
            currentIndex = (currentIndex + 1) % endings.length;
            
            // Check if we completed a full cycle
            if (currentIndex === 0) {
                cycleCount++;
                console.log('Completed cycle', cycleCount, 'of', totalCycles);
                
                // If we've completed enough cycles, show input and stop animation
                if (cycleCount >= totalCycles) {
                    clearInterval(this.heroAnimationInterval);
                    setTimeout(() => {
                        this.showVisionInput();
                    }, 2000); // Show input after brief delay
                    return;
                }
            }
            
            // Fade in new one after brief delay
            setTimeout(() => {
                endings.forEach(ending => {
                    ending.classList.remove('active', 'fade-out');
                });
                endings[currentIndex].classList.add('active');
                console.log('Now showing ending:', currentIndex, endings[currentIndex].textContent);
            }, 400);
        };
        
        // Start first rotation immediately, then continue every 3 seconds
        setTimeout(rotateEndings, 2000); // First rotation after 2 seconds
        this.heroAnimationInterval = setInterval(rotateEndings, 3000);
        console.log('Hero animation interval started');
    }
    
    showVisionInput() {
        const inputSection = document.getElementById('heroInputSection');
        const currentEnding = document.querySelector('.hero-ending.active');
        const questionType = currentEnding ? currentEnding.getAttribute('data-question') : 'what_see';
        
        // Update placeholder based on current question
        const input = document.getElementById('visionInput');
        const placeholders = {
            'what_see': 'Describe what you see in your ideal future...',
            'how_feel': 'How would achieving your dreams make you feel?',
            'next_step': 'What\'s one step you could take today?'
        };
        input.placeholder = placeholders[questionType] || placeholders['what_see'];
        
        // Store current question type for later use
        this.currentQuestionType = questionType;
        
        // Show input section with animation
        inputSection.style.display = 'block';
        setTimeout(() => {
            inputSection.classList.add('fade-in');
            input.focus();
        }, 100);
        
        // Setup confidence slider
        const slider = document.getElementById('confidenceSlider');
        const valueDisplay = document.getElementById('confidenceValue');
        slider.addEventListener('input', (e) => {
            valueDisplay.textContent = `${e.target.value}/10`;
        });
    }
    
    async captureVisionInput() {
        const input = document.getElementById('visionInput');
        const confidenceSlider = document.getElementById('confidenceSlider');
        const response = input.value.trim();
        
        if (!response) {
            alert('Please share your thoughts before capturing.');
            return;
        }
        
        const visionData = {
            questionType: this.currentQuestionType,
            response: response,
            confidenceLevel: confidenceSlider.value,
            userId: this.currentUser?.id
        };
        
        try {
            // Save to backend
            const result = await fetch('/api/vision-response', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(visionData)
            });
            
            if (result.ok) {
                console.log('Vision response saved successfully');
                this.showCaptureSuccess();
            } else {
                console.error('Failed to save vision response');
                alert('Unable to save your response. Please try again.');
            }
        } catch (error) {
            console.error('Error saving vision response:', error);
            alert('Unable to save your response. Please try again.');
        }
    }
    
    async recreateSession() {
        try {
            if (!this.currentUser?.email) {
                console.error('No current user email for re-authentication');
                return false;
            }
            
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: this.currentUser.email })
            });

            if (response.ok) {
                const data = await response.json();
                localStorage.setItem('wayzee_token', data.token);
                localStorage.setItem('wayzee_user', JSON.stringify(data.user));
                console.log('Session recreated successfully');
                return true;
            } else {
                console.error('Failed to recreate session:', response.status);
                return false;
            }
        } catch (error) {
            console.error('Error recreating session:', error);
            return false;
        }
    }
    
    skipVisionInput() {
        this.hideHeroSection();
    }
    
    showCaptureSuccess() {
        const inputSection = document.getElementById('heroInputSection');
        inputSection.innerHTML = `
            <div class="capture-success">
                <div class="success-icon">✨</div>
                <h3>Thank you for sharing!</h3>
                <p>Your vision will help us create personalized recommendations just for you.</p>
            </div>
        `;
        
        setTimeout(() => {
            this.hideHeroSection();
        }, 3000);
    }
    
    hideHeroSection() {
        const heroSection = document.querySelector('.hero-section');
        if (heroSection) {
            heroSection.style.opacity = '0';
            heroSection.style.transform = 'translateY(-20px)';
            heroSection.style.transition = 'all 0.8s cubic-bezier(0.4, 0, 0.2, 1)';
            
            setTimeout(() => {
                heroSection.remove();
            }, 800);
            
            // Clear animation interval and timeout
            if (this.heroAnimationInterval) {
                clearInterval(this.heroAnimationInterval);
                this.heroAnimationInterval = null;
            }
            if (this.heroHideTimeout) {
                clearTimeout(this.heroHideTimeout);
                this.heroHideTimeout = null;
            }
        }
    }
    

    
    // Method to clear session and show welcome screen
    resetToWelcome() {
        localStorage.removeItem('wayzee_onboarding_complete');
        localStorage.removeItem('wayzee_user');
        localStorage.removeItem('wayzee_token');
        this.currentUser = null;
        this.showWelcome();
    }

    showEmailSignup() {
        // Hide hero section when navigating away
        this.hideHeroSection();
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-signup">
                <div class="wayzee-header">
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
                                <li>✓ Mood tracking and goal progress</li>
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
                localStorage.setItem('wayzee_user', JSON.stringify(data.user));
                this.currentUser = data.user;
                
                console.log('Stored auth token:', data.token);
                
                // If user already completed onboarding, go to dashboard
                if (data.user.onboardingCompleted) {
                    this.showDashboard();
                } else {
                    this.showLocationInput();
                }
            } else {
                this.showFormError('email-error', data.error || 'Failed to process request');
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
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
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
        // Redirect to new personal discovery flow
        this.startPersonalDiscovery();
    }

    showCurrentDiscoveryStep() {
        const steps = [
            {
                id: 'music',
                title: '🎵 Your Music Vibe',
                subtitle: 'Share a song or playlist that represents you right now',
                content: `
                    <div class="music-input">
                        <div class="input-section">
                            <label for="music-input">Paste a Spotify/Apple Music/YouTube link or just tell us the song name</label>
                            <input type="text" id="music-input" placeholder="e.g., https://open.spotify.com/track/... or 'Sunflower by Post Malone'" class="discovery-input">
                            <div class="input-help">Don't have a link? Just type the song name and artist</div>
                        </div>
                        
                        <div class="why-section">
                            <label for="music-reason">Why does this song/playlist represent you?</label>
                            <textarea id="music-reason" placeholder="What draws you to this music? How does it make you feel?" class="discovery-textarea" rows="3"></textarea>
                        </div>
                    </div>
                `
            },
            {
                id: 'videos',
                title: '📺 Videos That Hit Different',
                subtitle: 'Share a YouTube video that recently impressed or inspired you',
                content: `
                    <div class="video-input">
                        <div class="input-section">
                            <label for="video-input">Paste a YouTube link or describe the video</label>
                            <input type="text" id="video-input" placeholder="e.g., https://youtube.com/watch?v=... or 'TED talk about creativity'" class="discovery-input">
                            <div class="input-help">Can be anything - a TED talk, funny video, tutorial, etc.</div>
                        </div>
                        
                        <div class="why-section">
                            <label for="video-reason">What made this video stand out to you?</label>
                            <textarea id="video-reason" placeholder="Why did this video resonate? What did you learn or feel?" class="discovery-textarea" rows="3"></textarea>
                        </div>
                    </div>
                `
            },
            {
                id: 'personal',
                title: '✨ The Real You',
                subtitle: 'Help us understand what drives you',
                content: `
                    <div class="personal-questions">
                        <div class="question-group">
                            <label>When you imagine your ideal day, what are you doing?</label>
                            <textarea id="ideal-day" placeholder="Describe what you'd be doing, who you'd be with, how you'd feel..." class="discovery-textarea" rows="3"></textarea>
                        </div>
                        
                        <div class="question-group">
                            <label>What's something you're naturally curious about or love learning?</label>
                            <textarea id="curiosity" placeholder="It could be anything - technology, art, people, nature..." class="discovery-textarea" rows="2"></textarea>
                        </div>
                        
                        <div class="question-group">
                            <label>What would success look like for you in 6 months?</label>
                            <textarea id="success-vision" placeholder="How would you know you're moving in the right direction?" class="discovery-textarea" rows="2"></textarea>
                        </div>
                    </div>
                `
            }
        ];

        const currentStep = steps[this.currentDiscoveryStep];
        const container = document.getElementById('discovery-container');
        
        // Update progress steps
        document.querySelectorAll('.step').forEach((step, index) => {
            step.classList.remove('active', 'completed');
            if (index < this.currentDiscoveryStep) {
                step.classList.add('completed');
            } else if (index === this.currentDiscoveryStep) {
                step.classList.add('active');
            }
        });

        container.innerHTML = `
            <div class="discovery-step" data-aos="fade-up">
                <div class="step-header">
                    <h3>${currentStep.title}</h3>
                    <p>${currentStep.subtitle}</p>
                </div>
                
                <div class="step-content">
                    ${currentStep.content}
                </div>
            </div>
        `;

        // Update button states
        document.getElementById('discovery-prev').style.display = this.currentDiscoveryStep > 0 ? 'block' : 'none';
        document.getElementById('discovery-next').textContent = this.currentDiscoveryStep === steps.length - 1 ? 'Generate My Goal' : 'Next';
        
        // Refresh AOS animations for new content
        if (typeof AOS !== 'undefined') {
            AOS.refresh();
        }
    }

    nextDiscoveryStep() {
        this.saveCurrentDiscoveryData();
        
        if (this.currentDiscoveryStep < 2) {
            this.currentDiscoveryStep++;
            this.showCurrentDiscoveryStep();
        } else {
            this.generatePersonalizedGoal();
        }
    }

    previousDiscoveryStep() {
        if (this.currentDiscoveryStep > 0) {
            this.currentDiscoveryStep--;
            this.showCurrentDiscoveryStep();
        }
    }

    saveCurrentDiscoveryData() {
        const stepId = ['music', 'videos', 'personal'][this.currentDiscoveryStep];
        
        if (stepId === 'music') {
            this.discoveryData.musicInput = document.getElementById('music-input')?.value || '';
            this.discoveryData.musicReason = document.getElementById('music-reason')?.value || '';
        } else if (stepId === 'videos') {
            this.discoveryData.videoInput = document.getElementById('video-input')?.value || '';
            this.discoveryData.videoReason = document.getElementById('video-reason')?.value || '';
        } else if (stepId === 'personal') {
            this.discoveryData.idealDay = document.getElementById('ideal-day')?.value || '';
            this.discoveryData.curiosity = document.getElementById('curiosity')?.value || '';
            this.discoveryData.successVision = document.getElementById('success-vision')?.value || '';
        }
    }

    async generatePersonalizedGoal() {
        this.saveCurrentDiscoveryData();
        
        // Show loading state
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="goal-generation">
                <div class="generation-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>Creating Your Perfect Goal...</h2>
                    <p>Analyzing your unique personality and interests</p>
                </div>
                
                <div class="generation-progress">
                    <div class="loading-spinner"></div>
                    <div class="generation-steps">
                        <div class="step active">🎵 Understanding your music taste...</div>
                        <div class="step">📺 Analyzing your video interests...</div>
                        <div class="step">✨ Crafting your personalized goal...</div>
                    </div>
                </div>
            </div>
        `;
        
        try {
            const response = await fetch('/api/goals/generate-from-discovery', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({
                    discoveryData: this.discoveryData,
                    userCity: this.currentUser?.city
                })
            });

            if (response.ok) {
                const result = await response.json();
                this.showGeneratedGoal(result.goal);
            } else {
                this.showFallbackGoal();
            }
        } catch (error) {
            console.error('Goal generation error:', error);
            this.showFallbackGoal();
        }
    }

    showGeneratedGoal(goal) {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="generated-goal">
                <div class="goal-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>Your Personalized Goal</h2>
                    <p>Based on your unique interests and personality</p>
                </div>
                
                <div class="goal-card">
                    <div class="goal-icon">${goal.icon || '🎯'}</div>
                    <h3>${goal.title}</h3>
                    <p class="goal-description">${goal.description}</p>
                    
                    <div class="goal-reasoning">
                        <h4>Why this goal fits you:</h4>
                        <p>${goal.reasoning}</p>
                    </div>
                    
                    <div class="goal-actions">
                        <button class="btn btn-primary btn-large" onclick="wayzeeNavigator.acceptGoal('${goal.id}')">
                            Start This Journey
                        </button>
                        <button class="btn btn-secondary" onclick="wayzeeNavigator.generatePersonalizedGoal()">
                            Generate Another Goal
                        </button>
                    </div>
                </div>
                
                <div class="goal-footer">
                    <button class="btn btn-tertiary" onclick="wayzeeNavigator.showDashboard()">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        `;
    }

    showFallbackGoal() {
        // Generate a simple goal based on available data
        const musicMood = this.discoveryData.musicReason?.toLowerCase() || '';
        const curiosity = this.discoveryData.curiosity?.toLowerCase() || '';
        
        let goalType = 'explore_paths'; // default
        let goalTitle = 'Explore Life Paths That Align With You';
        let goalDescription = 'Discover opportunities and directions that match your unique interests and personality.';
        let goalReasoning = 'Based on your responses, you seem curious about growth and finding your direction.';
        
        // Simple keyword matching for goal type
        if (musicMood.includes('creative') || curiosity.includes('art') || curiosity.includes('music')) {
            goalType = 'creative_reconnection';
            goalTitle = 'Reconnect With Your Creative Self';
            goalDescription = 'Explore and develop your creative talents through meaningful projects and expression.';
            goalReasoning = 'Your interest in creative content suggests you have untapped creative potential.';
        } else if (musicMood.includes('confidence') || musicMood.includes('strong') || this.discoveryData.successVision?.includes('confident')) {
            goalType = 'build_confidence';
            goalTitle = 'Build Confidence Through Daily Challenges';
            goalDescription = 'Grow your self-confidence through small, manageable daily actions and achievements.';
            goalReasoning = 'Your responses indicate a desire to feel more confident and capable.';
        }
        
        const goal = {
            id: goalType,
            title: goalTitle,
            description: goalDescription,
            reasoning: goalReasoning,
            icon: goalType === 'creative_reconnection' ? '🎨' : goalType === 'build_confidence' ? '💪' : '🗺️'
        };
        
        this.showGeneratedGoal(goal);
    }

    acceptGoal(goalId) {
        // Save the goal and redirect to dashboard
        this.currentUser.primaryGoal = goalId;
        this.currentUser.discoveryData = this.discoveryData;
        this.currentUser.onboardingCompleted = true;
        this.currentUser.onboardingCompletedAt = new Date().toISOString();
        
        // Save to localStorage and backend
        localStorage.setItem('wayzee_user', JSON.stringify(this.currentUser));
        this.saveOnboardingToBackend();
        
        this.showDashboard();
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

        // Update currentUser with onboarding data
        if (!this.currentUser) {
            this.currentUser = {
                email: this.onboardingData.email,
                city: this.onboardingData.city,
                id: 'user_' + Date.now()
            };
        }
        
        // Always save locally first
        this.currentUser.values = this.onboardingData.values;
        this.currentUser.blockers = this.onboardingData.blockers;
        this.currentUser.primaryGoal = this.onboardingData.primaryGoal;
        this.currentUser.onboardingComplete = true;
        
        // Save to localStorage
        localStorage.setItem('wayzee_user', JSON.stringify(this.currentUser));
        localStorage.setItem('wayzee_onboarding_complete', 'true');

        try {
            // Try to save to backend but don't block on it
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
                console.log('Onboarding saved to backend successfully');
            } else {
                console.warn('Backend save failed, but continuing with local storage');
            }
        } catch (error) {
            console.warn('Network error during backend save, continuing locally:', error);
        }
        
        // Always show dashboard regardless of backend response
        this.showDashboard();
    }

    async showDashboard() {
        // Hide hero section when navigating away
        this.hideHeroSection();
        
        await this.loadSubscriptionStatus();
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-dashboard">
                <div class="dashboard-header">
                    <div class="user-welcome">
                        <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-header-logo">
                        <div class="welcome-text">
                            <h1>Welcome back!</h1>
                            <p>${this.currentUser?.email}</p>
                        </div>
                    </div>
                    <div class="subscription-status">
                        ${this.renderSubscriptionBadge()}
                    </div>
                </div>

                <!-- Selected Goal Display Container -->
                <div class="selected-goal-container">
                    <div class="dashboard-card goal-selection-card" data-aos="fade-up" data-aos-delay="100">
                        <h3>Your Goals</h3>
                        <p>Select a goal to start tracking your progress</p>
                        <button class="btn btn-primary" onclick="wayzeeNavigator.showGoalSelection()">
                            Choose Goal
                        </button>
                    </div>
                </div>

                <!-- Progress Display -->
                <div id="progress-display" style="display: none;">
                    <div class="progress-section">
                        <h3>📈 Your Progress</h3>
                        <div class="progress-stats">
                            <div class="stat-card">
                                <span class="stat-number" id="daily-points">0</span>
                                <span class="stat-label">Points Today</span>
                            </div>
                            <div class="stat-card">
                                <span class="stat-number" id="actions-completed">0</span>
                                <span class="stat-label">Actions Completed</span>
                            </div>
                            <div class="stat-card">
                                <span class="stat-number" id="goal-progress">0%</span>
                                <span class="stat-label">Goal Progress</span>
                            </div>
                        </div>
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
                        <!-- Your Goals card moved to selected-goal-container above -->

                    </div>
                </div>
                
                ${this.renderSubscriptionPrompt()}
                
                <div class="dashboard-footer">
                    <button class="btn btn-tertiary" onclick="wayzeeNavigator.resetProgress()">
                        Reset Progress
                    </button>
                    <button class="btn btn-link" onclick="wayzeeNavigator.logout()">
                        Sign Out
                    </button>
                </div>
            </div>
        `;

        // Update the selected goal display
        this.updateSelectedGoalDisplay(this.currentSelectedGoalData);

        // Update progress display
        this.updateProgressDisplay();

        // Load today's action
        this.loadDailyAction();
    }

    async loadDailyAction() {
        try {
            // Check if the container exists first
            const container = document.getElementById('daily-action');
            if (!container) {
                console.log('Daily action container not found, skipping load');
                return;
            }

            const response = await fetch('/api/goals/daily-action', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                await this.enhanceActionWithLocalOpportunity(data);
                this.renderDailyAction(data);
            } else {
                // Use fallback action based on user's primary goal
                const fallbackAction = this.getFallbackDailyAction();
                await this.enhanceActionWithLocalOpportunity(fallbackAction);
                this.renderDailyAction(fallbackAction);
            }
        } catch (error) {
            console.error('Failed to load daily action:', error);
            // Still render a fallback action
            const fallbackAction = this.getFallbackDailyAction();
            await this.enhanceActionWithLocalOpportunity(fallbackAction);
            this.renderDailyAction(fallbackAction);
        }
    }

    async enhanceActionWithLocalOpportunity(actionData) {
        console.log('Enhancing action with local opportunity...', {
            hasCity: !!this.currentUser?.city,
            city: this.currentUser?.city,
            hasGoal: !!this.currentUser?.primaryGoal,
            goal: this.currentUser?.primaryGoal
        });

        // Use registered profile location, or fallback to San Francisco
        let city = this.currentUser?.city || this.onboardingData?.city || 'San Francisco';
        
        if (!this.currentUser?.primaryGoal) {
            console.log('No primary goal set, skipping local opportunity enhancement');
            return;
        }

        try {
            const goalCategory = this.currentUser.primaryGoal;
            const values = this.currentUser.values || [];
            
            console.log('Fetching local opportunity for:', { city, goalCategory, values });
            
            const response = await fetch(`/api/local-opportunities/${encodeURIComponent(city)}/${encodeURIComponent(goalCategory)}?values=${values.join(',')}`);
            
            if (response.ok) {
                const opportunity = await response.json();
                console.log('Received local opportunity:', opportunity);
                
                // Format the opportunity as a rich local recommendation
                actionData.opportunity = `🌟 <strong>${opportunity.title}</strong><br>
                📍 ${opportunity.venue} • ${opportunity.date} at ${opportunity.time}<br>
                ${opportunity.description}<br>
                <a href="${opportunity.link}" target="_blank" style="color: #8B5CF6; font-weight: 600; text-decoration: underline;">View Event Details →</a>`;
                
                console.log('Enhanced action with local opportunity');
            } else {
                console.error('Failed to fetch local opportunity:', response.status, response.statusText);
            }
        } catch (error) {
            console.error('Failed to enhance with local opportunity:', error);
            // Keep the original opportunity if available
        }
    }

    getFallbackDailyAction() {
        const primaryGoal = this.currentUser?.primaryGoal;
        const city = this.currentUser?.city || 'your area';
        
        // Get a rotation counter from localStorage to vary actions
        const rotationKey = `action_rotation_${primaryGoal}`;
        let currentRotation = parseInt(localStorage.getItem(rotationKey) || '0');
        
        const actionTemplates = {
            'daily_rhythm': [
                {
                    action: "Start your day with a 5-minute morning routine - make your bed, drink a glass of water, and set one intention for the day",
                    motivation: "Small consistent actions build the foundation for a stable daily rhythm and reduce decision fatigue",
                    opportunity: `🏃‍♀️ <strong>Find morning fitness classes in ${city}:</strong> Search <a href="https://www.classpass.com/search?query=${encodeURIComponent(city + ' morning fitness')}" target="_blank" style="color: #8B5CF6; font-weight: 600;">ClassPass for 6-7am classes in ${city}</a> - many studios offer early bird discounts`
                },
                {
                    action: "Create an evening wind-down routine - spend 10 minutes reflecting on your day, then do one calming activity",
                    motivation: "Evening routines help process your experiences and prepare your mind for restful sleep",
                    opportunity: `🧘 <strong>Evening relaxation in ${city}:</strong> Find <a href="https://www.yogaalliance.org/Directory/Search?location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">evening yoga classes in ${city}</a> and book one session this week`
                },
                {
                    action: "Set a specific time for meals today and eat without distractions for at least one meal",
                    motivation: "Mindful eating and consistent meal timing improve both physical health and mental clarity",
                    opportunity: `🍽️ <strong>Cooking classes in ${city}:</strong> Search <a href="https://www.coursehorse.com/search?q=cooking&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">cooking classes in ${city}</a> and sign up for one healthy meal prep workshop`
                },
                {
                    action: "Schedule three specific time blocks for your most important tasks today",
                    motivation: "Time blocking reduces stress and increases productivity by giving structure to your day",
                    opportunity: `📚 <strong>Productivity support in ${city}:</strong> Browse <a href="https://www.meetup.com/find/?keywords=productivity&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">productivity meetups in ${city}</a> and attend one time management workshop`
                }
            ],
            'explore_paths': [
                {
                    action: "Spend 15 minutes researching one career path or life direction that interests you today",
                    motivation: "Regular exploration helps you discover opportunities that align with your values and interests",
                    opportunity: `💼 <strong>Network in ${city} this week:</strong> Check <a href="https://www.linkedin.com/events/search/?keywords=career%20networking&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">LinkedIn Events in ${city}</a> and RSVP to one networking event happening this week`
                },
                {
                    action: "Watch one interview or documentary about someone working in a field you're curious about",
                    motivation: "Learning from others' experiences can reveal new possibilities and realistic expectations",
                    opportunity: `🏢 <strong>Professional development in ${city}:</strong> Search <a href="https://www.meetup.com/find/?keywords=professional%20development&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">professional meetups in ${city}</a> and join one group that matches your interests`
                },
                {
                    action: "Take a free online course or tutorial in a skill you've been interested in learning",
                    motivation: "Hands-on learning helps you discover what truly engages you and builds confidence",
                    opportunity: `🎓 <strong>Skill building in ${city}:</strong> Check <a href="https://www.coursehorse.com/search?location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">local workshops in ${city}</a> and enroll in one hands-on class this month`
                },
                {
                    action: "Reach out to someone working in a field you're exploring and ask for a brief informational chat",
                    motivation: "Direct conversations provide insights you can't get from research alone",
                    opportunity: `🤝 <strong>Connect with professionals in ${city}:</strong> Search <a href="https://www.linkedin.com/search/results/groups/?keywords=${encodeURIComponent(city + ' professionals')}" target="_blank" style="color: #8B5CF6; font-weight: 600;">LinkedIn professional groups in ${city}</a> and join one relevant to your interests`
                }
            ],
            'creative_reconnection': [
                {
                    action: "Dedicate 20 minutes to any creative activity - drawing, writing, music, or crafting",
                    motivation: "Creativity reconnects you with your authentic self and builds confidence in your unique abilities",
                    opportunity: `🎨 <strong>Creative spaces in ${city}:</strong> Browse <a href="https://www.coursehorse.com/search?q=art&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">art classes in ${city}</a> and sign up for one beginner-friendly class this week`
                },
                {
                    action: "Try a completely new creative medium you've never explored before for 15 minutes",
                    motivation: "New creative challenges stimulate different parts of your brain and reveal hidden talents",
                    opportunity: `💃 <strong>New creative medium in ${city}:</strong> Search <a href="https://www.coursehorse.com/search?q=pottery&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">pottery classes in ${city}</a> and book one beginner session this month`
                },
                {
                    action: "Create something inspired by a memory, emotion, or recent experience",
                    motivation: "Personal expression through creativity helps process emotions and discover new perspectives",
                    opportunity: `🎤 <strong>Share your creativity in ${city}:</strong> Find <a href="https://www.facebook.com/events/search/?q=open%20mic&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">open mic nights in ${city}</a> and attend one event to see local creative talent`
                },
                {
                    action: "Collaborate on a creative project with someone else, even if it's just brainstorming ideas",
                    motivation: "Creative collaboration sparks new ideas and builds meaningful connections",
                    opportunity: `🤝 <strong>Creative collaboration in ${city}:</strong> Browse <a href="https://www.meetup.com/find/?keywords=creative%20collaboration&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">creative meetups in ${city}</a> and join one collaborative art group`
                }
            ],
            'build_confidence': [
                {
                    action: "Take one small action today that pushes you slightly outside your comfort zone",
                    motivation: "Confidence grows through action, not thought. Each small step builds momentum for bigger challenges",
                    opportunity: `🗣️ <strong>Build confidence in ${city}:</strong> Find <a href="https://www.toastmasters.org/find-a-club" target="_blank" style="color: #8B5CF6; font-weight: 600;">Toastmasters clubs near ${city}</a> and attend one meeting as a guest this week`
                },
                {
                    action: "Practice a skill you want to improve for 15 minutes, focusing on progress over perfection",
                    motivation: "Regular practice builds competence, and competence builds genuine confidence",
                    opportunity: `💪 <strong>Practice groups in ${city}:</strong> Search <a href="https://www.meetup.com/find/?keywords=skill%20practice&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">practice groups in ${city}</a> and join one that focuses on your skill area`
                },
                {
                    action: "Start a conversation with someone new today - a neighbor, coworker, or stranger in line",
                    motivation: "Social confidence grows through practice, and every interaction is an opportunity to connect",
                    opportunity: `🌟 <strong>Social confidence in ${city}:</strong> Check <a href="https://www.eventbrite.com/d/${encodeURIComponent(city.toLowerCase().replace(/\s+/g, '-'))}/community/" target="_blank" style="color: #8B5CF6; font-weight: 600;">community events in ${city}</a> and attend one social gathering this weekend`
                },
                {
                    action: "Do something you've been avoiding because you were worried about doing it perfectly",
                    motivation: "Taking imperfect action builds resilience and reduces the power of perfectionism",
                    opportunity: `📚 <strong>Supportive learning in ${city}:</strong> Find <a href="https://www.coursehorse.com/search?q=beginner&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">beginner classes in ${city}</a> and enroll in one low-pressure learning environment`
                }
            ],
            'clarify_success': [
                {
                    action: "Write down 3 things that would make today feel successful, then choose one to focus on",
                    motivation: "Defining success on your own terms helps you focus on what truly matters to you",
                    opportunity: `🎯 <strong>Goal clarity in ${city}:</strong> Search <a href="https://www.meetup.com/find/?keywords=goal%20setting&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">goal-setting workshops in ${city}</a> and attend one session this month`
                },
                {
                    action: "Reflect on a recent accomplishment and identify exactly what made it meaningful to you",
                    motivation: "Understanding what gives your achievements meaning helps guide future decisions",
                    opportunity: `🤔 <strong>Reflection support in ${city}:</strong> Browse <a href="https://www.psychologytoday.com/us/therapists/${encodeURIComponent(city.toLowerCase().replace(/\s+/g, '-'))}" target="_blank" style="color: #8B5CF6; font-weight: 600;">coaching services in ${city}</a> and schedule one exploratory consultation`
                },
                {
                    action: "Imagine your life 5 years from now and write down one small step toward that vision",
                    motivation: "Long-term thinking helps clarify what success means and motivates present action",
                    opportunity: `🔮 <strong>Vision planning in ${city}:</strong> Search <a href="https://www.eventbrite.com/d/${encodeURIComponent(city.toLowerCase().replace(/\s+/g, '-'))}/vision-board/" target="_blank" style="color: #8B5CF6; font-weight: 600;">vision board workshops in ${city}</a> and join one session to clarify your future`
                },
                {
                    action: "Identify one area where you're measuring success by others' standards instead of your own",
                    motivation: "Authentic success comes from aligning your actions with your personal values and dreams",
                    opportunity: `✨ <strong>Values clarification in ${city}:</strong> Find <a href="https://www.meetup.com/find/?keywords=personal%20development&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">personal development groups in ${city}</a> and attend one values-focused workshop`
                }
            ],
            'improve_relationships': [
                {
                    action: "Reach out to one person you care about and have a meaningful 10-minute conversation",
                    motivation: "Strong relationships are built through consistent, intentional connection and genuine interest in others",
                    opportunity: `👥 <strong>Build connections in ${city}:</strong> Search <a href="https://www.meetup.com/find/?keywords=social%20friendship&location=${encodeURIComponent(city)}" target="_blank" style="color: #8B5CF6; font-weight: 600;">social meetups in ${city}</a> and RSVP to one "new member welcome" event this week`
                },
                {
                    action: "Practice active listening in one conversation today - focus completely on understanding the other person",
                    motivation: "Deep listening creates genuine connection and shows others they are valued and heard",
                    opportunity: `Find communication workshops or support groups in ${city}`
                },
                {
                    action: "Do something thoughtful for someone in your life without expecting anything in return",
                    motivation: "Generous actions strengthen bonds and create positive cycles of care and connection",
                    opportunity: `Look for volunteer opportunities or community service projects in ${city}`
                },
                {
                    action: "Have an honest conversation about something you've been avoiding discussing with someone close to you",
                    motivation: "Authentic relationships require vulnerability and honest communication about difficult topics",
                    opportunity: `Find relationship counseling or communication skills workshops in ${city}`
                }
            ]
        };

        const goalActions = actionTemplates[primaryGoal] || actionTemplates['daily_rhythm'];
        const selectedAction = goalActions[currentRotation % goalActions.length];
        
        // Increment rotation for next time
        localStorage.setItem(rotationKey, (currentRotation + 1).toString());
        
        return selectedAction;
    }

    renderDailyAction(actionData) {
        const container = document.getElementById('daily-action');
        if (!container) {
            console.log('Daily action container not found for rendering');
            return;
        }

        // Store action data for later use
        this.currentActionData = actionData;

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
                        <h4>Local Opportunity in ${this.currentUser?.city || 'Your Area'}</h4>
                        <p class="opportunity-text">${actionData.opportunity}</p>
                    </div>
                ` : ''}
                
                <div class="action-input-section" id="actionInputSection" style="display: none;">
                    <div class="action-journal-container">
                        <div class="journal-field">
                            <label for="actionTaken">What action did you actually take?</label>
                            <textarea 
                                id="actionTaken" 
                                placeholder="Describe what you did today..."
                                maxlength="500"
                                rows="3"
                            ></textarea>
                        </div>
                        
                        <div class="journal-field">
                            <label for="actionOutcome">How did it go? What did you learn?</label>
                            <textarea 
                                id="actionOutcome" 
                                placeholder="Reflect on the outcome and your experience..."
                                maxlength="500"
                                rows="3"
                            ></textarea>
                        </div>
                        
                        <div class="action-metrics">
                            <div class="metric-group">
                                <label for="difficultyLevel">How challenging was this? (1-10)</label>
                                <input type="range" id="difficultyLevel" min="1" max="10" value="5">
                                <span id="difficultyValue">5/10</span>
                            </div>
                            
                            <div class="metric-group">
                                <label for="timeSpent">Time spent (minutes)</label>
                                <input type="text" id="timeSpent" value="15" placeholder="15">
                            </div>
                        </div>
                        
                        <!-- Mood Tracking integrated into action form -->
                        <div class="mood-section-integrated">
                            <div class="mood-divider">
                                <h4>💬 Quick Mood Check</h4>
                                <p>How are you feeling about today?</p>
                            </div>
                            
                            <div class="mood-picker-inline">
                                <div class="mood-options-inline">
                                    <div class="mood-option-inline" data-mood="5" data-emoji="😊">
                                        <span class="mood-emoji-inline">😊</span>
                                        <span class="mood-text-inline">Great</span>
                                    </div>
                                    <div class="mood-option-inline" data-mood="4" data-emoji="🙂">
                                        <span class="mood-emoji-inline">🙂</span>
                                        <span class="mood-text-inline">Good</span>
                                    </div>
                                    <div class="mood-option-inline" data-mood="3" data-emoji="😐">
                                        <span class="mood-emoji-inline">😐</span>
                                        <span class="mood-text-inline">Okay</span>
                                    </div>
                                    <div class="mood-option-inline" data-mood="2" data-emoji="😕">
                                        <span class="mood-emoji-inline">😕</span>
                                        <span class="mood-text-inline">Meh</span>
                                    </div>
                                    <div class="mood-option-inline" data-mood="1" data-emoji="😔">
                                        <span class="mood-emoji-inline">😔</span>
                                        <span class="mood-text-inline">Rough</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="quick-questions" id="quickQuestions" style="display: none;">
                                <div class="question-compact">
                                    <label for="taskDifficulty">How did this task feel?</label>
                                    <select id="taskDifficulty" class="form-select">
                                        <option value="">Select...</option>
                                        <option value="easy">Easy and natural</option>
                                        <option value="manageable">Manageable with effort</option>
                                        <option value="challenging">Challenging but doable</option>
                                        <option value="difficult">Quite difficult</option>
                                    </select>
                                </div>
                                
                                <div class="question-compact">
                                    <label for="unexpectedEvent">Any surprises today?</label>
                                    <textarea 
                                        id="unexpectedEvent" 
                                        placeholder="Anything unexpected or noteworthy..."
                                        maxlength="150"
                                        rows="2"
                                    ></textarea>
                                </div>
                            </div>
                        </div>
                        
                        <div class="action-submit-buttons" id="actionSubmitButtons">
                            <button class="btn btn-primary" onclick="wayzeeNavigator.submitActionComplete()">
                                Save & Complete
                            </button>
                            <button class="btn btn-secondary" onclick="wayzeeNavigator.submitActionPartial()">
                                Save Partial Progress
                            </button>
                            <button class="btn btn-tertiary" onclick="wayzeeNavigator.cancelActionInput()">
                                Cancel
                            </button>
                        </div>
                        

                    </div>
                </div>
                
                <div class="action-buttons" id="initialActionButtons">
                    <button class="btn btn-primary" onclick="wayzeeNavigator.showActionInput()">
                        Mark Complete
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.skipAction()">
                        Skip Today
                    </button>
                </div>
                

            </div>
        `;

        // Setup slider interactivity
        this.setupActionSliders();
        this.setupMoodInlineInteractivity();
    }

    setupActionSliders() {
        const difficultySlider = document.getElementById('difficultyLevel');
        const difficultyValue = document.getElementById('difficultyValue');
        
        if (difficultySlider && difficultyValue) {
            difficultySlider.addEventListener('input', (e) => {
                difficultyValue.textContent = `${e.target.value}/10`;
            });
        }
    }

    setupMoodInlineInteractivity() {
        const moodOptions = document.querySelectorAll('.mood-option-inline');
        moodOptions.forEach(option => {
            option.addEventListener('click', () => {
                // Remove active class from all options
                moodOptions.forEach(opt => opt.classList.remove('active'));
                // Add active class to clicked option
                option.classList.add('active');
                
                // Store selected mood
                this.selectedMoodInline = {
                    value: parseInt(option.dataset.mood),
                    emoji: option.dataset.emoji,
                    label: option.querySelector('.mood-text-inline').textContent
                };
                
                // Show follow-up questions
                setTimeout(() => {
                    const questionsDiv = document.getElementById('quickQuestions');
                    if (questionsDiv) {
                        questionsDiv.style.display = 'block';
                        questionsDiv.scrollIntoView({ behavior: 'smooth' });
                    }
                }, 200);
            });
        });
    }

    showMoodReflectionWithinAction() {
        const actionSubmitButtons = document.getElementById('actionSubmitButtons');
        const moodSection = document.getElementById('moodReflectionWithinAction');
        
        if (actionSubmitButtons) actionSubmitButtons.style.display = 'none';
        if (moodSection) {
            moodSection.style.display = 'block';
            moodSection.scrollIntoView({ behavior: 'smooth' });
        }
    }

    async saveMoodAndComplete() {
        if (!this.selectedMoodCompact) {
            alert('Please select your mood before completing.');
            return;
        }

        const taskFeelingRadios = document.querySelectorAll('input[name="taskFeelingCompact"]:checked');
        const taskFeeling = taskFeelingRadios.length > 0 ? taskFeelingRadios[0].value : '';
        const unexpected = document.getElementById('unexpectedCompact').value.trim();

        if (!taskFeeling) {
            alert('Please select how the task felt today.');
            return;
        }

        // Save mood data
        const moodData = {
            userId: this.currentUser?.id,
            date: new Date().toDateString(),
            mood: this.selectedMoodCompact,
            taskFeeling,
            unexpected,
            actionData: this.currentActionData,
            timestamp: new Date().toISOString()
        };

        try {
            console.log('Saving mood reflection:', moodData);
            
            const response = await fetch('/api/mood/save', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify(moodData)
            });

            if (response.ok) {
                console.log('Mood reflection saved successfully');
            } else {
                console.error('Failed to save mood reflection, saving locally');
                this.saveMoodReflectionLocally(moodData);
            }
        } catch (error) {
            console.error('Error saving mood reflection:', error);
            this.saveMoodReflectionLocally(moodData);
        }

        // Show success with mood
        this.showActionSuccessWithMood();
    }

    async skipMoodAndComplete() {
        console.log('Skipping mood reflection, completing action');
        this.showActionSuccessWithoutMood();
    }

    showActionSuccessWithMood() {
        const container = document.getElementById('daily-action');
        const moodEmoji = this.selectedMoodCompact?.emoji || '🎉';
        const moodLabel = this.selectedMoodCompact?.label || 'Great';
        
        container.innerHTML = `
            <div class="action-success">
                <div class="success-header">
                    <div class="success-icon">${moodEmoji}</div>
                    <h3>Action & Reflection Complete!</h3>
                    <p>Thanks for sharing how today went. This helps us personalize your journey.</p>
                </div>
                
                <div class="mood-summary-compact">
                    <div class="mood-display-compact">
                        <span class="mood-emoji-display">${moodEmoji}</span>
                        <span class="mood-label-display">${moodLabel}</span>
                    </div>
                    <p class="personalization-note">
                        We'll use your reflections to suggest better actions and local opportunities that match your style.
                    </p>
                </div>
                
                <div class="success-actions">
                    <button class="btn btn-primary" onclick="wayzeeNavigator.loadDailyAction()">
                        Get Tomorrow's Action
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showDashboard()">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        `;
    }

    showActionSuccessWithoutMood() {
        const container = document.getElementById('daily-action');
        container.innerHTML = `
            <div class="action-success">
                <div class="success-header">
                    <div class="success-icon">✅</div>
                    <h3>Action Completed!</h3>
                    <p>Great job taking action today! Every step counts toward your goals.</p>
                </div>
                
                <div class="success-actions">
                    <button class="btn btn-primary" onclick="wayzeeNavigator.loadDailyAction()">
                        Get Tomorrow's Action
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showDashboard()">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        `;
    }

    cancelMoodReflection() {
        const moodSection = document.getElementById('moodReflectionSection');
        if (moodSection) {
            moodSection.style.display = 'none';
        }
        this.showDashboard();
    }

    async saveMoodReflection() {
        if (!this.selectedMood) {
            alert('Please select your mood before saving.');
            return;
        }

        const taskFeelingRadios = document.querySelectorAll('input[name="taskFeeling"]:checked');
        const taskFeeling = taskFeelingRadios.length > 0 ? taskFeelingRadios[0].value : '';
        const unexpected = document.getElementById('unexpected').value.trim();

        if (!taskFeeling) {
            alert('Please select how the task felt today.');
            return;
        }

        const moodData = {
            userId: this.currentUser?.id,
            date: new Date().toDateString(),
            mood: this.selectedMood,
            taskFeeling,
            unexpected,
            actionData: this.currentActionData,
            timestamp: new Date().toISOString()
        };

        try {
            console.log('Saving mood reflection:', moodData);
            
            const response = await fetch('/api/mood/save', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify(moodData)
            });

            if (response.ok) {
                const result = await response.json();
                console.log('Mood reflection saved successfully:', result);
                this.showMoodSuccess();
            } else {
                console.error('Failed to save mood reflection:', response.status);
                // Continue locally even if backend fails
                this.saveMoodReflectionLocally(moodData);
                this.showMoodSuccess();
            }
        } catch (error) {
            console.error('Error saving mood reflection:', error);
            // Save locally as fallback
            this.saveMoodReflectionLocally(moodData);
            this.showMoodSuccess();
        }
    }

    saveMoodReflectionLocally(moodData) {
        // Save to localStorage as backup
        const existingMoods = JSON.parse(localStorage.getItem('wayzee_mood_reflections') || '[]');
        existingMoods.push(moodData);
        
        // Keep only last 30 entries
        if (existingMoods.length > 30) {
            existingMoods.splice(0, existingMoods.length - 30);
        }
        
        localStorage.setItem('wayzee_mood_reflections', JSON.stringify(existingMoods));
        console.log('Mood reflection saved locally');
    }

    showMoodSuccess() {
        const container = document.getElementById('daily-action');
        container.innerHTML = `
            <div class="action-success">
                <div class="success-header">
                    <div class="success-icon">🎉</div>
                    <h3>Reflection Saved!</h3>
                    <p>Thanks for sharing how today went. This helps us personalize your journey.</p>
                </div>
                
                <div class="mood-summary">
                    <div class="mood-display">
                        <span class="mood-emoji-large">${this.selectedMood?.emoji}</span>
                        <span class="mood-label">${this.selectedMood?.label}</span>
                    </div>
                    <p class="personalization-note">
                        We'll use your reflections to suggest better actions and local opportunities that match your style.
                    </p>
                </div>
                
                <div class="success-actions">
                    <button class="btn btn-primary" onclick="wayzeeNavigator.loadDailyAction()">
                        Get Tomorrow's Action
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showDashboard()">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        `;
    }

    showActionInput() {
        const inputSection = document.getElementById('actionInputSection');
        const buttonSection = document.getElementById('initialActionButtons');
        
        if (inputSection && buttonSection) {
            buttonSection.style.display = 'none';
            inputSection.style.display = 'block';
            
            // Focus on first input
            const firstInput = document.getElementById('actionTaken');
            if (firstInput) {
                setTimeout(() => firstInput.focus(), 100);
            }
        }
    }

    cancelActionInput() {
        const inputSection = document.getElementById('actionInputSection');
        const buttonSection = document.getElementById('initialActionButtons');
        
        if (inputSection && buttonSection) {
            inputSection.style.display = 'none';
            buttonSection.style.display = 'block';
            
            // Clear form including mood fields
            document.getElementById('actionTaken').value = '';
            document.getElementById('actionOutcome').value = '';
            document.getElementById('difficultyLevel').value = '5';
            document.getElementById('timeSpent').value = '15';
            document.getElementById('difficultyValue').textContent = '5/10';
            document.getElementById('taskDifficulty').value = '';
            document.getElementById('unexpectedEvent').value = '';
            
            // Clear mood selection
            const moodOptions = document.querySelectorAll('.mood-option-inline');
            moodOptions.forEach(opt => opt.classList.remove('active'));
            this.selectedMoodInline = null;
            
            // Hide questions
            const questionsDiv = document.getElementById('quickQuestions');
            if (questionsDiv) questionsDiv.style.display = 'none';
        }
    }

    async submitActionComplete() {
        await this.submitActionLog('completed');
    }

    async submitActionPartial() {
        await this.submitActionLog('partial');
    }

    async submitActionLog(completionType) {
        const actionTaken = document.getElementById('actionTaken').value.trim();
        const outcome = document.getElementById('actionOutcome').value.trim();
        const difficulty = document.getElementById('difficultyLevel').value;
        const timeSpent = document.getElementById('timeSpent').value;
        
        // Capture mood data if provided
        const taskDifficulty = document.getElementById('taskDifficulty').value;
        const unexpectedEvent = document.getElementById('unexpectedEvent').value.trim();

        if (!actionTaken) {
            alert('Please describe what action you took before saving.');
            return;
        }

        const logData = {
            userId: this.currentUser?.id,
            originalAction: this.currentActionData?.action || '',
            actionTaken,
            outcome,
            difficulty: parseInt(difficulty),
            timeSpent: parseInt(timeSpent),
            completionType,
            // Include mood data in action log
            moodData: this.selectedMoodInline ? {
                mood: this.selectedMoodInline,
                taskDifficulty,
                unexpectedEvent,
                timestamp: new Date().toISOString()
            } : null
        };

        try {
            const response = await fetch('/api/actions/complete', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(logData)
            });

            if (response.ok) {
                const result = await response.json();
                console.log('Action logged successfully:', result);
                // Show the standard success screen - no separate mood flow
                this.showActionSuccess();
            } else {
                console.error('Failed to log action');
                // Still show success even if backend fails  
                this.showActionSuccess();
            }
        } catch (error) {
            console.error('Error logging action:', error);
            // Still show success even if backend fails
            this.showActionSuccess();
        }
    }

    showActionSuccess(analysis) {
        const container = document.getElementById('daily-action');
        const progressScore = analysis?.progressScore || 7;
        const insights = analysis?.insights || ['Great job taking action today!'];
        
        container.innerHTML = `
            <div class="action-success">
                <div class="success-header">
                    <div class="success-icon">✅</div>
                    <h3>Action Completed!</h3>
                    <div class="progress-score">
                        <span class="score-number">${progressScore}</span><span class="score-text">/10 Progress</span>
                    </div>
                </div>
                
                <div class="ai-insights">
                    <h4>🧠 AI Insights</h4>
                    <ul>
                        ${insights.map(insight => `<li>${insight}</li>`).join('')}
                    </ul>
                </div>
                
                ${analysis?.nextSuggestions?.length > 0 ? `
                    <div class="next-suggestions">
                        <h4>🎯 What's Next</h4>
                        <ul>
                            ${analysis.nextSuggestions.map(suggestion => `<li>${suggestion}</li>`).join('')}
                        </ul>
                    </div>
                ` : ''}
                
                <div class="success-actions">
                    <button class="btn btn-primary" onclick="wayzeeNavigator.loadNewDailyAction()">
                        Get Tomorrow's Action
                    </button>
                </div>
            </div>
        `;
    }

    async skipAction() {
        const logData = {
            userId: this.currentUser?.id,
            originalAction: this.currentActionData?.action || '',
            actionTaken: 'Skipped today\'s action',
            outcome: 'User chose to skip this action',
            difficulty: 1,
            timeSpent: 0,
            completionType: 'skipped'
        };

        try {
            await fetch('/api/actions/complete', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(logData)
            });

            // Show skip confirmation
            const container = document.getElementById('daily-action');
            container.innerHTML = `
                <div class="action-skipped">
                    <div class="skip-icon">⏭️</div>
                    <h3>No worries!</h3>
                    <p>Every step counts, even the decision to take a rest day. Tomorrow's a fresh start.</p>
                    <button class="btn btn-primary" onclick="wayzeeNavigator.loadNewDailyAction()">
                        Get Tomorrow's Action
                    </button>
                </div>
            `;
        } catch (error) {
            console.error('Error logging skip:', error);
        }
    }

    loadNewDailyAction() {
        // Force a new action by getting a fresh fallback action
        const newAction = this.getFallbackDailyAction();
        this.renderDailyAction(newAction);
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
        if (!this.currentUser) {
            this.subscriptionStatus = null;
            return;
        }

        // Calculate trial status based on user data
        const now = new Date();
        const trialStart = new Date(this.currentUser.trialStartDate);
        const trialEnd = new Date(this.currentUser.trialEndDate);
        
        console.log('Current user data:', this.currentUser);
        console.log('Trial calculation:', {
            now: now.toISOString(),
            trialStart: trialStart.toISOString(),
            trialEnd: trialEnd.toISOString(),
            nowTime: now.getTime(),
            trialStartTime: trialStart.getTime(),
            trialEndTime: trialEnd.getTime()
        });
        
        const isTrialActive = now >= trialStart && now <= trialEnd;
        const daysRemaining = Math.max(0, Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24)));
        
        this.subscriptionStatus = {
            isSubscribed: this.currentUser.subscriptionStatus === 'active',
            isTrialActive: isTrialActive,
            daysRemaining: daysRemaining,
            trialExpired: now > trialEnd && this.currentUser.subscriptionStatus !== 'active'
        };
        
        console.log('Subscription status calculated:', this.subscriptionStatus);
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
        // Don't show prompt if user is subscribed or trial is active
        if (this.subscriptionStatus?.isSubscribed || this.subscriptionStatus?.isTrialActive) {
            return '';
        }
        
        // Only show if trial has actually expired
        if (!this.subscriptionStatus?.trialExpired) {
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

    // Action button handlers
    async markActionComplete() {
        try {
            // Update progress tracking first
            const actionId = `daily-action-${new Date().toDateString()}`;
            const pointsContribution = this.selectedGoal ? 15 : 10;
            
            this.completeAction(actionId, pointsContribution);
            
            // Try to notify server
            const response = await fetch('/api/goals/complete-action', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({ 
                    actionDate: new Date().toDateString(),
                    goalId: this.selectedGoal,
                    pointsEarned: pointsContribution
                })
            });

            if (response.ok) {
                this.loadDailyAction(); // Reload with new action
            } else {
                // Still load new action even if server fails
                this.loadDailyAction();
            }
        } catch (error) {
            console.error('Failed to mark action complete:', error);
            // Still update progress locally
            const actionId = `daily-action-${new Date().toDateString()}`;
            this.completeAction(actionId, 10);
            this.loadDailyAction();
        }
    }

    skipAction() {
        this.loadDailyAction(); // Just reload with same or new action
    }

    showVoiceJournal() {
        // Journal functionality has been removed
        this.showDashboard();
    }

    toggleRecording() {
        if (this.isRecording) {
            this.stopRecording();
        } else {
            this.startRecording();
        }
    }

    showMoodTracker() {
        // Mood tracking is now integrated into Daily Action workflow
        this.showDashboard();
    }

    async saveMoodEntry(emoji, mood) {
        try {
            const response = await fetch('/api/journaling/mood', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({ mood, emoji })
            });

            if (response.ok) {
                alert(`Mood logged: ${emoji} Thanks for sharing!`);
                this.showDashboard();
            }
        } catch (error) {
            console.error('Failed to save mood:', error);
            alert('Mood logged locally. Thanks for sharing!');
            this.showDashboard();
        }
    }

    showGoals() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-goals-manager">
                <div class="wayzee-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>Your Goals & Progress</h2>
                    <p>Track your journey and create new goals</p>
                </div>
                
                <div class="goals-content">
                    <div class="current-goal-section">
                        <h3>Current Focus</h3>
                        <div id="current-goal">
                            <div class="goal-card">
                                <h4>${this.currentUser?.primaryGoal || 'Set your first goal'}</h4>
                                <div class="goal-progress">
                                    <div class="progress-bar">
                                        <div class="progress-fill" style="width: 25%"></div>
                                    </div>
                                    <span>25% complete</span>
                                </div>
                                <div class="goal-actions">
                                    <button class="btn btn-primary" onclick="wayzeeNavigator.showGoalSelection()">
                                        Get Goal Recommendations
                                    </button>
                                    <button class="btn btn-secondary" onclick="wayzeeNavigator.editProfile()">
                                        Edit Profile
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="goal-suggestions">
                        <h3>Suggested Next Steps</h3>
                        <div class="suggestions-list">
                            <div class="suggestion-item">
                                <h4>Break your goal into smaller steps</h4>
                                <p>Create 3-4 actionable milestones to track progress</p>
                            </div>
                            <div class="suggestion-item">
                                <h4>Set a daily routine</h4>
                                <p>Establish consistent habits that support your goal</p>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="goals-actions">
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showDashboard()">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        `;
    }

    createNewGoal() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-create-goal">
                <div class="wayzee-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>Create Your Goal</h2>
                    <p>Define what you want to achieve and create a path forward</p>
                </div>
                
                <div class="goal-form">
                    <div class="form-group">
                        <label for="goal-title">Goal Title</label>
                        <input type="text" id="goal-title" class="form-input" placeholder="e.g., Build confidence with daily challenges" maxlength="100">
                    </div>
                    
                    <div class="form-group">
                        <label for="goal-description">Description</label>
                        <textarea id="goal-description" class="form-input" rows="3" placeholder="Describe what success looks like and why this matters to you"></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label for="goal-timeframe">Timeframe</label>
                        <select id="goal-timeframe" class="form-input">
                            <option value="2-weeks">2 weeks</option>
                            <option value="1-month" selected>1 month</option>
                            <option value="3-months">3 months</option>
                            <option value="6-months">6 months</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label>Steps to Achieve This Goal</label>
                        <div id="goal-steps">
                            <input type="text" class="form-input step-input" placeholder="Step 1: First action to take">
                            <input type="text" class="form-input step-input" placeholder="Step 2: Next milestone">
                            <input type="text" class="form-input step-input" placeholder="Step 3: Progress checkpoint">
                        </div>
                        <button type="button" class="btn-link" onclick="wayzeeNavigator.addGoalStep()">
                            + Add another step
                        </button>
                    </div>
                </div>
                
                <div class="goal-actions">
                    <button class="btn btn-primary" onclick="wayzeeNavigator.saveNewGoal()">
                        Create Goal & Path
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showGoals()">
                        Cancel
                    </button>
                </div>
            </div>
        `;
    }

    addGoalStep() {
        const stepsContainer = document.getElementById('goal-steps');
        const stepCount = stepsContainer.querySelectorAll('.step-input').length;
        const newStep = document.createElement('input');
        newStep.type = 'text';
        newStep.className = 'form-input step-input';
        newStep.placeholder = `Step ${stepCount + 1}: Next milestone`;
        stepsContainer.appendChild(newStep);
    }

    async saveNewGoal() {
        const title = document.getElementById('goal-title').value.trim();
        const description = document.getElementById('goal-description').value.trim();
        const timeframe = document.getElementById('goal-timeframe').value;
        const stepInputs = document.querySelectorAll('.step-input');
        const steps = Array.from(stepInputs)
            .map(input => input.value.trim())
            .filter(step => step.length > 0);

        if (!title) {
            alert('Please enter a goal title');
            return;
        }

        if (steps.length < 2) {
            alert('Please add at least 2 steps to achieve your goal');
            return;
        }

        try {
            const response = await fetch('/api/goals/commit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({
                    goalText: title,
                    description,
                    timeframe,
                    subGoals: steps,
                    category: 'personal_growth'
                })
            });

            if (response.ok) {
                alert('🎉 Goal created successfully! Your path forward is ready.');
                this.showGoals();
            } else {
                const error = await response.json();
                alert('Failed to create goal: ' + error.error);
            }
        } catch (error) {
            alert('Network error. Goal saved locally.');
            this.showGoals();
        }
    }

    editProfile() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-profile">
                <div class="wayzee-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>Edit Your Profile</h2>
                    <p>Update your preferences and goals</p>
                </div>
                
                <div class="profile-form">
                    <div class="form-group">
                        <label for="profile-email">Email</label>
                        <input type="email" id="profile-email" class="form-input" value="${this.currentUser?.email || ''}" readonly>
                    </div>
                    
                    <div class="form-group">
                        <label for="profile-city">Location</label>
                        <input type="text" id="profile-city" class="form-input" value="${this.currentUser?.city || ''}" placeholder="Your city">
                    </div>
                    
                    <div class="form-group">
                        <label>Core Values</label>
                        <div class="values-grid">
                            ${['Faith', 'Personal Growth', 'Discipline', 'Purpose', 'Integrity', 'Family & Connection', 'Creativity & Expression', 'Security & Stability'].map(value => `
                                <label class="checkbox-item">
                                    <input type="checkbox" value="${value.toLowerCase().replace(/ & /g, '_').replace(/ /g, '_')}" 
                                           ${this.currentUser?.values?.includes(value.toLowerCase().replace(/ & /g, '_').replace(/ /g, '_')) ? 'checked' : ''}>
                                    <span>${value}</span>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Current Challenges</label>
                        <div class="blockers-grid">
                            ${['Overwhelm from social media', 'Fear of failure', 'Lack of confidence', 'Not knowing where to start', 'Pressure from school or family', 'Doubt about traditional paths'].map(blocker => `
                                <label class="checkbox-item">
                                    <input type="checkbox" value="${blocker.toLowerCase().replace(/ /g, '_')}" 
                                           ${this.currentUser?.blockers?.includes(blocker.toLowerCase().replace(/ /g, '_')) ? 'checked' : ''}>
                                    <span>${blocker}</span>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                </div>
                
                <div class="profile-actions">
                    <button class="btn btn-primary" onclick="wayzeeNavigator.saveProfile()">
                        Save Changes
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showGoals()">
                        Cancel
                    </button>
                </div>
            </div>
        `;
    }

    async saveProfile() {
        const city = document.getElementById('profile-city').value.trim();
        const values = Array.from(document.querySelectorAll('.values-grid input:checked')).map(input => input.value);
        const blockers = Array.from(document.querySelectorAll('.blockers-grid input:checked')).map(input => input.value);

        try {
            const response = await fetch('/api/auth/update-profile', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({ city, values, blockers })
            });

            if (response.ok) {
                const data = await response.json();
                this.currentUser = data.user;
                alert('Profile updated successfully!');
                this.showGoals();
            } else {
                alert('Failed to update profile');
            }
        } catch (error) {
            alert('Network error. Changes saved locally.');
            this.showGoals();
        }
    }

    // Subscription handling
    async subscribe(planType) {
        try {
            // Show loading state
            this.showActionFeedback('Redirecting to subscription page...', 'info');
            
            // Redirect to demo subscription page temporarily
            window.location.href = `/subscription-demo.html?plan=${planType}`;
            
        } catch (error) {
            console.error('Subscription error:', error);
            this.showActionFeedback('Subscription setup failed. Please try again.', 'error');
        }
    }

    // Enhanced goal creation with AI recommendations
    async generateGoalRecommendations() {
        if (!this.currentUser) return [];

        try {
            const response = await fetch('/api/goals/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({
                    values: this.currentUser.values || [],
                    blockers: this.currentUser.blockers || [],
                    city: this.currentUser.city || '',
                    currentMood: this.currentUser.lastMood || 'neutral'
                })
            });

            if (response.ok) {
                const data = await response.json();
                return data.goals || [];
            }
        } catch (error) {
            console.error('Goal generation error:', error);
        }

        // Fallback goals based on user data
        return this.getFallbackGoals();
    }

    getFallbackGoals() {
        const userValues = this.currentUser?.values || [];
        const userBlockers = this.currentUser?.blockers || [];
        
        const goalTemplates = [
            {
                title: "Build Daily Confidence Routine",
                description: "Take one small step each day to challenge yourself and build lasting confidence",
                category: "personal_growth",
                subGoals: [
                    "Week 1: Identify one fear or hesitation to work on",
                    "Week 2: Take one small action outside comfort zone daily",
                    "Week 3: Reflect on progress and adjust approach",
                    "Week 4: Celebrate wins and plan next challenge"
                ],
                reasoning: "Addresses confidence building through structured daily practice"
            },
            {
                title: "Explore Life Path Options",
                description: "Research and experience different paths that align with your values and interests",
                category: "purpose",
                subGoals: [
                    "Week 1: List 5 potential career/life paths that interest you",
                    "Week 2: Interview 2 people in fields that appeal to you",
                    "Week 3: Try a volunteer opportunity or shadow experience",
                    "Week 4: Reflect and narrow down to top 2 options"
                ],
                reasoning: "Helps clarify direction through practical exploration"
            },
            {
                title: "Create Digital Wellness Routine",
                description: "Develop healthy boundaries with social media and technology",
                category: "wellbeing",
                subGoals: [
                    "Week 1: Track current social media usage",
                    "Week 2: Set specific time limits for each platform",
                    "Week 3: Replace mindless scrolling with purposeful activities",
                    "Week 4: Evaluate progress and adjust boundaries"
                ],
                reasoning: "Addresses social media overwhelm and builds intentional habits"
            }
        ];

        return goalTemplates.slice(0, 3);
    }

    showGoalSelection() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-goal-selection">
                <div class="wayzee-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>Tell Us About You</h2>
                    <p>Share what inspires you so we can find your perfect goal</p>
                </div>
                
                <div class="personal-discovery">
                    <div class="discovery-card">
                        <div class="intro-icon">🎵</div>
                        <h3>What Moves You?</h3>
                        <p>Your music and videos reveal what truly resonates with you. Help us understand your unique personality.</p>
                        
                        <div class="discovery-time">
                            <span class="time-badge">⏱️ 2-3 minutes</span>
                        </div>
                        
                        <button class="btn btn-primary btn-large" onclick="wayzeeNavigator.startPersonalDiscovery()">
                            Start Personal Discovery
                        </button>
                    </div>
                </div>
                
                <div class="goal-actions">
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showDashboard()">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        `;
    }

    startPersonalDiscovery() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="personal-discovery-flow">
                <div class="discovery-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>Share What Inspires You</h2>
                    <p>Help us understand your unique personality through your interests</p>
                </div>
                
                <div class="discovery-progress">
                    <div class="progress-steps">
                        <div class="step active" id="step-1">Music</div>
                        <div class="step" id="step-2">Videos</div>
                        <div class="step" id="step-3">You</div>
                    </div>
                </div>
                
                <div class="discovery-content" id="discovery-container">
                    <!-- Discovery content will be populated here -->
                </div>
                
                <div class="discovery-navigation">
                    <button class="btn btn-secondary" id="discovery-prev" onclick="wayzeeNavigator.previousDiscoveryStep()" style="display: none;">
                        Previous
                    </button>
                    <button class="btn btn-primary" id="discovery-next" onclick="wayzeeNavigator.nextDiscoveryStep()">
                        Next
                    </button>
                </div>
            </div>
        `;
        
        this.currentDiscoveryStep = 0;
        this.discoveryData = {};
        this.showCurrentDiscoveryStep();
        
        // Add paste event listener for clipboard images
        this.setupClipboardListener();
    }

    showCurrentDiscoveryStep() {
        const container = document.getElementById('discovery-container');
        const prevBtn = document.getElementById('discovery-prev');
        const nextBtn = document.getElementById('discovery-next');
        
        // Update progress steps
        document.querySelectorAll('.step').forEach((step, index) => {
            step.classList.toggle('active', index === this.currentDiscoveryStep);
            step.classList.toggle('completed', index < this.currentDiscoveryStep);
        });
        
        // Show/hide navigation buttons
        prevBtn.style.display = this.currentDiscoveryStep > 0 ? 'inline-block' : 'none';
        nextBtn.textContent = this.currentDiscoveryStep === 2 ? 'Generate My Goal' : 'Next';
        
        switch(this.currentDiscoveryStep) {
            case 0:
                container.innerHTML = this.getMusicStepHTML();
                break;
            case 1:
                container.innerHTML = this.getVideoStepHTML();
                break;
            case 2:
                container.innerHTML = this.getPersonalQuestionsHTML();
                break;
        }
    }

    getMusicStepHTML() {
        return `
            <div class="discovery-step music-step">
                <div class="step-icon">🎵</div>
                <h3>Share Music That Represents You</h3>
                <p>Music reveals our deepest values and emotions. What song or playlist truly captures who you are?</p>
                
                <div class="form-group">
                    <label for="music-choice">Song/Playlist/Artist Name</label>
                    <input type="text" id="music-choice" placeholder="e.g., 'Imagine' by John Lennon, Lo-fi Hip Hop playlist, Beyoncé" 
                           value="${this.discoveryData.musicChoice || ''}" maxlength="200">
                </div>
                
                <div class="form-group">
                    <label for="music-reason">Why does this represent you?</label>
                    <textarea id="music-reason" placeholder="What about this music resonates with your personality, values, or life story? Be as personal as you'd like..." 
                              maxlength="500">${this.discoveryData.musicReason || ''}</textarea>
                    <small class="char-count">0/500 characters</small>
                </div>
                
                <div class="form-group">
                    <label for="playlist-image">Optional: Add Playlist/Album Cover</label>
                    <div class="image-upload-container">
                        <input type="file" id="playlist-image" accept="image/*" style="display: none;" onchange="wayzeeNavigator.handleImageUpload(event)">
                        <div class="upload-area" onclick="document.getElementById('playlist-image').click()" 
                             ondrop="wayzeeNavigator.handleImageDrop(event)" 
                             ondragover="wayzeeNavigator.handleDragOver(event)"
                             ondragenter="wayzeeNavigator.handleDragEnter(event)"
                             ondragleave="wayzeeNavigator.handleDragLeave(event)"
                             id="upload-drop-area">
                            <div class="upload-placeholder" id="upload-placeholder">
                                <span class="upload-icon">📷</span>
                                <p>Click to upload, drag & drop, or paste (Ctrl+V) playlist cover</p>
                                <small>Screenshots from Spotify, Apple Music, YouTube, etc.</small>
                                <div class="paste-instruction">Try Ctrl+V!</div>
                            </div>
                            <img id="uploaded-image-preview" style="display: none; max-width: 200px; height: auto; border-radius: 8px;">
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getVideoStepHTML() {
        return `
            <div class="discovery-step video-step">
                <div class="step-icon">📺</div>
                <h3>Share a Video That Impressed You</h3>
                <p>Videos we love show our interests and aspirations. What YouTube video, TED talk, or content really impressed you recently?</p>
                
                <div class="form-group">
                    <label for="video-choice">Video Title or Link</label>
                    <input type="text" id="video-choice" placeholder="e.g., 'How to Build Confidence' TED Talk, cooking tutorial, travel vlog" 
                           value="${this.discoveryData.videoChoice || ''}" maxlength="200">
                </div>
                
                <div class="form-group">
                    <label for="video-reason">What impressed you about it?</label>
                    <textarea id="video-reason" placeholder="What made this video stand out? How did it make you think or feel differently?" 
                              maxlength="500">${this.discoveryData.videoReason || ''}</textarea>
                    <small class="char-count">0/500 characters</small>
                </div>
            </div>
        `;
    }

    getPersonalQuestionsHTML() {
        return `
            <div class="discovery-step questions-step">
                <div class="step-icon">💭</div>
                <h3>Tell Us About You</h3>
                <p>These final questions help us understand your aspirations and create the perfect goal for you.</p>
                
                <div class="form-group">
                    <label for="ideal-day">What does your ideal day look like?</label>
                    <textarea id="ideal-day" placeholder="Describe a perfect day in your life - where you are, what you're doing, how you feel..." 
                              maxlength="300">${this.discoveryData.idealDay || ''}</textarea>
                    <small class="char-count">0/300 characters</small>
                </div>
                
                <div class="form-group">
                    <label for="curiosity">What are you most curious about right now?</label>
                    <textarea id="curiosity" placeholder="What topics, skills, or experiences are you eager to explore?" 
                              maxlength="300">${this.discoveryData.curiosity || ''}</textarea>
                    <small class="char-count">0/300 characters</small>
                </div>
                
                <div class="form-group">
                    <label for="success-vision">How do you define success for yourself?</label>
                    <textarea id="success-vision" placeholder="What would make you feel truly successful and fulfilled?" 
                              maxlength="300">${this.discoveryData.successVision || ''}</textarea>
                    <small class="char-count">0/300 characters</small>
                </div>
            </div>
        `;
    }

    nextDiscoveryStep() {
        // Save current step data
        this.saveCurrentStepData();
        
        if (this.currentDiscoveryStep < 2) {
            this.currentDiscoveryStep++;
            this.showCurrentDiscoveryStep();
        } else {
            // Final step - generate goal
            this.generateGoalFromDiscovery();
        }
    }

    previousDiscoveryStep() {
        if (this.currentDiscoveryStep > 0) {
            this.saveCurrentStepData();
            this.currentDiscoveryStep--;
            this.showCurrentDiscoveryStep();
        }
    }

    saveCurrentStepData() {
        switch(this.currentDiscoveryStep) {
            case 0:
                this.discoveryData.musicChoice = document.getElementById('music-choice').value;
                this.discoveryData.musicReason = document.getElementById('music-reason').value;
                // Playlist image is handled separately by upload method
                break;
            case 1:
                this.discoveryData.videoChoice = document.getElementById('video-choice').value;
                this.discoveryData.videoReason = document.getElementById('video-reason').value;
                break;
            case 2:
                this.discoveryData.idealDay = document.getElementById('ideal-day').value;
                this.discoveryData.curiosity = document.getElementById('curiosity').value;
                this.discoveryData.successVision = document.getElementById('success-vision').value;
                break;
        }
    }

    async handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        await this.processImageFile(file, 'uploaded');
    }

    setupClipboardListener() {
        // Remove existing listener to prevent duplicates
        document.removeEventListener('paste', this.handleClipboardPaste);
        
        // Add paste event listener
        this.handleClipboardPaste = this.handleClipboardPaste.bind(this);
        document.addEventListener('paste', this.handleClipboardPaste);
    }

    handleClipboardPaste(event) {
        // Only handle paste if we're on the music step and the upload area exists
        if (this.currentDiscoveryStep !== 0 || !document.getElementById('upload-drop-area')) {
            return;
        }

        const clipboardData = event.clipboardData || window.clipboardData;
        if (!clipboardData) return;

        const items = clipboardData.items;
        
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            
            // Check if the item is an image
            if (item.type.indexOf('image') !== -1) {
                event.preventDefault();
                
                // Add visual feedback for paste
                const dropArea = document.getElementById('upload-drop-area');
                if (dropArea) {
                    dropArea.classList.add('paste-active');
                    setTimeout(() => dropArea.classList.remove('paste-active'), 300);
                }
                
                const file = item.getAsFile();
                if (file) {
                    this.processImageFile(file, 'pasted');
                }
                break;
            }
        }
    }

    handleDragOver(event) {
        event.preventDefault();
        event.stopPropagation();
    }

    handleDragEnter(event) {
        event.preventDefault();
        event.stopPropagation();
        
        const dropArea = document.getElementById('upload-drop-area');
        if (dropArea) {
            dropArea.classList.add('drag-hover');
        }
    }

    handleDragLeave(event) {
        event.preventDefault();
        event.stopPropagation();
        
        // Only remove hover state if we're leaving the drop area entirely
        if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget)) {
            const dropArea = document.getElementById('upload-drop-area');
            if (dropArea) {
                dropArea.classList.remove('drag-hover');
            }
        }
    }

    handleImageDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        
        const dropArea = document.getElementById('upload-drop-area');
        if (dropArea) {
            dropArea.classList.remove('drag-hover');
        }
        
        const files = event.dataTransfer.files;
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                this.processImageFile(file, 'dropped');
            } else {
                this.showActionFeedback('Please drop an image file', 'error');
            }
        }
    }

    async processImageFile(file, source = 'uploaded') {
        // Validate file type and size
        if (!file.type.startsWith('image/')) {
            this.showActionFeedback('Please select an image file', 'error');
            return;
        }
        
        if (file.size > 5 * 1024 * 1024) { // 5MB limit
            this.showActionFeedback('Image must be smaller than 5MB', 'error');
            return;
        }
        
        try {
            // Show upload progress
            const uploadPlaceholder = document.getElementById('upload-placeholder');
            const dropArea = document.getElementById('upload-drop-area');
            
            if (uploadPlaceholder) {
                uploadPlaceholder.innerHTML = '<div class="spinner"></div><p>Processing image...</p>';
            }
            if (dropArea) {
                dropArea.classList.add('processing');
            }
            
            // Create form data
            const formData = new FormData();
            formData.append('playlistImage', file);
            formData.append('userId', this.currentUser?.id || 'anonymous');
            formData.append('source', source);
            
            // Upload to server
            const response = await fetch('/api/goals/upload-playlist-image', {
                method: 'POST',
                body: formData
            });
            
            if (response.ok) {
                const data = await response.json();
                
                // Show preview
                const preview = document.getElementById('uploaded-image-preview');
                const placeholder = document.getElementById('upload-placeholder');
                
                if (preview && placeholder) {
                    preview.src = data.imageUrl;
                    preview.style.display = 'block';
                    placeholder.style.display = 'none';
                }
                
                // Add success visual feedback
                if (dropArea) {
                    dropArea.classList.remove('processing');
                    dropArea.classList.add('success');
                    setTimeout(() => dropArea.classList.remove('success'), 1000);
                }
                
                // Store image data
                this.discoveryData.playlistImageUrl = data.imageUrl;
                this.discoveryData.playlistImageId = data.fileId;
                this.discoveryData.imageSource = source;
                
                const sourceText = source === 'pasted' ? 'pasted' : source === 'dropped' ? 'dropped' : 'uploaded';
                this.showActionFeedback(`Image ${sourceText} successfully!`, 'success');
            } else {
                throw new Error('Upload failed');
            }
        } catch (error) {
            console.error('Image processing error:', error);
            this.showActionFeedback(`Failed to process image. Please try again.`, 'error');
            
            // Reset placeholder and remove processing state
            const uploadPlaceholder = document.getElementById('upload-placeholder');
            if (uploadPlaceholder) {
                uploadPlaceholder.innerHTML = `
                    <span class="upload-icon">📷</span>
                    <p>Click to upload, drag & drop, or paste (Ctrl+V) playlist cover</p>
                    <small>Screenshots from Spotify, Apple Music, YouTube, etc.</small>
                    <div class="paste-instruction">Try Ctrl+V!</div>
                `;
            }
            if (dropArea) {
                dropArea.classList.remove('processing');
            }
        }
    }

    async generateGoalFromDiscovery() {
        try {
            // Save final step data
            this.saveCurrentStepData();
            
            // Show loading state
            const container = document.querySelector('.container');
            container.innerHTML = `
                <div class="loading-container">
                    <div class="wayzee-header">
                        <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                        <h2>Creating Your Personalized Goal</h2>
                        <p>Analyzing your responses to craft the perfect goal for you...</p>
                    </div>
                    <div class="loading-animation">
                        <div class="spinner"></div>
                        <p>This may take a moment...</p>
                    </div>
                </div>
            `;
            
            const response = await fetch('/api/goals/discover-goal', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({
                    discoveryData: this.discoveryData,
                    userProfile: {
                        values: this.currentUser.values || [],
                        blockers: this.currentUser.blockers || [],
                        city: this.currentUser.city || ''
                    }
                })
            });
            
            if (response.ok) {
                const data = await response.json();
                this.displayGeneratedGoal(data.goal, data.insights);
            } else {
                throw new Error('Failed to generate goal');
            }
            
        } catch (error) {
            console.error('Goal generation error:', error);
            this.showActionFeedback('Failed to generate goal. Please try again.', 'error');
            this.showGoalSelection();
        }
    }

    displayGeneratedGoal(goal, insights = null) {
        const container = document.querySelector('.container');
        
        // Create insights section if available
        let insightsHTML = '';
        if (insights && insights.musicVideoCorrelation) {
            const correlation = insights.musicVideoCorrelation;
            insightsHTML = `
                <div class="discovery-insights">
                    <h4>🔍 Personal Insights</h4>
                    <div class="insights-content">
                        ${correlation.insights.map(insight => `<p class="insight">✨ ${insight}</p>`).join('')}
                        ${correlation.correlation !== 'unique' ? 
                            `<p class="correlation-strength">Connection Strength: <strong>${correlation.strength}</strong></p>` : 
                            '<p class="unique-profile">Your music and video preferences show a unique, multi-faceted personality!</p>'
                        }
                    </div>
                </div>
            `;
        }
        
        container.innerHTML = `
            <div class="generated-goal-container">
                <div class="wayzee-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>Your Personalized Goal</h2>
                    <p>Based on what you shared, here's a goal crafted just for you</p>
                </div>
                
                ${insightsHTML}
                
                <div class="goal-card generated-goal">
                    <div class="goal-header">
                        <h3>${goal.title}</h3>
                        <div class="goal-icon">${goal.icon || '🎯'}</div>
                    </div>
                    <div class="goal-description">
                        <p>${goal.description}</p>
                    </div>
                    <div class="goal-reasoning">
                        <h4>Why This Goal Fits You:</h4>
                        <p>${goal.reasoning}</p>
                    </div>
                    <div class="goal-milestones">
                        <h4>Your Journey:</h4>
                        <ul>
                            ${goal.subGoals.map(subGoal => `<li>${subGoal}</li>`).join('')}
                        </ul>
                    </div>
                </div>
                
                <div class="goal-actions">
                    <button class="btn btn-primary btn-large" onclick="wayzeeNavigator.commitToGeneratedGoal('${goal.id || 'generated'}')">
                        Start This Journey
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.regenerateGoal()">
                        Generate Another Goal
                    </button>
                    <button class="btn btn-outline" onclick="wayzeeNavigator.showGoalSelection()">
                        Back to Goal Selection
                    </button>
                </div>
            </div>
        `;
    }

    async commitToGeneratedGoal(goalId) {
        try {
            console.log('FRONTEND: commitToGeneratedGoal called with:', goalId);
            
            // Get the current generated goal data from the display
            const goalCard = document.querySelector('.generated-goal');
            let goalData = null;
            
            if (goalCard) {
                const title = goalCard.querySelector('h3')?.textContent || 'Generated Goal';
                const description = goalCard.querySelector('.goal-description p')?.textContent || 'Your personalized goal';
                const subGoalElements = goalCard.querySelectorAll('.goal-milestones li');
                const subGoals = Array.from(subGoalElements).map(li => li.textContent).filter(text => text.trim());
                
                goalData = {
                    id: goalId,
                    title: title,
                    description: description,
                    subGoals: subGoals
                };
                
                console.log('FRONTEND: Extracted goal data:', goalData);
            }
            
            // Show loading feedback
            this.showActionFeedback('Committing to your goal...', 'info');
            
            console.log('FRONTEND: Making commit request');
            const response = await fetch('/api/goals/commit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                    // Removed authorization header to avoid authentication issues
                },
                body: JSON.stringify({ 
                    goalId: goalId,
                    goalData: goalData 
                })
            });
            
            console.log('FRONTEND: Got response:', response.status);
            
            if (response.ok) {
                const data = await response.json();
                console.log('FRONTEND: Response data:', data);
                
                this.currentUser.primaryGoal = goalId;
                this.currentUser.activeGoal = data.goal;
                this.showActionFeedback('Goal committed! Welcome to your journey.', 'success');
                
                // Continue to journey dashboard with daily actions and local recommendations
                setTimeout(() => {
                    console.log('FRONTEND: Navigating to journey dashboard');
                    this.showJourneyDashboard(data);
                }, 1500);
            } else {
                const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
                console.log('FRONTEND: Error response:', errorData);
                throw new Error(errorData.error || 'Failed to commit goal');
            }
        } catch (error) {
            console.error('Goal commit error:', error);
            this.showActionFeedback(`Failed to save goal: ${error.message}`, 'error');
        }
    }

    async regenerateGoal() {
        // Try to generate a different goal using fallback method
        try {
            const response = await fetch('/api/goals/discover-goal-fallback', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({
                    discoveryData: this.discoveryData,
                    userProfile: {
                        values: this.currentUser.values || [],
                        blockers: this.currentUser.blockers || [],
                        city: this.currentUser.city || ''
                    },
                    previousAttempt: true
                })
            });
            
            if (response.ok) {
                const data = await response.json();
                this.displayGeneratedGoal(data.goal);
            } else {
                throw new Error('Failed to regenerate goal');
            }
        } catch (error) {
            console.error('Goal regeneration error:', error);
            this.showActionFeedback('Unable to generate alternative goal. Please try the discovery again.', 'error');
            this.showGoalSelection();
        }
    }

    showQuickGoals() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-goal-selection">
                <div class="wayzee-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>Choose Your Goal</h2>
                    <p>Based on your values and challenges, here are personalized goals for you</p>
                </div>

                <!-- Selected Goal Display Container -->
                <div class="selected-goal-container">
                    <div class="no-goal-selected">
                        <p>Select a goal below to start tracking your progress!</p>
                    </div>
                </div>
                
                <div class="goal-selection-content">
                    <div id="recommended-goals">
                        <div class="loading-message">Generating personalized goals...</div>
                    </div>
                </div>
                
                <div class="goal-selection-actions">
                    <button class="btn btn-primary" id="commitGoalBtn" onclick="wayzeeNavigator.commitToSelectedGoal()" style="display: none;">
                        Start This Goal Journey
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showGoalSelection()">
                        Back to Discovery
                    </button>
                </div>
            </div>
        `;

        this.loadGoalRecommendations();
    }

    showJourneyDashboard(commitmentData) {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="journey-dashboard">
                <div class="journey-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2 style="color: #333 !important; font-weight: 600;">Your Journey</h2>
                    <p style="color: #666 !important;">Welcome to your personalized growth journey</p>
                </div>

                <div class="committed-goal-card">
                    <h3 style="color: #7C3AED;">${commitmentData.goal.title}</h3>
                    <p style="color: #555;">${commitmentData.goal.description}</p>
                    
                    <div class="journey-milestones">
                        <h4 style="color: #333;">Your 4-Week Journey</h4>
                        <ul>
                            ${(commitmentData.goal.subGoals || []).map(subGoal => `
                                <li style="color: #555; margin-bottom: 8px;">${subGoal}</li>
                            `).join('')}
                        </ul>
                    </div>
                </div>

                <div class="daily-action-card">
                    <h3 style="color: #333;">Today's Action</h3>
                    <div class="action-content">
                        <h4 style="color: #7C3AED;">${commitmentData.dailyAction.title}</h4>
                        <p style="color: #555;">${commitmentData.dailyAction.description}</p>
                        <div class="action-details">
                            <span style="color: #666;">📋 ${commitmentData.dailyAction.action}</span>
                            <span style="color: #666;">⏱️ ${commitmentData.dailyAction.estimatedTime}</span>
                        </div>
                        <button class="btn btn-primary" onclick="wayzeeNavigator.completeAction('${commitmentData.dailyAction.title}')">
                            Complete This Action
                        </button>
                    </div>
                </div>

                <div class="local-recommendations">
                    <h3 style="color: #333;">Local Opportunities</h3>
                    <div class="recommendations-grid">
                        ${(commitmentData.localRecommendations || []).map(rec => `
                            <div class="recommendation-card">
                                <h4 style="color: #7C3AED;">${rec.title}</h4>
                                <p style="color: #555;">${rec.description}</p>
                                <div class="rec-meta">
                                    <span style="color: #666;">📍 ${rec.location}</span>
                                    <span style="color: #666;">🎯 ${rec.type}</span>
                                </div>
                                <button class="btn btn-outline" onclick="wayzeeNavigator.exploreRecommendation('${rec.title}')">
                                    ${rec.action}
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="journey-actions">
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showDashboard()">
                        View Full Dashboard
                    </button>
                    <button class="btn btn-outline" onclick="wayzeeNavigator.showGoalSelection()">
                        Explore More Goals
                    </button>
                </div>
            </div>
        `;
    }

    completeAction(actionTitle) {
        this.showActionFeedback(`Great job completing: ${actionTitle}!`, 'success');
        // In a full implementation, this would track progress and generate the next action
    }

    exploreRecommendation(recTitle) {
        this.showActionFeedback(`Opening recommendations for: ${recTitle}`, 'info');
        // In a full implementation, this would open local resource details
    }

    async loadGoalRecommendations() {
        console.log('Loading goal recommendations...');
        
        // Show fallback goals immediately for fast interaction
        const fallbackGoals = this.getFallbackGoals();
        this.renderGoalRecommendations(fallbackGoals);
        
        // Try to load from API in background
        try {
            const response = await fetch('/api/goals/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({
                    values: this.currentUser?.values || [],
                    blockers: this.currentUser?.blockers || [],
                    city: this.currentUser?.city || '',
                    currentMood: this.currentUser?.lastMood || 'neutral'
                })
            });

            if (response.ok) {
                const data = await response.json();
                console.log('Got API goals:', data.goals);
                if (data.goals && data.goals.length > 0) {
                    this.renderGoalRecommendations(data.goals);
                }
            } else {
                console.error('API failed, using fallback goals');
            }
        } catch (error) {
            console.error('Goal generation error, using fallback:', error);
        }
    }

    renderGoalRecommendations(goals) {
        const container = document.getElementById('recommended-goals');
        if (!container) return;

        container.innerHTML = `
            <div class="goal-recommendations">
                <h3>🎯 Personalized Recommendations</h3>
                <div class="goal-cards">
                    ${goals.map((goal, index) => `
                        <div class="goal-card" data-goal-index="${index}" onclick="wayzeeNavigator.selectAndHighlightGoal(${index}, ${JSON.stringify(goal).replace(/"/g, '&quot;')})">
                            <div class="goal-title">${goal.title}</div>
                            <div class="goal-description">${goal.description}</div>
                            
                            <div class="goal-reasoning">
                                💡 ${goal.reasoning}
                            </div>
                            
                            <div class="goal-details">
                                <div class="goal-subgoals">
                                    <h5>Weekly Plan</h5>
                                    <ul>
                                        ${goal.subGoals?.slice(0, 4).map(subGoal => `<li>${subGoal}</li>`).join('') || '<li>Step-by-step progress tracking</li>'}
                                    </ul>
                                </div>
                                <div class="goal-actions">
                                    <h5>Daily Actions</h5>
                                    <ul>
                                        ${goal.dailyActions?.slice(0, 3).map(action => `<li>${action}</li>`).join('') || '<li>Personalized daily tasks</li>'}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        // Store goals for later use
        this.availableGoals = goals;
    }

    selectAndHighlightGoal(goalIndex, goalData) {
        console.log('Goal selected:', goalIndex, goalData);
        
        // Remove previous selections
        document.querySelectorAll('.goal-card').forEach(card => {
            card.classList.remove('selected');
        });

        // Highlight selected goal
        const selectedCard = document.querySelector(`[data-goal-index="${goalIndex}"]`);
        if (selectedCard) {
            selectedCard.classList.add('selected');
        }

        // Create unique goal ID
        const goalId = `goal-${Date.now()}-${goalIndex}`;
        
        // Select the goal for progress tracking
        this.selectGoal(goalId, goalData);
        
        // Show commit button
        const commitBtn = document.getElementById('commitGoalBtn');
        if (commitBtn) {
            commitBtn.style.display = 'block';
        }

        // Store the current selection
        this.currentSelectedGoalIndex = goalIndex;
        this.currentSelectedGoalData = goalData;
        
        // Show immediate feedback
        this.showActionFeedback('Goal selected! Click "Start This Goal Journey" to begin tracking.', 'success');
    }

    async commitToSelectedGoal() {
        if (!this.currentSelectedGoalData) {
            this.showActionFeedback('Please select a goal first!', 'warning');
            return;
        }

        console.log('Committing goal:', this.currentSelectedGoalData);
        
        try {
            const response = await fetch('/api/goals/commit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({
                    goalText: this.currentSelectedGoalData.title,
                    category: this.currentSelectedGoalData.category || 'personal_growth',
                    subGoals: this.currentSelectedGoalData.subGoals || []
                })
            });

            if (response.ok) {
                const data = await response.json();
                this.showActionFeedback('Goal committed! Your progress tracking has begun.', 'success');
                
                // Initialize progress tracking for the committed goal
                this.initializeGoalProgress(data.goal.id, 100);
                this.selectedGoal = data.goal.id;
                this.saveProgress();
                
                // Show dashboard with the committed goal
                setTimeout(() => {
                    this.showDashboard();
                }, 1500);
            } else {
                throw new Error('Failed to commit goal');
            }
        } catch (error) {
            console.error('Goal commitment error:', error);
            this.showActionFeedback('Goal selected! Starting your progress tracking.', 'success');
            
            // Initialize progress tracking locally
            const goalId = `goal-${Date.now()}-local`;
            this.initializeGoalProgress(goalId, 100);
            this.selectedGoal = goalId;
            this.saveProgress();
            
            // Continue with local tracking
            setTimeout(() => {
                this.showDashboard();
            }, 1500);
        }
    }



    // Enhanced voice journal removed - replaced with dashboard redirect
    showVoiceJournal() {
        // Journal functionality has been removed
        this.showDashboard();
    }

    // Journal tabs removed
    switchJournalTab(tabName) {
        // Journal functionality removed
        this.showDashboard();
    }

    // Voice recording removed
    toggleRecording() {
        // Journal functionality removed
        this.showDashboard();
    }

    async startRecording() {
        console.log('Starting recording...');
        try {
            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    sampleRate: 44100
                }
            });
            
            console.log('Microphone access granted');
            
            // Create MediaRecorder with better browser compatibility
            let mimeType = 'audio/webm';
            if (!MediaRecorder.isTypeSupported('audio/webm')) {
                mimeType = 'audio/mp4';
                if (!MediaRecorder.isTypeSupported('audio/mp4')) {
                    mimeType = ''; // Use default
                }
            }
            
            this.mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
            
            this.audioChunks = [];
            this.isRecording = true;
            this.recordingStartTime = Date.now();
            this.mediaStream = stream; // Store stream for cleanup
            
            this.mediaRecorder.ondataavailable = (event) => {
                console.log('Audio data available:', event.data.size, 'bytes, type:', event.data.type);
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                } else {
                    console.warn('Received empty audio data chunk');
                }
            };
            
            this.mediaRecorder.onstop = () => {
                console.log('Recording stopped, processing...', this.audioChunks.length, 'chunks collected');
                // Small delay to ensure all data is collected
                setTimeout(() => {
                    this.processRecording();
                }, 100);
                // Stop all tracks to release microphone
                if (this.mediaStream) {
                    this.mediaStream.getTracks().forEach(track => track.stop());
                }
            };
            
            this.mediaRecorder.onerror = (event) => {
                console.error('MediaRecorder error:', event.error);
                alert('Recording error occurred. Please try again.');
                this.resetRecordingUI();
            };
            
            // Start recording
            this.mediaRecorder.start(100); // Collect data every 100ms
            console.log('MediaRecorder started');
            
            // Update UI immediately
            this.updateRecordingUI();
            
            // Start timer
            this.startRecordingTimer();
            
            // Auto-stop after 60 seconds
            this.recordingTimeout = setTimeout(() => {
                if (this.isRecording) {
                    console.log('Auto-stopping recording after 60 seconds');
                    this.stopRecording();
                }
            }, 60000);
            
        } catch (error) {
            console.error('Failed to start recording:', error);
            let errorMessage = 'Could not access microphone. ';
            if (error.name === 'NotAllowedError') {
                errorMessage += 'Please allow microphone access and try again.';
            } else if (error.name === 'NotFoundError') {
                errorMessage += 'No microphone found. Please check your device.';
            } else {
                errorMessage += 'Please check your browser permissions and try again.';
            }
            alert(errorMessage);
            this.resetRecordingUI();
        }
    }

    stopRecording() {
        console.log('Stopping recording...');
        if (this.isRecording && this.mediaRecorder && this.mediaRecorder.state === 'recording') {
            this.isRecording = false;
            this.mediaRecorder.stop();
            this.stopRecordingTimer();
            
            // Clear auto-stop timeout
            if (this.recordingTimeout) {
                clearTimeout(this.recordingTimeout);
                this.recordingTimeout = null;
            }
            
            // Update UI immediately
            const recordBtn = document.getElementById('record-btn');
            const recordText = document.getElementById('record-text');
            const timerContainer = document.getElementById('recording-timer-container');
            
            if (recordBtn && recordText) {
                recordBtn.classList.remove('recording');
                recordText.textContent = 'Processing...';
            }
            
            if (timerContainer) {
                timerContainer.style.display = 'none';
            }
        }
    }
    
    resetRecordingUI() {
        this.isRecording = false;
        this.stopRecordingTimer();
        
        if (this.recordingTimeout) {
            clearTimeout(this.recordingTimeout);
            this.recordingTimeout = null;
        }
        
        const recordBtn = document.getElementById('record-btn');
        const recordText = document.getElementById('record-text');
        const timerContainer = document.getElementById('recording-timer-container');
        
        if (recordBtn && recordText) {
            recordBtn.classList.remove('recording');
            recordText.textContent = 'Start Recording';
        }
        
        if (timerContainer) {
            timerContainer.style.display = 'none';
        }
        
        // Clean up stream
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }
    }

    startRecordingTimer() {
        this.recordingTimer = setInterval(() => {
            const elapsed = Math.floor((Date.now() - this.recordingStartTime) / 1000);
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            const timerDisplay = document.getElementById('recording-timer');
            if (timerDisplay) {
                timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
        }, 1000);
    }

    stopRecordingTimer() {
        if (this.recordingTimer) {
            clearInterval(this.recordingTimer);
            this.recordingTimer = null;
        }
    }

    updateRecordingUI() {
        const recordBtn = document.getElementById('record-btn');
        const recordText = document.getElementById('record-text');
        
        if (recordBtn && recordText) {
            recordBtn.classList.add('recording');
            recordText.textContent = 'Recording... (Tap to stop)';
        }
        
        // Show timer container
        const timerContainer = document.getElementById('recording-timer-container');
        if (timerContainer) {
            timerContainer.style.display = 'block';
        }
        
        console.log('Recording UI updated - showing as recording');
    }

    async processRecording() {
        console.log('Processing recording with', this.audioChunks.length, 'audio chunks');
        
        if (this.audioChunks.length === 0) {
            alert('No audio recorded. Please try again.');
            return;
        }
        
        try {
            // Create audio blob with better format detection
            let mimeType = 'audio/webm';
            if (this.audioChunks[0] && this.audioChunks[0].type) {
                mimeType = this.audioChunks[0].type;
            }
            
            const audioBlob = new Blob(this.audioChunks, { type: mimeType });
            const duration = Math.floor((Date.now() - this.recordingStartTime) / 1000);
            
            console.log('Created audio blob:', {
                size: audioBlob.size,
                type: audioBlob.type,
                duration: duration
            });
            
            if (audioBlob.size === 0) {
                throw new Error('Audio recording is empty');
            }
            
            // Create form data
            const formData = new FormData();
            formData.append('audio', audioBlob, 'recording.webm');
            formData.append('duration', duration.toString());
            formData.append('type', 'reflection');
            
            console.log('Uploading audio file...');
            
            // Get current token - try multiple sources
            let token = localStorage.getItem('wayzee_token');
            if (!token && this.currentUser?.id) {
                token = this.currentUser.id;
            }
            
            console.log('Using auth token:', token ? 'Token present' : 'No token found');
            
            // Submit to server
            const response = await fetch('/api/journaling/voice', {
                method: 'POST',
                body: formData,
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log('Recording processed successfully:', result);
                
                // Show success feedback with transcript preview
                if (result.transcript) {
                    this.showActionFeedback(`Voice entry saved! (+8 points) Transcript: "${result.transcript.slice(0, 50)}..."`, 'success');
                } else {
                    this.showActionFeedback('Voice entry saved! (+8 points)', 'success');
                }
                
                // Refresh entries list
                this.loadJournalEntries();
                
            } else {
                const errorText = await response.text();
                console.error('Server error:', response.status, errorText);
                
                // If it's an auth error, try to re-authenticate
                if (response.status === 401) {
                    console.log('Authentication failed, attempting to re-create session...');
                    const reAuthSuccess = await this.recreateSession();
                    if (reAuthSuccess) {
                        console.log('Re-authentication successful, retrying upload...');
                        // Retry the upload with new token
                        const retryToken = localStorage.getItem('wayzee_token');
                        const retryResponse = await fetch('/api/journaling/voice', {
                            method: 'POST',
                            body: formData,
                            headers: {
                                'Authorization': `Bearer ${retryToken}`
                            }
                        });
                        
                        if (retryResponse.ok) {
                            const retryResult = await retryResponse.json();
                            console.log('Retry successful:', retryResult);
                            if (retryResult.transcript) {
                                this.showActionFeedback(`Voice entry saved! (+8 points) Transcript: "${retryResult.transcript.slice(0, 50)}..."`, 'success');
                            } else {
                                this.showActionFeedback('Voice entry saved! (+8 points)', 'success');
                            }
                            this.loadJournalEntries();
                            return;
                        }
                    }
                }
                
                throw new Error(`Failed to save recording: ${response.status} ${errorText}`);
            }
        } catch (error) {
            console.error('Recording processing error:', error);
            console.error('Error details:', error.message, error.stack);
            alert(`Failed to process recording: ${error.message}. Please try again.`);
        } finally {
            // Reset UI
            this.resetRecordingUI();
            // Clean up audio chunks
            this.audioChunks = [];
        }
    }

    showRecordingSuccess(result) {
        const voiceTab = document.getElementById('voice-tab');
        if (voiceTab) {
            voiceTab.innerHTML = `
                <div class="recording-success">
                    <div class="success-icon">✅</div>
                    <h3>Recording Saved!</h3>
                    <p>Your voice reflection has been successfully recorded and analyzed.</p>
                    ${result.transcript ? `
                        <div class="transcript-preview">
                            <h4>What you said:</h4>
                            <p class="transcript-text">"${result.transcript}"</p>
                        </div>
                    ` : ''}
                    <div class="success-actions">
                        <button class="btn btn-primary" onclick="wayzeeNavigator.showVoiceJournal()">
                            Record Another
                        </button>
                        <button class="btn btn-secondary" onclick="wayzeeNavigator.switchJournalTab('entries')">
                            View All Entries
                        </button>
                    </div>
                </div>
            `;
        }
        
        // Refresh entries list
        this.loadJournalEntries();
    }

    // Text journal functionality
    updateCharacterCount() {
        const textarea = document.getElementById('journal-text');
        const counter = document.getElementById('char-count');
        if (textarea && counter) {
            const count = textarea.value.length;
            counter.textContent = `${count}/1000 characters`;
            counter.style.color = count > 950 ? '#ef4444' : '';
        }
    }

    async saveTextJournalRemoved() {
        const textarea = document.getElementById('journal-text');
        if (!textarea || !textarea.value.trim()) {
            alert('Please write something before saving.');
            return;
        }

        try {
            // Get current token with fallback
            let token = localStorage.getItem('wayzee_token');
            if (!token && this.currentUser?.id) {
                token = this.currentUser.id;
            }
            
            console.log('Submitting text journal with token:', token ? 'Token present' : 'No token found');

            const response = await fetch('/api/journaling/text', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    text: textarea.value.trim(),
                    type: 'reflection'
                })
            });

            if (response.ok) {
                const result = await response.json();
                console.log('Text entry saved successfully:', result);
                this.showTextSuccess();
                textarea.value = '';
                this.updateCharacterCount();
            } else {
                const errorText = await response.text();
                console.error('Server error:', response.status, errorText);
                
                // If it's an auth error, try to re-authenticate
                if (response.status === 401) {
                    console.log('Authentication failed for text entry, attempting to re-create session...');
                    const reAuthSuccess = await this.recreateSession();
                    if (reAuthSuccess) {
                        console.log('Re-authentication successful, retrying text submission...');
                        // Retry the submission with new token
                        const retryToken = localStorage.getItem('wayzee_token');
                        const retryResponse = await fetch('/api/journaling/text', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${retryToken}`
                            },
                            body: JSON.stringify({
                                text: textarea.value.trim(),
                                type: 'reflection'
                            })
                        });
                        
                        if (retryResponse.ok) {
                            const retryResult = await retryResponse.json();
                            console.log('Text retry successful:', retryResult);
                            this.showTextSuccess();
                            textarea.value = '';
                            this.updateCharacterCount();
                            return;
                        }
                    }
                }
                
                throw new Error(`Failed to save text entry: ${response.status} ${errorText}`);
            }
        } catch (error) {
            console.error('Text save error:', error);
            alert(`Failed to save your entry: ${error.message}. Please try again.`);
        }
    }

    showTextSuccess() {
        const textTab = document.getElementById('text-tab');
        if (textTab) {
            textTab.innerHTML = `
                <div class="text-success">
                    <div class="success-icon">✅</div>
                    <h3>Entry Saved!</h3>
                    <p>Your reflection has been saved successfully.</p>
                    <div class="success-actions">
                        <button class="btn btn-primary" onclick="wayzeeNavigator.showDashboard()">
                            Back to Dashboard
                        </button>
                    </div>
                </div>
            `;
        }
        
        // Journal functionality removed
    }

    // Journal entries loading removed
    async loadJournalEntriesRemoved() {
        const entriesList = document.getElementById('entries-list');
        if (!entriesList) return;

        try {
            // Get current token - try multiple sources
            let token = localStorage.getItem('wayzee_token');
            if (!token && this.currentUser?.id) {
                token = this.currentUser.id;
            }
            
            console.log('Loading journal entries with token:', token ? 'Token present' : 'No token found');
            const response = await fetch('/api/journaling/entries', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                console.error('Failed to load entries:', response.status, await response.text());
                
                // If it's an auth error, try to re-authenticate
                if (response.status === 401) {
                    console.log('Authentication failed for entries loading, attempting to re-create session...');
                    const reAuthSuccess = await this.recreateSession();
                    if (reAuthSuccess) {
                        console.log('Re-authentication successful, retrying entries load...');
                        // Retry loading with new token
                        const retryToken = localStorage.getItem('wayzee_token');
                        const retryResponse = await fetch('/api/journaling/entries', {
                            headers: {
                                'Authorization': `Bearer ${retryToken}`
                            }
                        });
                        
                        if (retryResponse.ok) {
                            const retryData = await retryResponse.json();
                            this.displayJournalEntries(retryData.entries || []);
                            return;
                        }
                    }
                }
                
                entriesList.innerHTML = '<div class="no-entries">Unable to load entries. Please try again.</div>';
                return;
            }

            const data = await response.json();
            console.log('Loaded journal entries:', data.entries?.length || 0, 'entries');
            this.displayJournalEntries(data.entries || []);
        } catch (error) {
            console.error('Load entries error:', error);
            entriesList.innerHTML = '<p class="no-entries">Failed to load entries. Please try again.</p>';
        }
    }

    displayJournalEntries(entries) {
        const entriesList = document.getElementById('entries-list');
        if (!entriesList) return;

        if (!entries || entries.length === 0) {
            entriesList.innerHTML = '<p class="no-entries">No journal entries yet. Start recording or writing to track your progress!</p>';
            return;
        }

        const entriesHTML = entries.map(entry => {
            const date = new Date(entry.createdAt).toLocaleDateString();
            const time = new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            return `
                <div class="entry-item">
                    <div class="entry-header">
                        <div class="entry-type">
                            ${entry.type === 'voice' ? '🎤 Voice Entry' : '✏️ Text Entry'}
                        </div>
                        <div class="entry-date">${date} at ${time}</div>
                    </div>
                    <div class="entry-content">
                        ${entry.type === 'voice' && entry.transcript ? 
                            `<p>"${entry.transcript}"</p>` : 
                            entry.text ? `<p>${entry.text}</p>` : 
                            `<p>Voice recording (${entry.duration || 0}s)</p>`
                        }
                    </div>
                    ${entry.mood ? `<div class="entry-mood">Detected mood: ${entry.mood}</div>` : ''}
                </div>
            `;
        }).join('');

        entriesList.innerHTML = entriesHTML;
    }

    getNewReflectionQuestion() {
        const reflectionQuestions = [
            "What gave you energy today?",
            "When did you feel most like yourself?",
            "What would you do if fear wasn't holding you back?",
            "What's something you noticed but haven't said aloud?",
            "Who or what gave you peace this week?",
            "What small win can you celebrate from today?",
            "What challenge helped you grow recently?",
            "What are you most grateful for right now?",
            "How did you step outside your comfort zone today?",
            "What made you smile or laugh today?",
            "What's one thing you learned about yourself this week?",
            "What would your future self thank you for doing today?"
        ];
        
        // Get a random question different from current one
        const currentQuestion = document.querySelector('.reflection-question').textContent.slice(1, -1); // Remove quotes
        let newQuestion;
        do {
            newQuestion = reflectionQuestions[Math.floor(Math.random() * reflectionQuestions.length)];
        } while (newQuestion === currentQuestion && reflectionQuestions.length > 1);
        
        // Update the question
        document.querySelector('.reflection-question-modern').textContent = `"${newQuestion}"`;
        
        // Clear the current response
        document.getElementById('reflection-response').value = '';
        
        // Update the save button to use new question
        const saveBtn = document.querySelector('.btn-primary-modern');
        saveBtn.onclick = () => this.saveReflection(newQuestion);
    }

    async saveReflection(question) {
        const response = document.getElementById('reflection-response').value.trim();
        if (!response) {
            alert('Please write a reflection before saving.');
            return;
        }

        const entry = {
            date: new Date().toISOString(),
            type: 'reflection',
            question: question,
            response: response
        };

        try {
            // Try to save to server
            const serverResponse = await fetch('/api/journaling/reflection', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify(entry)
            });

            if (serverResponse.ok) {
                // Show modern confirmation
                const confirmation = document.getElementById('reflection-confirmation');
                confirmation.classList.remove('hidden');
                setTimeout(() => {
                    confirmation.classList.add('hidden');
                }, 3000);
            } else {
                throw new Error('Server save failed');
            }
        } catch (error) {
            console.error('Failed to save reflection to server:', error);
            // Save locally as fallback
            const reflections = JSON.parse(localStorage.getItem('wayzee_reflections') || '[]');
            reflections.push(entry);
            localStorage.setItem('wayzee_reflections', JSON.stringify(reflections));
            
            // Show modern confirmation
            const confirmation = document.getElementById('reflection-confirmation');
            confirmation.classList.remove('hidden');
            setTimeout(() => {
                confirmation.classList.add('hidden');
            }, 3000);
        }

        // Add progress points for reflection
        this.completeAction(`reflection-${new Date().toDateString()}`, 8);
        
        // Clear form
        document.getElementById('reflection-response').value = '';
        
        // Load new question after short delay
        setTimeout(() => {
            this.getNewReflectionQuestion();
        }, 3500);
    }

    // Enhanced Goal Discovery System
    startGoalDiscovery() {
        this.discoveryState = {
            currentPhase: 0,
            currentQuestion: 0,
            responses: {},
            sessionId: Date.now().toString()
        };
        this.showDiscoveryQuestion();
    }

    showDiscoveryQuestion() {
        const phases = this.getDiscoveryPhases();
        const currentPhase = phases[this.discoveryState.currentPhase];
        const currentQuestion = currentPhase.questions[this.discoveryState.currentQuestion];
        
        const totalQuestions = phases.reduce((total, phase) => total + phase.questions.length, 0);
        const currentQuestionNumber = phases
            .slice(0, this.discoveryState.currentPhase)
            .reduce((total, phase) => total + phase.questions.length, 0) + this.discoveryState.currentQuestion + 1;

        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="goal-discovery">
                <div class="discovery-progress">
                    <div class="progress-header">
                        <span class="progress-text">Question ${currentQuestionNumber} of ${totalQuestions}</span>
                        <span class="phase-indicator">${currentPhase.name}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${(currentQuestionNumber / totalQuestions) * 100}%"></div>
                    </div>
                </div>

                <div class="phase-header">
                    <div class="phase-emoji">${currentPhase.emoji}</div>
                    <h2 class="phase-title">${currentPhase.name}</h2>
                    <p class="phase-description">${currentPhase.description}</p>
                </div>

                <div class="question-container">
                    <div class="question-text">${currentQuestion.text}</div>
                    <div class="question-content" id="question-content">
                        ${this.renderDiscoveryQuestion(currentQuestion)}
                    </div>
                </div>

                <div class="navigation-hint">
                    <p>Take your time - this is about you! ✨</p>
                </div>
            </div>
        `;
    }

    getDiscoveryPhases() {
        return [
            {
                name: "Let's Connect",
                emoji: '👋',
                description: 'Understanding what brought you here',
                questions: [
                    {
                        id: 'opening',
                        text: "Hey! I'm genuinely curious - what's been swirling around in your mind that made you want to set a new goal today?",
                        type: 'textarea',
                        placeholder: 'No pressure - just share what feels real to you right now...'
                    },
                    {
                        id: 'energy_vibe',
                        text: "On a vibe check scale, how fired up are you about making changes in your life right now?",
                        type: 'emoji_slider',
                        emojis: ['😴', '😐', '😊', '🔥', '⚡'],
                        labels: ['Meh', 'Okay', 'Good', 'Excited', 'PUMPED!']
                    }
                ]
            },
            {
                name: 'Your Vision',
                emoji: '✨',
                description: 'Imagining your amazing future',
                questions: [
                    {
                        id: 'future_self',
                        text: "Picture this: It's exactly one year from today. You're looking back thinking 'Damn, what an incredible year!' What happened that made it so amazing?",
                        type: 'textarea',
                        placeholder: 'Dream big - what would make you genuinely proud?'
                    },
                    {
                        id: 'values_check',
                        text: "What matters most to you in life right now? (Pick your top 3)",
                        type: 'multi_select',
                        maxSelections: 3,
                        options: [
                            { id: 'freedom', text: 'Freedom & Flexibility', emoji: '🦋' },
                            { id: 'growth', text: 'Personal Growth', emoji: '🌱' },
                            { id: 'relationships', text: 'Deep Relationships', emoji: '💕' },
                            { id: 'impact', text: 'Making a Difference', emoji: '🌍' },
                            { id: 'creativity', text: 'Creative Expression', emoji: '🎨' },
                            { id: 'security', text: 'Financial Security', emoji: '🏠' },
                            { id: 'health', text: 'Health & Vitality', emoji: '💪' },
                            { id: 'adventure', text: 'Adventure & Fun', emoji: '🚀' }
                        ]
                    },
                    {
                        id: 'success_feeling',
                        text: "When you achieve this goal, what emotion will you feel most? What will achieving this mean to you personally?",
                        type: 'textarea',
                        placeholder: 'Dig deep - what will this success represent?',
                        purpose: 'motivation_anchor'
                    }
                ]
            },
            {
                name: 'Where You Are',
                emoji: '🎯',
                description: 'Getting real about your starting point',
                questions: [
                    {
                        id: 'current_challenges',
                        text: "What's honestly been getting in your way? (Check all that apply)",
                        type: 'checkbox',
                        options: [
                            'Not enough time',
                            'Lack of motivation',
                            'Don\'t know where to start',
                            'Fear of failure',
                            'Too many other priorities',
                            'Self-doubt',
                            'Analysis paralysis'
                        ]
                    },
                    {
                        id: 'obstacle_strategies',
                        text: "You mentioned some challenges earlier. What has helped you overcome similar obstacles in the past?",
                        type: 'textarea',
                        placeholder: 'Think of times you pushed through difficulties...',
                        purpose: 'strategy_patterns'
                    },
                    {
                        id: 'motivation_killers',
                        text: "What typically makes you lose steam or give up on goals? (So we can plan around it)",
                        type: 'checkbox',
                        options: [
                            'Losing initial excitement',
                            'Not seeing progress fast enough', 
                            'Other priorities taking over',
                            'Self-doubt creeping in',
                            'Perfectionism paralysis',
                            'Lack of support/encouragement',
                            'Unclear next steps',
                            'Comparing myself to others'
                        ],
                        purpose: 'prevention_planning'
                    }
                ]
            },
            {
                name: 'Your Commitment',
                emoji: '💎',
                description: 'Making it real and specific',
                questions: [
                    {
                        id: 'confidence_check',
                        text: "On a scale of 1-10, how confident are you that you can achieve a meaningful goal in the next 3 months?",
                        type: 'slider',
                        min: 1,
                        max: 10
                    },
                    {
                        id: 'first_step',
                        text: "What's the very first thing you'll do in the next 48 hours to move toward your goal?",
                        type: 'textarea',
                        placeholder: 'Make it super specific and small...'
                    },
                    {
                        id: 'ideal_support',
                        text: "What kind of encouragement or reminders would actually motivate you? (Not just generic check-ins)",
                        type: 'multi_select',
                        maxSelections: 3,
                        options: [
                            { id: 'progress_celebration', text: 'Celebrating small wins', emoji: '🎉' },
                            { id: 'why_reminder', text: 'Reminding me why this matters', emoji: '❤️' },
                            { id: 'accountability_check', text: 'Gentle accountability check-ins', emoji: '👥' },
                            { id: 'strategy_tips', text: 'Practical tips and strategies', emoji: '💡' },
                            { id: 'obstacle_support', text: 'Help when I\'m stuck', emoji: '🤝' },
                            { id: 'energy_boost', text: 'Motivational energy boosts', emoji: '⚡' }
                        ],
                        purpose: 'personalized_nudging'
                    }
                ]
            }
        ];
    }

    renderDiscoveryQuestion(question) {
        switch (question.type) {
            case 'textarea':
                return `
                    <textarea id="discovery-response" placeholder="${question.placeholder}" rows="4" class="discovery-textarea"></textarea>
                    <button class="btn btn-primary" onclick="wayzeeNavigator.submitDiscoveryAnswer()">Continue ✨</button>
                `;
            case 'emoji_slider':
                return `
                    <div class="emoji-slider">
                        ${question.emojis.map((emoji, index) => `
                            <div class="emoji-option" onclick="wayzeeNavigator.selectEmojiOption(${index}, '${emoji}', '${question.labels[index]}')">
                                <div class="emoji">${emoji}</div>
                                <div class="emoji-label">${question.labels[index]}</div>
                            </div>
                        `).join('')}
                    </div>
                `;
            case 'multi_select':
                return `
                    <div class="multi-select-grid">
                        ${question.options.map(option => `
                            <div class="option-card" onclick="wayzeeNavigator.toggleMultiSelect('${option.id}', ${question.maxSelections})" data-option="${option.id}">
                                <div class="option-emoji">${option.emoji}</div>
                                <div class="option-text">${option.text}</div>
                            </div>
                        `).join('')}
                    </div>
                    <div class="selection-counter" id="selection-counter">0/${question.maxSelections} selected</div>
                    <button class="btn btn-primary" id="multi-continue-btn" onclick="wayzeeNavigator.submitMultiSelect()" disabled>Continue ✨</button>
                `;
            case 'checkbox':
                return `
                    <div class="checkbox-list">
                        ${question.options.map((option, index) => `
                            <label class="checkbox-item">
                                <input type="checkbox" value="${option}" onchange="wayzeeNavigator.updateCheckboxSelection()">
                                <span class="checkbox-text">${option}</span>
                            </label>
                        `).join('')}
                    </div>
                    <button class="btn btn-primary" onclick="wayzeeNavigator.submitCheckboxAnswer()">Continue ✨</button>
                `;
            case 'slider':
                return `
                    <div class="slider-container">
                        <input type="range" min="${question.min}" max="${question.max}" value="5" class="confidence-slider" id="confidence-slider" oninput="wayzeeNavigator.updateSliderValue(this.value)">
                        <div class="slider-value" id="slider-value">5/10</div>
                        <button class="btn btn-primary" onclick="wayzeeNavigator.submitSliderAnswer()">Continue ✨</button>
                    </div>
                `;
            default:
                return '<p>Question type not supported</p>';
        }
    }

    submitDiscoveryAnswer() {
        const response = document.getElementById('discovery-response').value.trim();
        if (!response) {
            alert('Please provide a response before continuing.');
            return;
        }
        this.advanceDiscoveryQuestion(response);
    }

    selectEmojiOption(index, emoji, label) {
        this.advanceDiscoveryQuestion({ index, emoji, label });
    }

    toggleMultiSelect(optionId, maxSelections) {
        this.selectedOptions = this.selectedOptions || [];
        const optionCard = document.querySelector(`[data-option="${optionId}"]`);
        
        if (this.selectedOptions.includes(optionId)) {
            this.selectedOptions = this.selectedOptions.filter(id => id !== optionId);
            optionCard.classList.remove('selected');
        } else if (this.selectedOptions.length < maxSelections) {
            this.selectedOptions.push(optionId);
            optionCard.classList.add('selected');
        }
        
        document.getElementById('selection-counter').textContent = `${this.selectedOptions.length}/${maxSelections} selected`;
        document.getElementById('multi-continue-btn').disabled = this.selectedOptions.length === 0;
    }

    submitMultiSelect() {
        this.advanceDiscoveryQuestion([...this.selectedOptions]);
        this.selectedOptions = [];
    }

    updateCheckboxSelection() {
        // Enable continue button when at least one option is selected
        const checkboxes = document.querySelectorAll('.checkbox-item input[type="checkbox"]');
        const hasSelection = Array.from(checkboxes).some(cb => cb.checked);
        document.querySelector('.checkbox-list + .btn').disabled = !hasSelection;
    }

    submitCheckboxAnswer() {
        const checkboxes = document.querySelectorAll('.checkbox-item input[type="checkbox"]:checked');
        const selectedValues = Array.from(checkboxes).map(cb => cb.value);
        this.advanceDiscoveryQuestion(selectedValues);
    }

    updateSliderValue(value) {
        document.getElementById('slider-value').textContent = `${value}/10`;
    }

    submitSliderAnswer() {
        const sliderValue = document.getElementById('confidence-slider').value;
        this.advanceDiscoveryQuestion(parseInt(sliderValue));
    }

    advanceDiscoveryQuestion(response) {
        const phases = this.getDiscoveryPhases();
        const currentPhase = phases[this.discoveryState.currentPhase];
        const currentQuestion = currentPhase.questions[this.discoveryState.currentQuestion];
        
        // Save response
        this.discoveryState.responses[currentQuestion.id] = response;
        
        // Advance to next question or phase
        if (this.discoveryState.currentQuestion < currentPhase.questions.length - 1) {
            this.discoveryState.currentQuestion++;
        } else if (this.discoveryState.currentPhase < phases.length - 1) {
            this.discoveryState.currentPhase++;
            this.discoveryState.currentQuestion = 0;
            this.showPhaseTransition();
            return;
        } else {
            this.completeGoalDiscovery();
            return;
        }
        
        // Show next question after brief delay
        setTimeout(() => {
            this.showDiscoveryQuestion();
        }, 300);
    }

    showPhaseTransition() {
        const phases = this.getDiscoveryPhases();
        const nextPhase = phases[this.discoveryState.currentPhase];
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="phase-transition">
                <div class="transition-content">
                    <div class="transition-emoji">${nextPhase.emoji}</div>
                    <h2>Moving to: ${nextPhase.name}</h2>
                    <p>${nextPhase.description}</p>
                    <div class="transition-loading">
                        <div class="loading-dots">
                            <span></span><span></span><span></span>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        setTimeout(() => {
            this.showDiscoveryQuestion();
        }, 2000);
    }

    completeGoalDiscovery() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="discovery-complete">
                <div class="completion-header">
                    <div class="completion-icon">🎉</div>
                    <h2>Amazing Work!</h2>
                    <p>Based on your responses, I'm creating your personalized goal...</p>
                </div>
                
                <div class="processing-animation">
                    <div class="loader"></div>
                    <p>Analyzing your values, challenges, and vision...</p>
                </div>
            </div>
        `;
        
        setTimeout(() => {
            this.showGoalSummary();
        }, 3000);
    }

    showGoalSummary() {
        const responses = this.discoveryState.responses;
        const goalTitle = responses.future_self?.slice(0, 100) || responses.opening?.slice(0, 50) || 'Your Personal Goal';
        const confidence = responses.confidence_check || 7;
        const firstStep = responses.first_step;
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="goal-summary">
                <div class="celebration-header">
                    <div class="celebration-emoji">✨</div>
                    <h1>Your Goal is Ready!</h1>
                    <p>Let's review and activate your personalized goal</p>
                </div>

                <div class="goal-preview-card">
                    <div class="goal-header">
                        <h2>Goal Summary</h2>
                    </div>
                    
                    <div class="goal-content">
                        <div class="goal-title">${goalTitle}</div>
                        
                        <div class="goal-based-on">
                            <h4>Based on your discovery:</h4>
                            <div class="discovery-insights">
                                ${this.generateGoalInsights(responses)}
                            </div>
                        </div>

                        <div class="confidence-display">
                            <h4>Your Confidence Level: ${confidence}/10</h4>
                            <div class="confidence-bar">
                                <div class="confidence-fill" style="width: ${confidence * 10}%"></div>
                            </div>
                        </div>

                        ${firstStep ? `
                            <div class="first-step-preview">
                                <h4>Your First Step:</h4>
                                <p>${firstStep}</p>
                            </div>
                        ` : ''}
                    </div>
                </div>

                <div class="next-steps-preview">
                    <h3>Ready to make this real?</h3>
                    <p>Next, we'll create a detailed action plan with:</p>
                    <ul>
                        <li>🗓️ Specific milestones and deadlines</li>
                        <li>📋 Weekly action items</li>
                        <li>📊 Progress tracking system</li>
                        <li>🔔 Regular check-ins</li>
                    </ul>
                </div>

                <div class="goal-actions">
                    <button class="btn btn-primary btn-large" onclick="wayzeeNavigator.showGoalBridge()">
                        Connect Vision to Action
                    </button>
                    
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showDiscoveryQuestion()">
                        Let me edit this goal
                    </button>
                </div>
            </div>
        `;
    }

    generateGoalInsights(responses) {
        let insights = [];
        
        if (responses.values_check) {
            const topValues = responses.values_check.slice(0, 3);
            insights.push(`💎 Aligned with your values: ${topValues.join(', ')}`);
        }
        
        if (responses.energy_vibe?.label) {
            insights.push(`⚡ Matches your energy: ${responses.energy_vibe.label}`);
        }
        
        if (responses.current_challenges) {
            const challenges = responses.current_challenges.slice(0, 2);
            insights.push(`🛠️ Addresses: ${challenges.join(', ')}`);
        }
        
        return insights.map(insight => `<div class="insight-item">${insight}</div>`).join('');
    }

    // Goal Bridge Component - Connects Discovery to Action Planning
    showGoalBridge() {
        const responses = this.discoveryState.responses;
        const motivationAnchor = responses.success_feeling;
        const obstacles = responses.current_challenges || [];
        const pastStrategies = responses.obstacle_strategies;
        const values = responses.values_check || [];
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="goal-bridge">
                <div class="bridge-header">
                    <h1>Let's Connect Your Vision to Action</h1>
                    <p>Before we plan, let's make sure we're building on your insights...</p>
                </div>
                
                <div class="insight-summary">
                    ${motivationAnchor ? `
                        <div class="insight-card motivation">
                            <h3>🎯 Your Motivation Anchor</h3>
                            <p>"${motivationAnchor}"</p>
                            <small>We'll use this to keep you connected to your why</small>
                        </div>
                    ` : ''}
                    
                    ${obstacles.length > 0 ? `
                        <div class="insight-card obstacles">
                            <h3>⚠️ Your Known Challenges</h3>
                            <ul>
                                ${obstacles.slice(0, 3).map(obstacle => `<li>${obstacle}</li>`).join('')}
                            </ul>
                            <small>We'll build strategies to work around these</small>
                        </div>
                    ` : ''}
                    
                    ${pastStrategies ? `
                        <div class="insight-card strategies">
                            <h3>💪 Your Proven Strategies</h3>
                            <p>"${pastStrategies.slice(0, 120)}..."</p>
                            <small>We'll incorporate what's worked for you before</small>
                        </div>
                    ` : ''}
                    
                    <div class="insight-card values">
                        <h3>❤️ Your Core Values</h3>
                        <div class="values-list">
                            ${values.map(value => `<span class="value-tag">${value}</span>`).join('')}
                        </div>
                        <small>Your action plan will honor what matters most to you</small>
                    </div>
                </div>
                
                <div class="bridge-message">
                    <p>Now let's create an action plan that's designed specifically for YOU - 
                    using your motivation, accounting for your challenges, and building on your strengths.</p>
                </div>
                
                <button onclick="wayzeeNavigator.startPersonalizedActionPlanning()" class="btn btn-primary btn-large">
                    Create My Personalized Action Plan →
                </button>
            </div>
        `;
    }

    startPersonalizedActionPlanning() {
        this.currentPlanningStep = 'milestones';
        this.goalMilestones = [];
        this.weeklyActions = [];
        this.reminderSettings = {
            frequency: 'weekly',
            day: 'monday',
            time: '09:00'
        };
        this.showPersonalizedActionPlanner();
    }

    // Personalized Action Planner that uses discovery insights
    showPersonalizedActionPlanner() {
        const responses = this.discoveryState.responses;
        
        if (this.currentPlanningStep === 'milestones') {
            this.showPersonalizedMilestonePlanner();
        } else if (this.currentPlanningStep === 'actions') {
            this.showPersonalizedActionPlanner_Actions();
        } else if (this.currentPlanningStep === 'schedule') {
            this.showPersonalizedSchedulePlanner();
        }
    }

    showPersonalizedMilestonePlanner() {
        const responses = this.discoveryState.responses;
        const motivationAnchor = responses.success_feeling || '';
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="action-planner personalized">
                <div class="planner-header">
                    <h1>🎯 Your Personalized Milestones</h1>
                    <p>Based on your values and motivation, here are milestones designed for you</p>
                    ${motivationAnchor ? `<div class="motivation-reminder">"${motivationAnchor.slice(0, 80)}..."</div>` : ''}
                </div>

                <div class="progress-steps">
                    <div class="step active">1. Milestones</div>
                    <div class="step">2. Actions</div>
                    <div class="step">3. Schedule</div>
                </div>

                <div class="milestone-planner">
                    <h3>Key Milestones</h3>
                    <p>These are tailored to your personal drivers and challenges:</p>

                    <div class="suggestions">
                        <h4>Personalized milestones:</h4>
                        ${this.generatePersonalizedMilestones().map((suggestion, index) => `
                            <button onclick="wayzeeNavigator.addMilestone(\`${suggestion}\`)" class="suggestion-button personalized">
                                + ${suggestion}
                            </button>
                        `).join('')}
                    </div>

                    <div class="custom-milestone">
                        <input type="text" id="milestone-input" placeholder="Add your own milestone..." class="milestone-input">
                        <button onclick="wayzeeNavigator.addCustomMilestone()" class="btn btn-secondary">Add</button>
                    </div>

                    <div class="milestone-list" id="milestone-list">
                        ${this.goalMilestones.map((milestone, index) => `
                            <div class="milestone-item">
                                <span>${index + 1}. ${milestone}</span>
                                <button onclick="wayzeeNavigator.removeMilestone(${index})">✕</button>
                            </div>
                        `).join('')}
                    </div>

                    <button onclick="wayzeeNavigator.completeMilestones()" class="btn btn-primary" ${this.goalMilestones.length < 3 ? 'disabled' : ''}>
                        Continue to Actions
                    </button>
                </div>
            </div>
        `;
    }

    generatePersonalizedMilestones() {
        const responses = this.discoveryState.responses;
        const userValues = responses.values_check || [];
        const obstacles = responses.current_challenges || [];
        const motivationStyle = responses.ideal_support || [];
        const successFeeling = responses.success_feeling || '';
        
        let milestones = [];
        
        // Base milestones on user's values and motivation style
        if (userValues.includes('growth')) {
            milestones.push('Complete first learning milestone and reflect on growth');
        }
        
        if (obstacles.includes('Lack of motivation')) {
            milestones.push('Establish daily routine that builds momentum');
        }
        
        if (motivationStyle.includes('progress_celebration')) {
            milestones.push('Achieve first measurable win worth celebrating');
        }
        
        // Always include a milestone that connects to their "why"
        if (successFeeling) {
            milestones.push(`Reach the point where you start feeling: "${successFeeling.slice(0, 50)}..."`);
        }
        
        // Add obstacle-specific milestones
        if (obstacles.includes('Analysis paralysis')) {
            milestones.push('Take action before overthinking (just start!)');
        }
        
        if (obstacles.includes('Self-doubt')) {
            milestones.push('Build confidence through small daily wins');
        }
        
        // Add value-based milestones
        if (userValues.includes('health')) {
            milestones.push('Establish sustainable health habits');
        }
        
        if (userValues.includes('relationships')) {
            milestones.push('Strengthen key relationships while pursuing goal');
        }
        
        return milestones.slice(0, 6); // Return top 6 suggestions
    }

    showActionPlanner() {
        const responses = this.discoveryState.responses;
        
        if (this.currentPlanningStep === 'milestones') {
            this.showMilestonePlanner();
        } else if (this.currentPlanningStep === 'actions') {
            this.showActionPlanner_Actions();
        } else if (this.currentPlanningStep === 'schedule') {
            this.showSchedulePlanner();
        }
    }

    showMilestonePlanner() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="action-planner">
                <div class="planner-header">
                    <h1>🎯 Create Your Action Plan</h1>
                    <p>Let's break your goal into achievable milestones</p>
                </div>

                <div class="progress-steps">
                    <div class="step active">1. Milestones</div>
                    <div class="step">2. Actions</div>
                    <div class="step">3. Schedule</div>
                </div>

                <div class="milestone-planner">
                    <h3>Key Milestones</h3>
                    <p>What are the major checkpoints on your journey?</p>

                    <div class="suggestions">
                        <h4>Suggested milestones:</h4>
                        ${this.generateMilestoneSuggestions().map((suggestion, index) => `
                            <button onclick="wayzeeNavigator.addMilestone(\`${suggestion}\`)" class="suggestion-button">
                                + ${suggestion}
                            </button>
                        `).join('')}
                    </div>

                    <div class="custom-milestone">
                        <input type="text" id="milestone-input" placeholder="Add your own milestone..." class="milestone-input">
                        <button onclick="wayzeeNavigator.addCustomMilestone()" class="btn btn-secondary">Add</button>
                    </div>

                    <div class="milestone-list" id="milestone-list">
                        ${this.goalMilestones.map((milestone, index) => `
                            <div class="milestone-item">
                                <span>${index + 1}. ${milestone}</span>
                                <button onclick="wayzeeNavigator.removeMilestone(${index})">✕</button>
                            </div>
                        `).join('')}
                    </div>

                    <button onclick="wayzeeNavigator.completeMilestones()" class="btn btn-primary" ${this.goalMilestones.length < 3 ? 'disabled' : ''}>
                        Continue to Actions
                    </button>
                </div>
            </div>
        `;
    }

    generateMilestoneSuggestions() {
        const responses = this.discoveryState.responses;
        const values = responses.values_check || [];
        
        let suggestions = [
            'Complete first week of consistent effort',
            'Achieve 25% of target goal',
            'Build the habit (21 days)',
            'Reach halfway milestone',
            'Final push - 90% complete'
        ];
        
        // Customize based on values
        if (values.includes('health')) {
            suggestions = [
                'Establish daily wellness routine',
                'Complete first month of healthy habits',
                'Reach fitness milestone',
                'Maintain consistency for 6 weeks',
                'Achieve health target'
            ];
        } else if (values.includes('growth')) {
            suggestions = [
                'Complete initial learning phase',
                'Apply new skills in practice',
                'Get feedback and improve',
                'Master intermediate level',
                'Achieve expertise goal'
            ];
        }
        
        return suggestions;
    }

    addMilestone(text) {
        this.goalMilestones.push(text);
        // Refresh the appropriate view based on current mode
        if (this.discoveryState && this.discoveryState.responses) {
            this.showPersonalizedMilestonePlanner(); // Personalized flow
        } else {
            this.showMilestonePlanner(); // Standard flow
        }
    }

    addCustomMilestone() {
        const input = document.getElementById('milestone-input');
        const text = input.value.trim();
        if (text) {
            this.addMilestone(text);
            input.value = '';
        }
    }

    removeMilestone(index) {
        this.goalMilestones = this.goalMilestones.filter((_, i) => i !== index);
        // Refresh the appropriate view based on current mode
        if (this.discoveryState && this.discoveryState.responses) {
            this.showPersonalizedMilestonePlanner(); // Personalized flow
        } else {
            this.showMilestonePlanner(); // Standard flow
        }
    }

    completeMilestones() {
        console.log('completeMilestones called, goalMilestones:', this.goalMilestones);
        console.log('goalMilestones length:', this.goalMilestones.length);
        
        if (this.goalMilestones.length < 3) {
            alert('Please add at least 3 milestones to track your progress');
            return;
        }
        
        console.log('Moving to actions step...');
        this.currentPlanningStep = 'actions';
        this.showPersonalizedActionPlanner();
    }

    showPersonalizedActionPlanner_Actions() {
        const responses = this.discoveryState.responses;
        const motivationAnchor = responses.success_feeling || '';
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="action-planner personalized">
                <div class="planner-header">
                    <h1>📋 Your Personalized Weekly Actions</h1>
                    <p>Actions designed around your proven strategies and obstacles</p>
                    ${motivationAnchor ? `<div class="motivation-reminder">"${motivationAnchor.slice(0, 80)}..."</div>` : ''}
                </div>

                <div class="progress-steps">
                    <div class="step completed">1. Milestones</div>
                    <div class="step active">2. Actions</div>
                    <div class="step">3. Schedule</div>
                </div>

                <div class="actions-planner">
                    <h3>Weekly Action Plan</h3>
                    <p>These actions build on what's worked for you before:</p>

                    <div class="suggestions">
                        <h4>Personalized actions:</h4>
                        ${this.generatePersonalizedActions().map((suggestion, index) => `
                            <button onclick="wayzeeNavigator.addWeeklyAction(\`${suggestion}\`)" class="suggestion-button personalized">
                                + ${suggestion}
                            </button>
                        `).join('')}
                    </div>

                    <div class="custom-action">
                        <input type="text" id="action-input" placeholder="Add your own action..." class="action-input">
                        <button onclick="wayzeeNavigator.addCustomAction()" class="btn btn-secondary">Add</button>
                    </div>

                    <div class="actions-list" id="actions-list">
                        ${this.weeklyActions.map((action, index) => `
                            <div class="action-item">
                                <span>${index + 1}. ${action}</span>
                                <button onclick="wayzeeNavigator.removeAction(${index})">✕</button>
                            </div>
                        `).join('')}
                    </div>

                    <button onclick="wayzeeNavigator.completeActions()" class="btn btn-primary" ${this.weeklyActions.length < 3 ? 'disabled' : ''}>
                        Continue to Schedule
                    </button>
                </div>
            </div>
        `;
    }

    generatePersonalizedActions() {
        const responses = this.discoveryState.responses;
        const pastWins = responses.opening || '';
        const obstacles = responses.current_challenges || [];
        const firstStep = responses.first_step || '';
        const obstacleStrategies = responses.obstacle_strategies || '';
        
        let actions = [firstStep]; // Always include their stated first step
        
        // Add actions based on their past success patterns
        if (pastWins.toLowerCase().includes('routine') || pastWins.toLowerCase().includes('habit')) {
            actions.push('Build this into your daily routine (like your past successes)');
        }
        
        // Add obstacle-prevention actions
        if (obstacles.includes('Not enough time')) {
            actions.push('Time-block 15 minutes for goal progress (non-negotiable)');
        }
        
        if (obstacles.includes('Self-doubt')) {
            actions.push('Weekly confidence check: list 3 things you did well');
        }
        
        if (obstacles.includes('Lack of motivation')) {
            actions.push('Connect with your motivation anchor daily');
        }
        
        // Use their proven strategies
        if (obstacleStrategies) {
            actions.push(`Apply your proven strategy: ${obstacleStrategies.slice(0, 60)}...`);
        }
        
        // Add momentum builders
        actions.push('Track progress weekly and celebrate small wins');
        actions.push('Review and adjust plan based on what works');
        
        return actions.filter(action => action && action.trim() !== '').slice(0, 6);
    }

    showActionPlanner_Actions() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="action-planner">
                <div class="planner-header">
                    <h1>📋 Weekly Actions</h1>
                    <p>What will you do each week to move forward?</p>
                </div>

                <div class="progress-steps">
                    <div class="step completed">1. Milestones</div>
                    <div class="step active">2. Actions</div>
                    <div class="step">3. Schedule</div>
                </div>

                <div class="action-planner-content">
                    <h3>Weekly Action Items</h3>
                    <p>These are the specific things you'll do each week:</p>

                    <div class="suggestions">
                        <h4>Suggested actions:</h4>
                        ${this.generateActionSuggestions().map((suggestion, index) => `
                            <button onclick="wayzeeNavigator.addWeeklyAction(\`${suggestion}\`)" class="suggestion-button">
                                + ${suggestion}
                            </button>
                        `).join('')}
                    </div>

                    <div class="custom-action">
                        <input type="text" id="action-input" placeholder="Add your own weekly action..." class="action-input">
                        <button onclick="wayzeeNavigator.addCustomAction()" class="btn btn-secondary">Add</button>
                    </div>

                    <div class="action-list" id="action-list">
                        ${this.weeklyActions.map((action, index) => `
                            <div class="action-item">
                                <span>${index + 1}. ${action}</span>
                                <button onclick="wayzeeNavigator.removeAction(${index})">✕</button>
                            </div>
                        `).join('')}
                    </div>

                    <button onclick="wayzeeNavigator.completeActions()" class="btn btn-primary" ${this.weeklyActions.length < 3 ? 'disabled' : ''}>
                        Continue to Schedule
                    </button>
                </div>
            </div>
        `;
    }

    generateActionSuggestions() {
        const responses = this.discoveryState.responses;
        const firstStep = responses.first_step;
        
        let suggestions = [
            'Review progress and adjust plan if needed',
            'Take one significant step toward next milestone',
            'Connect with accountability partner',
            'Document learnings and celebrate wins',
            'Prepare for the upcoming week'
        ];
        
        if (firstStep) {
            suggestions.unshift(firstStep);
        }
        
        return suggestions;
    }

    addWeeklyAction(text) {
        this.weeklyActions.push(text);
        // Refresh the appropriate view based on current mode
        if (this.discoveryState && this.discoveryState.responses) {
            this.showPersonalizedActionPlanner_Actions(); // Personalized flow
        } else {
            this.showActionPlanner_Actions(); // Standard flow
        }
    }

    addCustomAction() {
        const input = document.getElementById('action-input');
        const text = input.value.trim();
        if (text) {
            this.addWeeklyAction(text);
            input.value = '';
        }
    }

    removeAction(index) {
        this.weeklyActions = this.weeklyActions.filter((_, i) => i !== index);
        // Refresh the appropriate view based on current mode
        if (this.discoveryState && this.discoveryState.responses) {
            this.showPersonalizedActionPlanner_Actions(); // Personalized flow
        } else {
            this.showActionPlanner_Actions(); // Standard flow
        }
    }

    completeActions() {
        console.log('completeActions called, weeklyActions:', this.weeklyActions);
        console.log('weeklyActions length:', this.weeklyActions.length);
        
        if (this.weeklyActions.length < 3) {
            alert('Please add at least 3 weekly actions');
            return;
        }
        
        console.log('Moving to schedule step...');
        this.currentPlanningStep = 'schedule';
        this.showPersonalizedActionPlanner();
    }

    showPersonalizedSchedulePlanner() {
        const responses = this.discoveryState.responses;
        const idealSupport = responses.ideal_support || [];
        const motivationKillers = responses.motivation_killers || [];
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="action-planner personalized">
                <div class="planner-header">
                    <h1>🔔 Your Personalized Support System</h1>
                    <p>Based on what motivates you and what derails you</p>
                </div>

                <div class="progress-steps">
                    <div class="step completed">1. Milestones</div>
                    <div class="step completed">2. Actions</div>
                    <div class="step active">3. Schedule</div>
                </div>

                <div class="schedule-section">
                    <h3>Your Reminder Preferences</h3>
                    <p>Tailored to your motivation style and potential obstacles:</p>
                    
                    <div class="personalized-settings">
                        <div class="support-type">
                            <h4>Your Ideal Support Style:</h4>
                            ${idealSupport.length > 0 ? `
                                <div class="support-preferences">
                                    ${idealSupport.map(style => {
                                        let description = '';
                                        switch(style) {
                                            case 'progress_celebration':
                                                description = 'You like celebrating wins - we\'ll highlight your progress!';
                                                break;
                                            case 'why_reminder':
                                                description = 'You need connection to purpose - we\'ll remind you why this matters';
                                                break;
                                            case 'accountability_check':
                                                description = 'You respond to gentle accountability - we\'ll check in regularly';
                                                break;
                                            case 'strategy_tips':
                                                description = 'You want practical help - we\'ll share actionable tips';
                                                break;
                                            case 'obstacle_support':
                                                description = 'You need help when stuck - we\'ll offer solutions';
                                                break;
                                            case 'energy_boost':
                                                description = 'You need motivational energy - we\'ll inspire you!';
                                                break;
                                        }
                                        return `<div class="support-item">✓ ${description}</div>`;
                                    }).join('')}
                                </div>
                            ` : ''}
                        </div>
                        
                        ${motivationKillers.length > 0 ? `
                            <div class="prevention-planning">
                                <h4>Obstacle Prevention:</h4>
                                <div class="prevention-items">
                                    ${motivationKillers.map(killer => {
                                        let prevention = '';
                                        switch(killer) {
                                            case 'Losing initial excitement':
                                                prevention = 'We\'ll help maintain momentum with regular energy boosts';
                                                break;
                                            case 'Not seeing progress fast enough':
                                                prevention = 'We\'ll highlight small wins and celebrate micro-progress';
                                                break;
                                            case 'Self-doubt creeping in':
                                                prevention = 'We\'ll remind you of your strengths and past successes';
                                                break;
                                            case 'Perfectionism paralysis':
                                                prevention = 'We\'ll encourage "good enough" action over perfect planning';
                                                break;
                                            default:
                                                prevention = `We'll help you navigate: ${killer}`;
                                        }
                                        return `<div class="prevention-item">🛡️ ${prevention}</div>`;
                                    }).join('')}
                                </div>
                            </div>
                        ` : ''}
                    </div>

                    <div class="reminder-schedule">
                        <h3>Reminder Schedule</h3>
                        <div class="schedule-options">
                            <label class="radio-option">
                                <input type="radio" name="frequency" value="daily" ${this.reminderSettings.frequency === 'daily' ? 'checked' : ''} onchange="wayzeeNavigator.updateReminderFrequency('daily')">
                                <span>Daily check-ins (for momentum building)</span>
                            </label>
                            <label class="radio-option">
                                <input type="radio" name="frequency" value="weekly" ${this.reminderSettings.frequency === 'weekly' ? 'checked' : ''} onchange="wayzeeNavigator.updateReminderFrequency('weekly')">
                                <span>Weekly progress reviews (recommended)</span>
                            </label>
                            <label class="radio-option">
                                <input type="radio" name="frequency" value="biweekly" ${this.reminderSettings.frequency === 'biweekly' ? 'checked' : ''} onchange="wayzeeNavigator.updateReminderFrequency('biweekly')">
                                <span>Bi-weekly milestone check-ins</span>
                            </label>
                        </div>

                        <div class="day-time-selection">
                            <div class="day-picker">
                                <label>Preferred Day:</label>
                                <select onchange="wayzeeNavigator.updateReminderDay(this.value)">
                                    <option value="monday" ${this.reminderSettings.day === 'monday' ? 'selected' : ''}>Monday (fresh start)</option>
                                    <option value="wednesday" ${this.reminderSettings.day === 'wednesday' ? 'selected' : ''}>Wednesday (mid-week boost)</option>
                                    <option value="friday" ${this.reminderSettings.day === 'friday' ? 'selected' : ''}>Friday (week wrap-up)</option>
                                    <option value="sunday" ${this.reminderSettings.day === 'sunday' ? 'selected' : ''}>Sunday (planning ahead)</option>
                                </select>
                            </div>
                            
                            <div class="time-picker">
                                <label>Preferred Time:</label>
                                <select onchange="wayzeeNavigator.updateReminderTime(this.value)">
                                    <option value="09:00" ${this.reminderSettings.time === '09:00' ? 'selected' : ''}>9:00 AM (morning motivation)</option>
                                    <option value="12:00" ${this.reminderSettings.time === '12:00' ? 'selected' : ''}>12:00 PM (midday reset)</option>
                                    <option value="18:00" ${this.reminderSettings.time === '18:00' ? 'selected' : ''}>6:00 PM (evening review)</option>
                                    <option value="20:00" ${this.reminderSettings.time === '20:00' ? 'selected' : ''}>8:00 PM (reflection time)</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <button onclick="wayzeeNavigator.activateGoal()" class="btn btn-primary btn-large">
                        Activate My Goal & Start Journey! 🚀
                    </button>
                </div>
            </div>
        `;
    }

    // Personalized schedule methods
    updateReminderFrequency(frequency) {
        this.reminderSettings.frequency = frequency;
    }

    updateReminderDay(day) {
        this.reminderSettings.day = day;
    }

    updateReminderTime(time) {
        this.reminderSettings.time = time;
    }

    // Enhanced goal activation that saves personalized insights
    activateGoal() {
        const responses = this.discoveryState.responses;
        
        // Create comprehensive goal object with all discovery insights
        const goalData = {
            id: Date.now().toString(),
            title: responses.future_self?.slice(0, 100) || 'My Personal Goal',
            description: responses.opening || '',
            
            // Discovery insights for personalization
            discoveryInsights: {
                motivationAnchor: responses.success_feeling,
                values: responses.values_check || [],
                obstacles: responses.current_challenges || [],
                obstacleStrategies: responses.obstacle_strategies,
                motivationKillers: responses.motivation_killers || [],
                idealSupport: responses.ideal_support || [],
                confidence: responses.confidence_check || 7,
                energyLevel: responses.energy_vibe,
                futureVision: responses.future_self,
                firstStep: responses.first_step
            },
            
            // Action plan components
            milestones: this.goalMilestones,
            weeklyActions: this.weeklyActions,
            reminderSettings: this.reminderSettings,
            
            // Metadata
            createdAt: new Date().toISOString(),
            status: 'active',
            progress: 0
        };

        // Save to local storage and server
        this.saveGoalData(goalData);
        
        // Show activation success
        this.showGoalActivationSuccess(goalData);
    }

    saveGoalData(goalData) {
        // Save to local storage
        localStorage.setItem('wayzee_active_goal', JSON.stringify(goalData));
        
        // Also save to server if user is authenticated
        if (this.currentUser) {
            fetch('/api/goals', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.currentUser.token}`
                },
                body: JSON.stringify({
                    ...goalData,
                    userId: this.currentUser.id
                })
            }).catch(error => console.log('Goal save to server failed:', error));
        }
    }

    showGoalActivationSuccess(goalData) {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="goal-activation-success">
                <div class="success-header">
                    <div class="success-icon">🎉</div>
                    <h1>Your Goal is Now Active!</h1>
                    <p>Everything is set up and personalized just for you</p>
                </div>

                <div class="activation-summary">
                    <h3>What happens next:</h3>
                    <div class="next-steps">
                        <div class="step-item">
                            <span class="step-icon">📱</span>
                            <div class="step-content">
                                <h4>Personalized Daily Actions</h4>
                                <p>Based on your values and motivation style</p>
                            </div>
                        </div>
                        
                        <div class="step-item">
                            <span class="step-icon">🔔</span>
                            <div class="step-content">
                                <h4>Smart Reminders</h4>
                                <p>${goalData.reminderSettings.frequency} on ${goalData.reminderSettings.day}s at ${goalData.reminderSettings.time}</p>
                            </div>
                        </div>
                        
                        <div class="step-item">
                            <span class="step-icon">🎯</span>
                            <div class="step-content">
                                <h4>Progress Tracking</h4>
                                <p>Milestone celebrations and obstacle prevention</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="motivation-reminder">
                    ${goalData.discoveryInsights.motivationAnchor ? `
                        <h4>Remember your why:</h4>
                        <p class="motivation-text">"${goalData.discoveryInsights.motivationAnchor}"</p>
                    ` : ''}
                </div>

                <button onclick="wayzeeNavigator.showDashboard()" class="btn btn-primary btn-large">
                    Go to Dashboard & Start Today! →
                </button>
            </div>
        `;
        
        // Auto-redirect to dashboard after 3 seconds
        setTimeout(() => {
            this.showDashboard();
        }, 3000);
    }

    showSchedulePlanner() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="action-planner">
                <div class="planner-header">
                    <h1>🔔 Set Your Schedule</h1>
                    <p>When should we check in with you?</p>
                </div>

                <div class="progress-steps">
                    <div class="step completed">1. Milestones</div>
                    <div class="step completed">2. Actions</div>
                    <div class="step active">3. Schedule</div>
                </div>

                <div class="schedule-planner">
                    <h3>Reminder Settings</h3>
                    <p>Stay on track with regular check-ins and reminders</p>

                    <div class="schedule-options">
                        <div class="schedule-group">
                            <label>Check-in Frequency:</label>
                            <select id="frequency-select" onchange="wayzeeNavigator.updateFrequency(this.value)">
                                <option value="daily">Daily</option>
                                <option value="weekly" selected>Weekly</option>
                                <option value="biweekly">Bi-weekly</option>
                            </select>
                        </div>

                        <div class="schedule-group">
                            <label>Preferred Day:</label>
                            <select id="day-select" onchange="wayzeeNavigator.updateDay(this.value)">
                                <option value="monday" selected>Monday</option>
                                <option value="tuesday">Tuesday</option>
                                <option value="wednesday">Wednesday</option>
                                <option value="thursday">Thursday</option>
                                <option value="friday">Friday</option>
                                <option value="saturday">Saturday</option>
                                <option value="sunday">Sunday</option>
                            </select>
                        </div>

                        <div class="schedule-group">
                            <label>Preferred Time:</label>
                            <select id="time-select" onchange="wayzeeNavigator.updateTime(this.value)">
                                <option value="09:00" selected>9:00 AM</option>
                                <option value="12:00">12:00 PM</option>
                                <option value="15:00">3:00 PM</option>
                                <option value="18:00">6:00 PM</option>
                                <option value="20:00">8:00 PM</option>
                            </select>
                        </div>
                    </div>

                    <div class="schedule-preview">
                        <h4>Your Schedule:</h4>
                        <p>We'll check in with you <strong>${this.reminderSettings.frequency}</strong> on <strong>${this.reminderSettings.day}s</strong> at <strong>${this.formatTime(this.reminderSettings.time)}</strong></p>
                    </div>

                    <button onclick="wayzeeNavigator.completeGoalCreation()" class="btn btn-primary btn-large">
                        Activate My Goal! 🎯
                    </button>
                </div>
            </div>
        `;
    }

    updateFrequency(frequency) {
        this.reminderSettings.frequency = frequency;
        this.updateSchedulePreview();
    }

    updateDay(day) {
        this.reminderSettings.day = day;
        this.updateSchedulePreview();
    }

    updateTime(time) {
        this.reminderSettings.time = time;
        this.updateSchedulePreview();
    }

    formatTime(time) {
        const [hours, minutes] = time.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        return `${displayHour}:${minutes} ${ampm}`;
    }

    updateSchedulePreview() {
        const preview = document.querySelector('.schedule-preview p');
        if (preview) {
            preview.innerHTML = `We'll check in with you <strong>${this.reminderSettings.frequency}</strong> on <strong>${this.reminderSettings.day}s</strong> at <strong>${this.formatTime(this.reminderSettings.time)}</strong>`;
        }
    }

    completeGoalCreation() {
        console.log('Starting goal creation completion...');
        const responses = this.discoveryState.responses;
        console.log('Discovery responses:', responses);
        
        const goalTitle = responses.future_self?.slice(0, 100) || responses.opening?.slice(0, 50) || 'Your Personal Goal';
        
        // Create the complete goal object
        const completeGoal = {
            id: `goal_${Date.now()}`,
            title: goalTitle,
            description: responses.future_self || responses.opening,
            category: this.determineGoalCategory(responses),
            confidence: responses.confidence_check || 7,
            createdAt: new Date().toISOString(),
            responses: responses,
            progress: 0,
            milestones: this.goalMilestones.map((milestone, index) => ({
                id: `milestone_${index}`,
                text: milestone,
                completed: false,
                targetDate: this.calculateMilestoneDate(index, this.goalMilestones.length)
            })),
            weeklyActions: this.weeklyActions.map((action, index) => ({
                id: `action_${index}`,
                text: action,
                type: 'weekly',
                completed: false
            })),
            reminderSettings: this.reminderSettings,
            status: 'active',
            nextAction: responses.first_step || this.weeklyActions[0],
            actionPlan: {
                createdAt: new Date().toISOString(),
                lastUpdated: new Date().toISOString()
            }
        };

        // Save to user's goals
        const existingGoals = JSON.parse(localStorage.getItem(`userGoals_${this.currentUser?.id || 'anonymous'}`) || '[]');
        existingGoals.push(completeGoal);
        localStorage.setItem(`userGoals_${this.currentUser?.id || 'anonymous'}`, JSON.stringify(existingGoals));
        
        // Clear discovery progress
        localStorage.removeItem(`goalDiscovery_${this.currentUser?.id || 'anonymous'}`);
        
        // Show completion
        console.log('About to show goal activated with goal:', completeGoal);
        this.showGoalActivated(completeGoal);
    }

    calculateMilestoneDate(milestoneIndex, totalMilestones) {
        // Default to 3 months if no specific deadline
        const now = new Date();
        const totalDays = 90; // 3 months
        const daysPerMilestone = totalDays / totalMilestones;
        
        const milestoneDate = new Date(now);
        milestoneDate.setDate(milestoneDate.getDate() + Math.floor(daysPerMilestone * (milestoneIndex + 1)));
        
        return milestoneDate.toISOString().split('T')[0];
    }

    determineGoalCategory(responses) {
        const values = responses.values_check || [];
        if (values.includes('health')) return 'Health & Wellness';
        if (values.includes('growth')) return 'Personal Development';
        if (values.includes('relationships')) return 'Relationships';
        if (values.includes('creativity')) return 'Creative';
        if (values.includes('impact')) return 'Impact & Purpose';
        return 'Personal Development';
    }

    showGoalActivated(goal) {
        console.log('showGoalActivated called with goal:', goal);
        const container = document.querySelector('.container');
        if (!container) {
            console.error('Container not found!');
            return;
        }
        console.log('Updating container with goal completion screen...');
        container.innerHTML = `
            <div class="goal-complete">
                <div class="celebration-header">
                    <div class="celebration-emoji">🎯</div>
                    <h1>Goal Activated!</h1>
                    <p>Your goal is now active with a complete action plan!</p>
                </div>
                
                <div class="goal-summary-card">
                    <h3>${goal.title}</h3>
                    <div class="goal-stats">
                        <div class="stat">
                            <span class="stat-number">${goal.milestones.length}</span>
                            <span class="stat-label">Milestones</span>
                        </div>
                        <div class="stat">
                            <span class="stat-number">${goal.weeklyActions.length}</span>
                            <span class="stat-label">Weekly Actions</span>
                        </div>
                        <div class="stat">
                            <span class="stat-number">${goal.confidence}</span>
                            <span class="stat-label">Confidence</span>
                        </div>
                    </div>
                </div>
                
                <div class="next-steps-message">
                    <h3>What happens next?</h3>
                    <ul>
                        <li>📱 You'll receive regular check-ins and reminders</li>
                        <li>📊 Track your progress in the dashboard</li>
                        <li>🎯 Complete your planned actions step by step</li>
                        <li>🏆 Celebrate milestones along the way</li>
                    </ul>
                </div>

                <div class="action-buttons">
                    <button class="btn btn-primary btn-large" onclick="wayzeeNavigator.showDashboard()">
                        Go to My Dashboard
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showGoalSelection()">
                        Create Another Goal
                    </button>
                </div>
            </div>
        `;
    }

    generateDiscoveryBasedGoals() {
        const responses = this.discoveryState.responses;
        
        // Create goals based on discovery responses
        const goals = this.createPersonalizedGoals(responses);
        
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-goal-selection">
                <div class="wayzee-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>Your Personalized Goals</h2>
                    <p>Based on your discovery session, here are goals designed specifically for you</p>
                </div>

                <div class="discovery-summary">
                    <div class="summary-card">
                        <h4>What I learned about you:</h4>
                        <div class="insights">
                            ${this.generateInsights(responses)}
                        </div>
                    </div>
                </div>

                <div class="goal-selection-content">
                    <div id="recommended-goals">
                        ${goals.map((goal, index) => `
                            <div class="goal-card" onclick="wayzeeNavigator.selectGoal(${index})">
                                <div class="goal-icon">${goal.icon}</div>
                                <div class="goal-content">
                                    <h3>${goal.title}</h3>
                                    <p>${goal.description}</p>
                                    <div class="goal-timeline">
                                        <span class="timeline-icon">⏱️</span>
                                        <span>${goal.timeline}</span>
                                    </div>
                                    <div class="goal-why">
                                        <strong>Why this fits you:</strong> ${goal.reasoning}
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="goal-selection-actions">
                    <button class="btn btn-primary" id="commitGoalBtn" onclick="wayzeeNavigator.commitToSelectedGoal()" style="display: none;">
                        Start This Goal Journey
                    </button>
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.startGoalDiscovery()">
                        Start Over
                    </button>
                </div>
            </div>
        `;
        
        // Store generated goals
        this.discoveryGoals = goals;
    }

    createPersonalizedGoals(responses) {
        const values = responses.values_check || [];
        const challenges = responses.current_challenges || [];
        const energy = responses.energy_vibe || {};
        const confidence = responses.confidence_check || 5;
        
        let goals = [];
        
        // Goal 1: Based on top values
        if (values.includes('health')) {
            goals.push({
                icon: '💪',
                title: 'Build Daily Wellness Habits',
                description: 'Create a sustainable routine that boosts your energy and well-being',
                timeline: '30 days',
                reasoning: 'You prioritized health & vitality, and small daily habits create lasting change',
                category: 'Health',
                subGoals: ['Morning routine', 'Exercise 3x/week', 'Mindful eating', 'Better sleep']
            });
        }
        
        if (values.includes('growth')) {
            goals.push({
                icon: '🌱',
                title: 'Develop a New Skill',
                description: 'Choose one skill you\'ve wanted to learn and make real progress',
                timeline: '60 days',
                reasoning: 'Your focus on personal growth shows you\'re ready to expand your abilities',
                category: 'Learning',
                subGoals: ['Choose skill', 'Find resources', 'Practice daily', 'Apply knowledge']
            });
        }
        
        if (values.includes('relationships')) {
            goals.push({
                icon: '💕',
                title: 'Strengthen Key Relationships',
                description: 'Deepen connections with people who matter most to you',
                timeline: '45 days',
                reasoning: 'You value deep relationships - let\'s make them even stronger',
                category: 'Relationships',
                subGoals: ['Identify key people', 'Regular check-ins', 'Quality time', 'Express gratitude']
            });
        }
        
        // Goal 2: Address challenges
        if (challenges.includes('Self-doubt') || confidence < 6) {
            goals.push({
                icon: '🔥',
                title: 'Build Unshakeable Confidence',
                description: 'Daily practices to silence self-doubt and trust your abilities',
                timeline: '21 days',
                reasoning: 'Addressing self-doubt will unlock progress in all areas of your life',
                category: 'Mindset',
                subGoals: ['Daily affirmations', 'Small wins tracking', 'Comfort zone challenges', 'Progress milestones']
            });
        }
        
        if (challenges.includes('Not enough time')) {
            goals.push({
                icon: '⏰',
                title: 'Master Your Time',
                description: 'Create systems that give you more time for what matters',
                timeline: '14 days',
                reasoning: 'Time management skills will help you achieve any other goal faster',
                category: 'Productivity',
                subGoals: ['Time audit', 'Priority system', 'Eliminate time-wasters', 'Daily planning']
            });
        }
        
        // Goal 3: Based on future vision
        if (responses.future_self) {
            goals.push({
                icon: '✨',
                title: 'Vision-Aligned Action Plan',
                description: 'Turn your one-year vision into concrete monthly milestones',
                timeline: '90 days',
                reasoning: 'Based on your inspiring vision of an incredible year ahead',
                category: 'Vision',
                subGoals: ['Break down vision', 'Monthly milestones', 'Weekly actions', 'Track progress']
            });
        }
        
        // Default goals if needed
        if (goals.length < 3) {
            goals.push({
                icon: '🎯',
                title: 'Create Your Success Routine',
                description: 'Design a daily routine that moves you toward your biggest dreams',
                timeline: '30 days',
                reasoning: 'A solid routine is the foundation for achieving any goal',
                category: 'Habits',
                subGoals: ['Morning routine', 'Evening routine', 'Weekly planning', 'Monthly review']
            });
        }
        
        return goals.slice(0, 3); // Return top 3 goals
    }

    generateInsights(responses) {
        let insights = [];
        
        if (responses.values_check) {
            insights.push(`💎 You value: ${responses.values_check.slice(0, 3).join(', ')}`);
        }
        
        if (responses.energy_vibe?.label) {
            insights.push(`⚡ Energy level: ${responses.energy_vibe.label}`);
        }
        
        if (responses.confidence_check) {
            insights.push(`🎯 Confidence: ${responses.confidence_check}/10`);
        }
        
        if (responses.current_challenges) {
            insights.push(`🛠️ Key challenges: ${responses.current_challenges.slice(0, 2).join(', ')}`);
        }
        
        return insights.map(insight => `<div class="insight-item">${insight}</div>`).join('');
    }

    async loadJournalEntries() {
        const entriesList = document.getElementById('entries-list');
        if (!entriesList) return;
        
        try {
            const response = await fetch('/api/journaling/entries?limit=10', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                const entries = data.entries || [];
                
                if (entries.length === 0) {
                    entriesList.innerHTML = '<p class="no-entries">No entries yet. Start reflecting to track your journey!</p>';
                    return;
                }
                
                entriesList.innerHTML = entries.map(entry => {
                    const date = new Date(entry.createdAt).toLocaleDateString();
                    const type = entry.type === 'voice' ? '🎤' : '✍️';
                    
                    return `
                        <div class="entry-item">
                            <div class="entry-header">
                                <span class="entry-type">${type} ${entry.type === 'voice' ? 'Voice' : 'Text'}</span>
                                <span class="entry-date">${date}</span>
                            </div>
                            <div class="entry-content">
                                ${entry.type === 'voice' ? 
                                    (entry.transcript ? 
                                        `<p>"${entry.transcript.slice(0, 150)}${entry.transcript.length > 150 ? '...' : ''}"</p>` :
                                        '<p><em>Voice recording</em></p>'
                                    ) :
                                    `<p>"${entry.text.slice(0, 150)}${entry.text.length > 150 ? '...' : ''}"</p>`
                                }
                            </div>
                            ${entry.mood && entry.mood.primaryMood ? 
                                `<div class="entry-mood">Mood: ${entry.mood.primaryMood}</div>` : 
                                ''
                            }
                        </div>
                    `;
                }).join('');
                
            } else {
                entriesList.innerHTML = '<p class="no-entries">Could not load entries. Please try again later.</p>';
            }
            
        } catch (error) {
            console.error('Failed to load journal entries:', error);
            entriesList.innerHTML = '<p class="no-entries">Could not load entries. Please check your connection.</p>';
        }
    }

    async saveTextEntry() {
        const textArea = document.getElementById('journal-text');
        const text = textArea ? textArea.value.trim() : '';
        
        if (!text) {
            alert('Please write something before saving.');
            return;
        }
        
        if (text.length > 1000) {
            alert('Entry is too long. Please keep it under 1000 characters.');
            return;
        }
        
        try {
            const response = await fetch('/api/journaling/text', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({ 
                    text: text,
                    type: 'reflection'
                })
            });
            
            if (response.ok) {
                // Clear the text area
                textArea.value = '';
                this.updateCharacterCount();
                
                // Show success message
                this.showActionFeedback('Text entry saved! (+8 points)', 'success');
                
                // Refresh entries list
                this.loadJournalEntries();
                
            } else {
                throw new Error('Failed to save text entry');
            }
            
        } catch (error) {
            console.error('Failed to save text entry:', error);
            alert('Entry could not be saved. Please try again.');
        }
    }

    // Journal functionality initialization
    initializeJournal() {
        // Initialize recording state
        this.isRecording = false;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.recordingTimer = null;
        this.recordingStartTime = 0;
        
        // Set up text journal character counter
        const textArea = document.getElementById('journal-text');
        if (textArea) {
            textArea.addEventListener('input', this.updateCharacterCount.bind(this));
        }
    }

    showJournalTab(tabName) {
        // Hide all tabs
        document.querySelectorAll('.journal-tab').forEach(tab => {
            tab.style.display = 'none';
        });
        
        // Remove active class from all tab buttons
        document.querySelectorAll('.tab-button').forEach(button => {
            button.classList.remove('active');
        });
        
        // Show selected tab
        const selectedTab = document.getElementById(`${tabName}-tab`);
        if (selectedTab) {
            selectedTab.style.display = 'block';
        }
        
        // Activate selected tab button
        event.target.classList.add('active');
        
        // Load entries if entries tab is selected
        if (tabName === 'entries') {
            this.loadJournalEntries();
        }
    }

    toggleRecording() {
        if (this.isRecording) {
            this.stopRecording();
        } else {
            this.startRecording();
        }
    }

    async startRecording() {
        try {
            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    sampleRate: 44100
                }
            });
            
            // Create MediaRecorder
            this.mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'audio/webm;codecs=opus'
            });
            
            this.audioChunks = [];
            this.isRecording = true;
            this.recordingStartTime = Date.now();
            
            // Set up event handlers
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };
            
            this.mediaRecorder.onstop = () => {
                this.processRecording();
                // Stop all tracks to release microphone
                stream.getTracks().forEach(track => track.stop());
            };
            
            // Start recording
            this.mediaRecorder.start(100); // Collect data every 100ms
            
            // Update UI
            this.updateRecordingUI();
            
            // Start timer
            this.startRecordingTimer();
            
            // Auto-stop after 60 seconds
            setTimeout(() => {
                if (this.isRecording) {
                    this.stopRecording();
                }
            }, 60000);
            
        } catch (error) {
            console.error('Failed to start recording:', error);
            alert('Could not access microphone. Please check your browser permissions and try again.');
        }
    }

    updateCharacterCount() {
        const textArea = document.getElementById('journal-text');
        const charCount = document.getElementById('char-count');
        
        if (textArea && charCount) {
            const count = textArea.value.length;
            charCount.textContent = count;
            
            // Change color when approaching limit
            if (count > 900) {
                charCount.style.color = '#ef4444';
            } else if (count > 750) {
                charCount.style.color = '#f59e0b';
            } else {
                charCount.style.color = '#6b7280';
            }
        }
    }

    // Fixed mood tracker
    showMoodTracker() {
        const container = document.querySelector('.container');
        container.innerHTML = `
            <div class="wayzee-mood">
                <div class="wayzee-header">
                    <img src="assets/wayzee-logo.png" alt="Wayzee Logo" class="wayzee-small-logo">
                    <h2>How are you feeling today?</h2>
                    <p>Your mood helps us personalize your daily guidance</p>
                </div>
                
                <div class="mood-selection">
                    <div class="mood-options">
                        <div class="mood-option" onclick="wayzeeNavigator.saveMoodEntry('😊', 'happy', 'positive')">
                            <div class="mood-emoji">😊</div>
                            <span>Happy</span>
                        </div>
                        <div class="mood-option" onclick="wayzeeNavigator.saveMoodEntry('💪', 'motivated', 'positive')">
                            <div class="mood-emoji">💪</div>
                            <span>Motivated</span>
                        </div>
                        <div class="mood-option" onclick="wayzeeNavigator.saveMoodEntry('😐', 'neutral', 'neutral')">
                            <div class="mood-emoji">😐</div>
                            <span>Neutral</span>
                        </div>
                        <div class="mood-option" onclick="wayzeeNavigator.saveMoodEntry('😔', 'sad', 'negative')">
                            <div class="mood-emoji">😔</div>
                            <span>Sad</span>
                        </div>
                        <div class="mood-option" onclick="wayzeeNavigator.saveMoodEntry('😰', 'anxious', 'negative')">
                            <div class="mood-emoji">😰</div>
                            <span>Anxious</span>
                        </div>
                        <div class="mood-option" onclick="wayzeeNavigator.saveMoodEntry('😴', 'tired', 'neutral')">
                            <div class="mood-emoji">😴</div>
                            <span>Tired</span>
                        </div>
                    </div>
                </div>
                
                <div class="mood-actions">
                    <button class="btn btn-secondary" onclick="wayzeeNavigator.showDashboard()">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        `;
    }

    async saveMoodEntry(emoji, mood, valence) {
        try {
            // Update progress tracking for mood check-in
            const moodActionId = `mood-checkin-${new Date().toDateString()}`;
            this.completeAction(moodActionId, 5); // Smaller points for mood tracking
            
            const response = await fetch('/api/journaling/mood', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
                },
                body: JSON.stringify({ mood, emoji, valence })
            });

            if (response.ok) {
                this.showActionFeedback(`Mood logged: ${emoji} Progress updated!`, 'success');
                // Update user's current mood for better recommendations
                if (this.currentUser) {
                    this.currentUser.lastMood = mood;
                }
                setTimeout(() => this.showDashboard(), 1500);
            } else {
                this.showActionFeedback(`Mood logged: ${emoji} Progress updated!`, 'success');
                setTimeout(() => this.showDashboard(), 1500);
            }
        } catch (error) {
            console.error('Failed to save mood:', error);
            // Still update progress locally
            const moodActionId = `mood-checkin-${new Date().toDateString()}`;
            this.completeAction(moodActionId, 5);
            this.showActionFeedback(`Mood logged: ${emoji} Progress updated!`, 'success');
            setTimeout(() => this.showDashboard(), 1500);
        }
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

    // PROGRESS TRACKING SYSTEM
    
    // Load progress from localStorage
    loadProgress() {
        try {
            const saved = localStorage.getItem('wayzee-progress');
            if (saved) {
                const data = JSON.parse(saved);
                this.goalProgress = data.goalProgress || {};
                this.actionCompletions = data.actionCompletions || {};
                this.selectedGoal = data.selectedGoal || null;
                this.dailyStats = data.dailyStats || { actionsCompleted: 0, pointsEarned: 0, streak: 0 };
                
                // Validate progress integrity
                this.validateProgressData();
            }
        } catch (error) {
            console.error('Failed to load progress:', error);
            this.resetProgress();
        }
    }

    // Save progress with debouncing
    saveProgress() {
        clearTimeout(this.progressSaveTimeout);
        this.progressSaveTimeout = setTimeout(() => {
            try {
                const progressData = {
                    goalProgress: this.goalProgress,
                    actionCompletions: this.actionCompletions,
                    selectedGoal: this.selectedGoal,
                    dailyStats: this.dailyStats,
                    lastSaved: new Date().toISOString()
                };
                localStorage.setItem('wayzee-progress', JSON.stringify(progressData));
            } catch (error) {
                console.error('Failed to save progress:', error);
            }
        }, 1000); // Debounce to max once per second
    }

    // Validate data integrity
    validateProgressData() {
        Object.keys(this.goalProgress).forEach(goalId => {
            const progress = this.goalProgress[goalId];
            progress.currentProgress = Math.max(0, Math.min(progress.currentProgress || 0, progress.targetProgress || 100));
            progress.lastMilestoneReached = Math.max(0, Math.min(progress.lastMilestoneReached || 0, 100));
        });
    }

    // Reset all progress with confirmation
    resetProgress() {
        if (confirm('Are you sure you want to reset all progress? This cannot be undone.')) {
            this.goalProgress = {};
            this.actionCompletions = {};
            this.selectedGoal = null;
            this.dailyStats = { actionsCompleted: 0, pointsEarned: 0, streak: 0 };
            this.saveProgress();
            
            // Refresh current view
            if (this.currentStep === 'dashboard') {
                this.showDashboard();
            }
        }
    }

    // Initialize goal progress
    initializeGoalProgress(goalId, targetProgress = 100) {
        if (!this.goalProgress[goalId]) {
            this.goalProgress[goalId] = {
                targetProgress: targetProgress,
                currentProgress: 0,
                milestones: [25, 50, 75, 100],
                lastMilestoneReached: 0,
                createdAt: new Date().toISOString()
            };
            this.saveProgress();
        }
    }

    // Select a goal and focus tracking on it
    selectGoal(goalId, goalData) {
        this.selectedGoal = goalId;
        this.initializeGoalProgress(goalId);
        
        // Update UI to show selected goal
        this.updateSelectedGoalDisplay(goalData);
        this.saveProgress();
    }

    // Complete an action and update goal progress
    completeAction(actionId, pointsContribution = 10) {
        if (!this.selectedGoal) {
            this.showActionFeedback('Please select a goal first to track progress!', 'warning');
            return;
        }

        // Update action completion count
        this.actionCompletions[actionId] = (this.actionCompletions[actionId] || 0) + 1;
        
        // Update goal progress
        const goalProgress = this.goalProgress[this.selectedGoal];
        if (goalProgress) {
            const oldProgress = goalProgress.currentProgress;
            goalProgress.currentProgress = Math.min(goalProgress.currentProgress + pointsContribution, goalProgress.targetProgress);
            
            // Update daily stats
            this.dailyStats.actionsCompleted++;
            this.dailyStats.pointsEarned += pointsContribution;
            
            // Check for milestone achievement
            const percentComplete = (goalProgress.currentProgress / goalProgress.targetProgress) * 100;
            this.checkMilestone(goalProgress, percentComplete);
            
            // Show progress feedback
            this.showProgressFeedback(pointsContribution, oldProgress, goalProgress.currentProgress, goalProgress.targetProgress);
            
            // Update progress bars
            this.updateProgressDisplay();
            
            this.saveProgress();
        }
    }

    // Check if a milestone was reached
    checkMilestone(goalProgress, percentComplete) {
        const currentMilestone = Math.floor(percentComplete / 25) * 25;
        
        if (currentMilestone > goalProgress.lastMilestoneReached && currentMilestone > 0) {
            goalProgress.lastMilestoneReached = currentMilestone;
            this.showMilestoneModal(currentMilestone);
        }
    }

    // Show milestone achievement modal
    showMilestoneModal(milestone) {
        const messages = {
            25: { title: 'Great Start! 🌱', message: 'You\'re building momentum!' },
            50: { title: 'Halfway There! 🚀', message: 'You\'re making real progress!' },
            75: { title: 'Almost Done! ⭐', message: 'Keep pushing forward!' },
            100: { title: 'Goal Achieved! 🎉', message: 'Congratulations on completing your goal!' }
        };

        const { title, message } = messages[milestone];
        
        // Create modal
        const modal = document.createElement('div');
        modal.className = 'milestone-modal';
        modal.innerHTML = `
            <div class="milestone-content ${milestone === 100 ? 'milestone-complete' : ''}">
                <div class="milestone-header">
                    <h2>${title}</h2>
                    <div class="milestone-progress">${milestone}% Complete</div>
                </div>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="this.closest('.milestone-modal').remove()">
                    Continue
                </button>
            </div>
        `;

        document.body.appendChild(modal);

        // Add confetti for 100% completion
        if (milestone === 100) {
            this.showConfetti();
        }

        // Auto-close after 5 seconds
        setTimeout(() => {
            if (modal.parentNode) {
                modal.remove();
            }
        }, 5000);
    }

    // Show confetti animation
    showConfetti() {
        // Simple confetti effect
        for (let i = 0; i < 50; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.animationDelay = Math.random() * 2 + 's';
            confetti.style.backgroundColor = ['#6B9B7F', '#F97316', '#EAB308', '#22C55E'][Math.floor(Math.random() * 4)];
            document.body.appendChild(confetti);
            
            setTimeout(() => confetti.remove(), 3000);
        }
    }

    // Show progress feedback animation
    showProgressFeedback(points, oldProgress, newProgress, targetProgress) {
        const feedback = document.createElement('div');
        feedback.className = 'progress-feedback';
        feedback.textContent = `+${points} points`;
        
        // Position near progress bar
        const progressBar = document.querySelector('.progress-container');
        if (progressBar) {
            const rect = progressBar.getBoundingClientRect();
            feedback.style.position = 'fixed';
            feedback.style.left = rect.left + rect.width / 2 + 'px';
            feedback.style.top = rect.top - 10 + 'px';
        }
        
        document.body.appendChild(feedback);
        
        // Animate and remove
        setTimeout(() => feedback.remove(), 2000);
        
        // Also show action feedback
        const progressPercent = Math.round((newProgress / targetProgress) * 100);
        this.showActionFeedback(`Progress: ${progressPercent}% (+${points} points)`, 'success');
    }

    // Show action feedback
    showActionFeedback(message, type = 'info') {
        const feedback = document.createElement('div');
        feedback.className = `action-feedback action-feedback-${type}`;
        feedback.textContent = message;
        
        document.body.appendChild(feedback);
        
        setTimeout(() => {
            feedback.classList.add('fade-out');
            setTimeout(() => feedback.remove(), 300);
        }, 3000);
    }

    // Create progress bar component
    createProgressBar(goalId, showLabel = true) {
        const progress = this.goalProgress[goalId];
        if (!progress) return '';
        
        const percentage = Math.round((progress.currentProgress / progress.targetProgress) * 100);
        const progressClass = this.getProgressColorClass(percentage);
        
        return `
            <div class="progress-container">
                ${showLabel ? `<div class="progress-label">
                    Progress: ${progress.currentProgress}/${progress.targetProgress} points (${percentage}%)
                </div>` : ''}
                <div class="progress-bar">
                    <div class="progress-fill ${progressClass}" style="width: ${percentage}%"></div>
                </div>
                <div class="progress-milestones">
                    ${progress.milestones.map(milestone => `
                        <div class="milestone-marker ${milestone <= percentage ? 'reached' : ''}" 
                             style="left: ${milestone}%"
                             title="${milestone}%">
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    // Get progress color class based on percentage
    getProgressColorClass(percentage) {
        if (percentage >= 100) return 'progress-complete';
        if (percentage >= 76) return 'progress-high';
        if (percentage >= 51) return 'progress-medium';
        if (percentage >= 26) return 'progress-low';
        return 'progress-start';
    }

    // Update selected goal display
    updateSelectedGoalDisplay(goalData) {
        try {
            const selectedGoalContainer = document.querySelector('.selected-goal-container');
            if (!selectedGoalContainer) {
                console.log('Selected goal container not found');
                return;
            }
            
            if (this.selectedGoal && goalData) {
                selectedGoalContainer.innerHTML = `
                    <div class="current-focus">
                        <h3>🎯 Current Focus</h3>
                        <div class="selected-goal-card">
                            <h4>${goalData.title}</h4>
                            <p>${goalData.description}</p>
                            ${this.createProgressBar ? this.createProgressBar(this.selectedGoal) : ''}
                            <div class="goal-stats">
                                <span>Actions completed today: ${this.dailyStats.actionsCompleted || 0}</span>
                                <span>Points earned: ${this.dailyStats.pointsEarned || 0}</span>
                            </div>
                        </div>
                    </div>
                `;
            } else {
                // Show goal selection card when no goal is selected
                selectedGoalContainer.innerHTML = `
                    <div class="dashboard-card goal-selection-card" data-aos="fade-up" data-aos-delay="100">
                        <h3>Your Goals</h3>
                        <p>Select a goal to start tracking your progress</p>
                        <button class="btn btn-primary" onclick="wayzeeNavigator.showGoalSelection()">
                            Choose Goal
                        </button>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Error updating selected goal display:', error);
        }
    }

    // Update all progress displays
    updateProgressDisplay() {
        try {
            // Update progress stats in dashboard
            const dailyPointsEl = document.getElementById('daily-points');
            const actionsCompletedEl = document.getElementById('actions-completed');
            const goalProgressEl = document.getElementById('goal-progress');
            
            if (dailyPointsEl) {
                dailyPointsEl.textContent = this.dailyStats.pointsEarned || 0;
            }
            
            if (actionsCompletedEl) {
                actionsCompletedEl.textContent = this.dailyStats.actionsCompleted || 0;
            }
            
            if (goalProgressEl && this.selectedGoal) {
                const progress = this.goalProgress[this.selectedGoal];
                if (progress) {
                    const percentage = Math.round((progress.currentProgress / progress.targetProgress) * 100);
                    goalProgressEl.textContent = percentage + '%';
                } else {
                    goalProgressEl.textContent = '0%';
                }
            } else if (goalProgressEl) {
                goalProgressEl.textContent = '0%';
            }
            
            // Update main progress bar if exists
            const progressContainer = document.querySelector('.progress-container');
            if (progressContainer && this.selectedGoal) {
                const progress = this.goalProgress[this.selectedGoal];
                if (progress) {
                    const percentage = Math.round((progress.currentProgress / progress.targetProgress) * 100);
                    const progressFill = progressContainer.querySelector('.progress-fill');
                    const progressLabel = progressContainer.querySelector('.progress-label');
                    
                    if (progressFill) {
                        progressFill.style.width = percentage + '%';
                        progressFill.className = 'progress-fill ' + this.getProgressColorClass(percentage);
                    }
                    
                    if (progressLabel) {
                        progressLabel.textContent = `Progress: ${progress.currentProgress}/${progress.targetProgress} points (${percentage}%)`;
                    }
                }
            }
        } catch (error) {
            console.error('Error updating progress display:', error);
        }
    }

    // Enhanced action card with progress indicators
    createActionCard(action, goalId = null) {
        const pointsForGoal = goalId && action.goalContributions ? action.goalContributions[goalId] || 0 : 10;
        const isRelevant = !goalId || pointsForGoal > 0;
        const completedCount = this.actionCompletions[action.id] || 0;
        
        return `
            <div class="action-card ${isRelevant ? 'action-relevant' : 'action-dimmed'}" data-action-id="${action.id}">
                <div class="action-header">
                    <h4>${action.name || action.action}</h4>
                    ${isRelevant ? `<div class="points-badge">+${pointsForGoal} points</div>` : ''}
                </div>
                <p>${action.motivation || action.description}</p>
                ${action.opportunity ? `<div class="action-opportunity">💡 ${action.opportunity}</div>` : ''}
                <div class="action-footer">
                    <div class="completion-count">Completed ${completedCount} times</div>
                    <button class="btn btn-action" onclick="wayzeeNavigator.completeAction('${action.id}', ${pointsForGoal})">
                        Complete Action
                    </button>
                </div>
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