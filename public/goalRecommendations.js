// goalRecommendations.js - Evidence-Based Goal Recommendations
class GoalRecommendations {
    constructor() {
        this.goalTemplates = this.initializeGoalTemplates();
    }

    initializeGoalTemplates() {
        return {
            // Emotional Intelligence Goals
            emotional_intelligence: [
                {
                    id: 'self_awareness_foundations',
                    title: 'Build Self-Awareness Foundations',
                    description: 'Develop deeper understanding of your emotions, triggers, and patterns through structured reflection',
                    category: 'emotional_intelligence',
                    difficulty: 'beginner',
                    timeframe: '30 days',
                    evidence: 'Self-awareness training increases emotional regulation by 25% and decision-making quality by 12%',
                    milestones: [
                        'Week 1: Daily emotion check-ins (5 minutes)',
                        'Week 2: Identify personal triggers and patterns',
                        'Week 3: Practice naming emotions with precision',
                        'Week 4: Develop personal emotional vocabulary'
                    ]
                },
                {
                    id: 'empathy_enhancement',
                    title: 'Enhance Empathetic Understanding',
                    description: 'Strengthen your ability to understand and connect with others\' perspectives',
                    category: 'emotional_intelligence',
                    difficulty: 'intermediate',
                    timeframe: '45 days',
                    evidence: 'Empathy training improves relationship satisfaction by 40% and team performance by 18%',
                    milestones: [
                        'Week 1-2: Practice active listening in daily conversations',
                        'Week 3-4: Perspective-taking exercises with different viewpoints',
                        'Week 5-6: Apply empathy in challenging interpersonal situations'
                    ]
                }
            ],

            // Communication Goals
            communication: [
                {
                    id: 'clear_communication',
                    title: 'Master Clear Communication',
                    description: 'Develop the ability to express ideas clearly and persuasively in any context',
                    category: 'communication',
                    difficulty: 'intermediate',
                    timeframe: '60 days',
                    evidence: 'Clear communication training increases workplace effectiveness by 35% and reduces misunderstandings by 50%',
                    milestones: [
                        'Week 1-2: Practice the "PREP" structure (Point, Reason, Example, Point)',
                        'Week 3-4: Record and analyze your communication patterns',
                        'Week 5-6: Apply structured communication in meetings',
                        'Week 7-8: Seek feedback and refine your approach'
                    ]
                },
                {
                    id: 'difficult_conversations',
                    title: 'Navigate Difficult Conversations',
                    description: 'Build confidence in addressing conflicts and challenging topics constructively',
                    category: 'communication',
                    difficulty: 'advanced',
                    timeframe: '90 days',
                    evidence: 'Conflict resolution skills training reduces workplace stress by 30% and improves team cohesion by 45%',
                    milestones: [
                        'Week 1-3: Learn the "DESC" method (Describe, Express, Specify, Consequences)',
                        'Week 4-6: Practice with low-stakes conversations',
                        'Week 7-9: Apply to moderate-stakes situations',
                        'Week 10-12: Handle high-stakes difficult conversations'
                    ]
                }
            ],

            // Leadership Goals
            leadership: [
                {
                    id: 'influence_without_authority',
                    title: 'Develop Influence Without Authority',
                    description: 'Learn to lead and inspire others even when you\'re not in a formal leadership position',
                    category: 'leadership',
                    difficulty: 'intermediate',
                    timeframe: '75 days',
                    evidence: 'Influence skills training increases project success rates by 28% and team engagement by 22%',
                    milestones: [
                        'Week 1-2: Identify your sources of influence and credibility',
                        'Week 3-5: Practice building rapport and trust',
                        'Week 6-8: Apply persuasion techniques in group settings',
                        'Week 9-10: Lead a small initiative or project'
                    ]
                }
            ],

            // Resilience Goals
            resilience: [
                {
                    id: 'stress_reframing',
                    title: 'Transform Stress Into Strength',
                    description: 'Learn to reframe challenges as opportunities for growth and development',
                    category: 'resilience',
                    difficulty: 'beginner',
                    timeframe: '45 days',
                    evidence: 'Stress reframing reduces anxiety by 32% and increases performance under pressure by 23%',
                    milestones: [
                        'Week 1: Identify your stress signals and triggers',
                        'Week 2: Practice asking "What can this teach me?"',
                        'Week 3-4: Develop personal stress-to-strength narratives',
                        'Week 5-6: Apply reframing techniques in real-time challenges'
                    ]
                }
            ],

            // Creativity Goals
            creativity: [
                {
                    id: 'creative_problem_solving',
                    title: 'Enhance Creative Problem-Solving',
                    description: 'Develop innovative thinking patterns and breakthrough solution techniques',
                    category: 'creativity',
                    difficulty: 'intermediate',
                    timeframe: '60 days',
                    evidence: 'Creative thinking training increases innovation output by 42% and job satisfaction by 31%',
                    milestones: [
                        'Week 1-2: Practice divergent thinking exercises daily',
                        'Week 3-4: Apply "Yes, and..." mindset to challenges',
                        'Week 5-6: Use structured creativity techniques (SCAMPER, Mind Mapping)',
                        'Week 7-8: Solve a real problem using creative methods'
                    ]
                }
            ],

            // Mindfulness Goals
            mindfulness: [
                {
                    id: 'present_moment_awareness',
                    title: 'Anchor in the Present Moment',
                    description: 'Develop sustained attention and present-moment awareness',
                    category: 'mindfulness',
                    difficulty: 'beginner',
                    timeframe: '30 days',
                    evidence: 'Mindfulness practice reduces anxiety by 60% and improves focus by 14%',
                    milestones: [
                        'Week 1: 5-minute daily breathing meditation',
                        'Week 2: Mindful eating for one meal daily',
                        'Week 3: Mindful walking or movement practice',
                        'Week 4: Apply mindfulness during one challenging daily activity'
                    ]
                }
            ]
        };
    }

    generatePersonalizedGoals(personalityProfile, maxGoals = 4) {
        const recommendations = [];
        const { coreValues = [], developmentAreas = [], inferredTraits = {} } = personalityProfile || {};

        // Prioritize goals based on development areas
        if (developmentAreas && developmentAreas.length > 0) {
            developmentAreas.forEach(area => {
            if (this.goalTemplates[area]) {
                const areaGoals = this.goalTemplates[area];
                
                // Choose difficulty based on challenge comfort
                const preferredDifficulty = this.getPreferredDifficulty(inferredTraits.challengeComfort);
                const suitableGoals = areaGoals.filter(goal => 
                    goal.difficulty === preferredDifficulty || 
                    (preferredDifficulty === 'any')
                );

                if (suitableGoals.length > 0) {
                    const selectedGoal = suitableGoals[0];
                    recommendations.push({
                        ...selectedGoal,
                        personalizedReason: this.generatePersonalizationReason(selectedGoal, personalityProfile),
                        alignedValues: this.findAlignedValues(selectedGoal, coreValues),
                        adaptedFor: inferredTraits
                    });
                }
            }
            });
        }

        // If we don't have enough goals, add complementary ones
        if (recommendations.length < maxGoals) {
            const additionalGoals = this.getComplementaryGoals(personalityProfile, recommendations);
            recommendations.push(...additionalGoals.slice(0, maxGoals - recommendations.length));
        }

        return recommendations.slice(0, maxGoals);
    }

    getPreferredDifficulty(challengeComfort) {
        switch (challengeComfort) {
            case 'high': return 'intermediate';
            case 'low': return 'beginner';
            case 'medium': return 'intermediate';
            default: return 'beginner';
        }
    }

    generatePersonalizationReason(goal, profile) {
        const reasons = {
            learning_style: {
                experiential: "This goal includes hands-on practice that matches your learning-by-doing style.",
                analytical: "This goal provides clear frameworks and principles that align with your analytical approach.",
                social: "This goal includes opportunities to practice with others, which energizes you.",
                structured: "This goal offers step-by-step progression that matches your preference for organization."
            },
            energy_source: {
                achievement: "This goal provides clear milestones and measurable progress to fuel your achievement drive.",
                social_interaction: "This goal involves interpersonal skills that will enhance your social connections.",
                internal_reflection: "This goal includes self-reflection practices that align with how you gain energy.",
                variety: "This goal offers diverse approaches and techniques to keep you engaged."
            }
        };

        let reason = `This goal aligns with your personal development priorities. `;
        
        if (profile && profile.personality && profile.personality.learningStyle && reasons.learning_style[profile.personality.learningStyle]) {
            reason += reasons.learning_style[profile.personality.learningStyle];
        }
        
        if (profile && profile.personality && profile.personality.energySource && reasons.energy_source[profile.personality.energySource]) {
            reason += " " + reasons.energy_source[profile.personality.energySource];
        }

        return reason;
    }

    findAlignedValues(goal, coreValues) {
        const valueGoalAlignment = {
            autonomy: ['emotional_intelligence', 'mindfulness', 'creativity'],
            connection: ['communication', 'emotional_intelligence', 'leadership'],
            mastery: ['creativity', 'leadership', 'communication'],
            purpose: ['leadership', 'emotional_intelligence', 'resilience'],
            creativity: ['creativity', 'resilience'],
            security: ['resilience', 'mindfulness', 'emotional_intelligence']
        };

        if (!coreValues || !Array.isArray(coreValues)) {
            return [];
        }

        return coreValues.filter(value => 
            valueGoalAlignment[value] && valueGoalAlignment[value].includes(goal.category)
        );
    }

    getComplementaryGoals(profile, existingGoals) {
        const existingCategories = existingGoals.map(goal => goal.category);
        const allGoals = Object.values(this.goalTemplates).flat();
        
        return allGoals
            .filter(goal => !existingCategories.includes(goal.category))
            .filter(goal => goal.difficulty === 'beginner')
            .slice(0, 2);
    }
}

// Global goal recommendations instance
let goalRecommendations;