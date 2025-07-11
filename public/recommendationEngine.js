// recommendationEngine.js - Intelligent Recommendation System
class RecommendationEngine {
    constructor(profileBuilder) {
        this.profileBuilder = profileBuilder;
        this.recommendations = [];
    }

    generateRecommendations() {
        const profile = this.profileBuilder.getPersonalityProfile();
        const recommendations = [];
        
        // Generate goal recommendations
        if (goalRecommendations) {
            const goalRecs = goalRecommendations.generatePersonalizedGoals(profile, 3);
            recommendations.push(...goalRecs.map(goal => ({
                ...goal,
                type: 'goal',
                priority: 'high'
            })));
        }

        // Generate activity recommendations
        const activityRecs = this.generateActivityRecommendations(profile);
        recommendations.push(...activityRecs);

        // Generate resource recommendations
        const resourceRecs = this.generateResourceRecommendations(profile);
        recommendations.push(...resourceRecs);

        this.recommendations = recommendations;
        return recommendations;
    }

    generateActivityRecommendations(profile) {
        const activities = [];
        const { personality, inferredTraits } = profile;

        // Recommend based on energy source
        if (personality.energySource === 'internal_reflection') {
            activities.push({
                id: 'daily_reflection',
                title: 'Daily Reflection Practice',
                description: 'Spend 10 minutes each morning reflecting on your intentions and 10 minutes each evening reviewing your day',
                type: 'activity',
                category: 'mindfulness',
                difficulty: 'beginner',
                timeframe: '15 days',
                priority: 'medium'
            });
        }

        if (personality.energySource === 'social_interaction') {
            activities.push({
                id: 'conversation_practice',
                title: 'Meaningful Conversation Challenge',
                description: 'Have one meaningful conversation daily focused on learning something new about someone',
                type: 'activity',
                category: 'communication',
                difficulty: 'beginner',
                timeframe: '21 days',
                priority: 'medium'
            });
        }

        // Recommend based on learning style
        if (personality.learningStyle === 'experiential') {
            activities.push({
                id: 'skill_experiment',
                title: 'Weekly Skill Experiment',
                description: 'Try a new skill or approach for 2 hours each week, focusing on learning through practice',
                type: 'activity',
                category: 'creativity',
                difficulty: 'intermediate',
                timeframe: '30 days',
                priority: 'medium'
            });
        }

        return activities;
    }

    generateResourceRecommendations(profile) {
        const resources = [];
        const { developmentAreas } = profile;

        // Recommend resources based on development areas
        if (developmentAreas.includes('emotional_intelligence')) {
            resources.push({
                id: 'ei_resources',
                title: 'Emotional Intelligence Resources',
                description: 'Curated collection of articles, videos, and exercises to develop your emotional intelligence',
                type: 'resource',
                category: 'emotional_intelligence',
                priority: 'low',
                items: [
                    'TED Talk: "The Gift and Power of Emotional Courage" by Susan David',
                    'Article: "Four Domains of Emotional Intelligence" by Daniel Goleman',
                    'Exercise: Daily emotion labeling practice'
                ]
            });
        }

        if (developmentAreas.includes('communication')) {
            resources.push({
                id: 'communication_resources',
                title: 'Communication Mastery Resources',
                description: 'Tools and techniques to improve your communication effectiveness',
                type: 'resource',
                category: 'communication',
                priority: 'low',
                items: [
                    'Book: "Crucial Conversations" by Kerry Patterson',
                    'Exercise: PREP method practice (Point, Reason, Example, Point)',
                    'Video: "How to Speak So That People Want to Listen" by Julian Treasure'
                ]
            });
        }

        return resources;
    }

    getRecommendationsByType(type) {
        return this.recommendations.filter(rec => rec.type === type);
    }

    getRecommendationsByPriority(priority) {
        return this.recommendations.filter(rec => rec.priority === priority);
    }

    async acceptRecommendation(recommendationId) {
        await this.profileBuilder.recordInteraction('recommendation_accepted', {
            recommendationId: recommendationId,
            timestamp: new Date().toISOString()
        });
    }

    async rejectRecommendation(recommendationId) {
        await this.profileBuilder.recordInteraction('recommendation_rejected', {
            recommendationId: recommendationId,
            timestamp: new Date().toISOString()
        });
    }
}

// Global recommendation engine instance
let recommendationEngine;