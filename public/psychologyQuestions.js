// psychologyQuestions.js - Research-Based Assessment System
class PsychologyQuestions {
    constructor() {
        this.questions = this.initializeQuestions();
        this.currentQuestionIndex = 0;
        this.responses = {};
    }

    initializeQuestions() {
        return [
            {
                id: 'learning_style',
                number: 1,
                title: "How do you prefer to learn new skills?",
                description: "Understanding your learning style helps us recommend the most effective growth strategies for you.",
                category: 'personality',
                type: 'single_choice',
                options: [
                    {
                        value: 'experiential',
                        title: 'Learning by doing',
                        description: 'I learn best through hands-on experience and practice',
                        icon: '🎯'
                    },
                    {
                        value: 'analytical',
                        title: 'Deep analysis',
                        description: 'I prefer to understand the theory and principles first',
                        icon: '🔍'
                    },
                    {
                        value: 'social',
                        title: 'Learning with others',
                        description: 'I learn best through discussion and collaboration',
                        icon: '👥'
                    },
                    {
                        value: 'structured',
                        title: 'Step-by-step guidance',
                        description: 'I prefer clear, organized learning paths',
                        icon: '📋'
                    }
                ]
            },
            {
                id: 'goal_approach',
                number: 2,
                title: "What's your natural approach to achieving goals?",
                description: "This helps us understand how to structure your personal development journey.",
                category: 'personality',
                type: 'single_choice',
                options: [
                    {
                        value: 'systematic',
                        title: 'Systematic planner',
                        description: 'I break down goals into detailed steps and timelines',
                        icon: '📊'
                    },
                    {
                        value: 'adaptive',
                        title: 'Adaptive achiever',
                        description: 'I adjust my approach based on what I learn along the way',
                        icon: '🔄'
                    },
                    {
                        value: 'intuitive',
                        title: 'Intuitive pursuer',
                        description: 'I follow my instincts and energy to guide my actions',
                        icon: '✨'
                    },
                    {
                        value: 'collaborative',
                        title: 'Collaborative achiever',
                        description: 'I achieve goals best when working with others',
                        icon: '🤝'
                    }
                ]
            },
            {
                id: 'energy_source',
                number: 3,
                title: "Where do you get your energy for personal growth?",
                description: "Understanding your energy patterns helps us recommend the right activities at the right times.",
                category: 'personality',
                type: 'single_choice',
                options: [
                    {
                        value: 'internal_reflection',
                        title: 'Internal reflection',
                        description: 'I gain energy from quiet contemplation and self-analysis',
                        icon: '🧘'
                    },
                    {
                        value: 'social_interaction',
                        title: 'Social interaction',
                        description: 'I get energized by connecting and sharing with others',
                        icon: '🌟'
                    },
                    {
                        value: 'achievement',
                        title: 'Achievement and progress',
                        description: 'I feel energized by completing tasks and seeing results',
                        icon: '🎯'
                    },
                    {
                        value: 'variety',
                        title: 'Variety and novelty',
                        description: 'I get energy from trying new things and changing approaches',
                        icon: '🎨'
                    }
                ]
            },
            {
                id: 'self_awareness',
                number: 4,
                title: "How do you typically recognize when you're feeling stressed or overwhelmed?",
                description: "Self-awareness is the foundation of emotional intelligence and personal growth.",
                category: 'emotional_intelligence',
                type: 'single_choice',
                options: [
                    {
                        value: 'physical_signals',
                        title: 'Physical sensations',
                        description: 'I notice tension, fatigue, or other body signals first',
                        icon: '💪'
                    },
                    {
                        value: 'emotional_changes',
                        title: 'Emotional shifts',
                        description: 'I recognize changes in my mood and emotional state',
                        icon: '❤️'
                    },
                    {
                        value: 'behavioral_patterns',
                        title: 'Behavioral changes',
                        description: 'I notice changes in my actions, habits, or responses',
                        icon: '🔄'
                    },
                    {
                        value: 'cognitive_awareness',
                        title: 'Thought patterns',
                        description: 'I recognize when my thinking becomes negative or scattered',
                        icon: '🧠'
                    }
                ]
            },
            {
                id: 'relationship_skills',
                number: 5,
                title: "What's your greatest strength in building meaningful relationships?",
                description: "Strong relationships are crucial for both personal fulfillment and professional success.",
                category: 'emotional_intelligence',
                type: 'single_choice',
                options: [
                    {
                        value: 'active_listening',
                        title: 'Active listening',
                        description: 'I excel at truly hearing and understanding others',
                        icon: '👂'
                    },
                    {
                        value: 'empathy',
                        title: 'Empathy and understanding',
                        description: 'I naturally understand how others feel and think',
                        icon: '💝'
                    },
                    {
                        value: 'authentic_communication',
                        title: 'Authentic communication',
                        description: 'I express myself honestly and encourage others to do the same',
                        icon: '💬'
                    },
                    {
                        value: 'conflict_resolution',
                        title: 'Conflict resolution',
                        description: 'I help navigate disagreements and find common ground',
                        icon: '🤝'
                    }
                ]
            },
            {
                id: 'challenge_response',
                number: 6,
                title: "When facing a significant challenge, what's your typical first response?",
                description: "Your response to challenges reveals your mindset and helps us recommend the right level of stretch goals.",
                category: 'mindset',
                type: 'single_choice',
                options: [
                    {
                        value: 'strategic_planning',
                        title: 'Strategic planning',
                        description: 'I analyze the situation and create a detailed plan',
                        icon: '🎯'
                    },
                    {
                        value: 'seek_support',
                        title: 'Seek support',
                        description: 'I reach out to others for advice and collaboration',
                        icon: '🤝'
                    },
                    {
                        value: 'learn_adapt',
                        title: 'Learn and adapt',
                        description: 'I focus on what I can learn from the challenge',
                        icon: '📚'
                    },
                    {
                        value: 'break_down',
                        title: 'Break it down',
                        description: 'I divide the challenge into smaller, manageable parts',
                        icon: '🔧'
                    }
                ]
            }
        ];
    }

    getCurrentQuestion() {
        return this.questions[this.currentQuestionIndex] || null;
    }

    getProgress() {
        return {
            current: this.currentQuestionIndex + 1,
            total: this.questions.length,
            percentage: Math.round(((this.currentQuestionIndex + 1) / this.questions.length) * 100)
        };
    }

    recordResponse(questionId, response) {
        this.responses[questionId] = {
            response: response,
            timestamp: new Date().toISOString()
        };
    }

    nextQuestion() {
        if (this.currentQuestionIndex < this.questions.length - 1) {
            this.currentQuestionIndex++;
            return this.getCurrentQuestion();
        }
        return null;
    }

    previousQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            return this.getCurrentQuestion();
        }
        return null;
    }

    getAllResponses() {
        return this.responses;
    }

    isComplete() {
        return this.currentQuestionIndex >= this.questions.length;
    }
}

// Global psychology questions instance
let psychologyQuestions;