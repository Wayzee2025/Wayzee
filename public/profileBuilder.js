// profileBuilder.js - Enhanced Profile Building System
class ProfileBuilder {
    constructor(database) {
        this.db = database;
        this.currentProfile = this.createDefaultProfile();
    }

    async initializeProfile() {
        // Try to load existing profile first
        await this.loadProfile();
        return this.currentProfile;
    }

    createDefaultProfile() {
        return {
            id: 'main',
            userId: 'user_' + Date.now(),
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
            
            // Core personality traits
            personality: {
                learningStyle: null,
                goalApproach: null,
                energySource: null,
                selfAwareness: null,
                relationshipSkills: null,
                challengeResponse: null,
                communicationStyle: null,
                decisionMaking: null,
                stressManagement: null,
                motivationDrivers: null
            },
            
            // Values and blockers
            coreValues: [],
            developmentAreas: [],
            blockers: [],
            
            // Inferred traits
            inferredTraits: {
                challengeComfort: 'medium',
                socialOrientation: 'balanced',
                structurePreference: 'moderate',
                innovationLevel: 'moderate',
                emotionalIntelligence: 'developing'
            },
            
            // Interaction metrics
            metrics: {
                totalInteractions: 0,
                journalEntries: 0,
                goalsSet: 0,
                goalsCompleted: 0,
                recommendationsAccepted: 0,
                recommendationsRejected: 0,
                assessmentCompletions: 0
            },
            
            // Engagement patterns
            engagement: {
                preferredTimeOfDay: null,
                sessionLength: 'medium',
                interactionFrequency: 'beginning',
                lastActiveDate: new Date().toISOString(),
                streakDays: 0
            }
        };
    }

    async loadProfile() {
        try {
            const result = await wayzeeDB.get('userProfile', 'main');
            if (result) {
                this.currentProfile = result;
                return result;
            }
            // Save initial profile to database
            await this.saveProfile();
            return this.currentProfile;
        } catch (error) {
            console.error('Error loading profile:', error);
            // Ensure we have a valid profile even if loading fails
            this.currentProfile = this.createDefaultProfile();
            return this.currentProfile;
        }
    }

    async saveProfile() {
        try {
            this.currentProfile.lastUpdated = new Date().toISOString();
            await wayzeeDB.store('userProfile', this.currentProfile);
            return true;
        } catch (error) {
            console.error('Error saving profile:', error);
            return false;
        }
    }

    updatePersonalityTrait(trait, value) {
        this.currentProfile.personality[trait] = value;
        this.analyzePersonality();
        this.saveProfile();
    }

    analyzePersonality() {
        const personality = this.currentProfile.personality;
        const traits = this.currentProfile.inferredTraits;
        
        // Analyze challenge comfort
        if (personality.challengeResponse) {
            switch (personality.challengeResponse) {
                case 'strategic_planning':
                case 'learn_adapt':
                    traits.challengeComfort = 'high';
                    break;
                case 'seek_support':
                case 'break_down':
                    traits.challengeComfort = 'medium';
                    break;
                default:
                    traits.challengeComfort = 'medium';
            }
        }

        // Analyze social orientation
        if (personality.energySource) {
            switch (personality.energySource) {
                case 'social_interaction':
                    traits.socialOrientation = 'extroverted';
                    break;
                case 'internal_reflection':
                    traits.socialOrientation = 'introverted';
                    break;
                default:
                    traits.socialOrientation = 'balanced';
            }
        }

        // Analyze structure preference
        if (personality.learningStyle) {
            switch (personality.learningStyle) {
                case 'structured':
                case 'analytical':
                    traits.structurePreference = 'high';
                    break;
                case 'experiential':
                    traits.structurePreference = 'low';
                    break;
                default:
                    traits.structurePreference = 'moderate';
            }
        }

        // Determine development areas based on responses
        this.identifyDevelopmentAreas();
    }

    identifyDevelopmentAreas() {
        const personality = this.currentProfile.personality;
        const areas = [];

        // Emotional intelligence focus
        if (personality.selfAwareness === 'cognitive_awareness' || 
            personality.relationshipSkills === 'empathy') {
            areas.push('emotional_intelligence');
        }

        // Communication focus
        if (personality.relationshipSkills === 'authentic_communication' || 
            personality.communicationStyle === 'clear_direct') {
            areas.push('communication');
        }

        // Leadership focus
        if (personality.decisionMaking === 'collaborative' || 
            personality.challengeResponse === 'seek_support') {
            areas.push('leadership');
        }

        // Resilience focus
        if (personality.stressManagement === 'mindfulness' || 
            personality.challengeResponse === 'learn_adapt') {
            areas.push('resilience');
        }

        // Creativity focus
        if (personality.energySource === 'variety' || 
            personality.learningStyle === 'experiential') {
            areas.push('creativity');
        }

        // Mindfulness focus
        if (personality.selfAwareness === 'physical_signals' || 
            personality.stressManagement === 'mindfulness') {
            areas.push('mindfulness');
        }

        // Ensure at least 2 areas
        if (areas.length < 2) {
            areas.push('emotional_intelligence', 'communication');
        }

        this.currentProfile.developmentAreas = [...new Set(areas)].slice(0, 4);
    }

    async recordInteraction(type, data) {
        const interaction = {
            type: type,
            timestamp: new Date().toISOString(),
            data: data,
            userId: this.currentProfile.userId
        };

        try {
            await wayzeeDB.store('interactions', interaction);
            this.currentProfile.metrics.totalInteractions++;
            
            // Update specific metrics
            if (type === 'journal_entry') {
                this.currentProfile.metrics.journalEntries++;
            } else if (type === 'goal_set') {
                this.currentProfile.metrics.goalsSet++;
            } else if (type === 'goal_completed') {
                this.currentProfile.metrics.goalsCompleted++;
            } else if (type === 'recommendation_accepted') {
                this.currentProfile.metrics.recommendationsAccepted++;
            } else if (type === 'recommendation_rejected') {
                this.currentProfile.metrics.recommendationsRejected++;
            }

            await this.saveProfile();
            return true;
        } catch (error) {
            console.error('Error recording interaction:', error);
            return false;
        }
    }

    getPersonalityProfile() {
        if (!this.currentProfile) {
            return {
                coreValues: [],
                developmentAreas: [],
                inferredTraits: {},
                personality: {},
                metrics: {}
            };
        }
        
        return {
            coreValues: this.currentProfile.coreValues || [],
            developmentAreas: this.currentProfile.developmentAreas || [],
            inferredTraits: this.currentProfile.inferredTraits || {},
            personality: this.currentProfile.personality || {},
            metrics: this.currentProfile.metrics || {}
        };
    }

    isProfileComplete() {
        const personality = this.currentProfile.personality;
        const requiredFields = ['learningStyle', 'goalApproach', 'energySource', 'selfAwareness'];
        return requiredFields.every(field => personality[field] !== null);
    }
}

// Global profile builder instance
let profileBuilder;