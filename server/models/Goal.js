const { v4: uuidv4 } = require('uuid');

/**
 * Goal model schema and validation
 */
class Goal {
  constructor(data) {
    this.id = data.id || uuidv4();
    this.userId = data.userId;
    this.text = data.text;
    this.description = data.description || null;
    this.category = data.category || 'personal_growth';
    this.status = data.status || 'active';
    this.priority = data.priority || 'medium';
    this.progress = data.progress || 0;
    this.targetDate = data.targetDate || null;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
    this.completedAt = data.completedAt || null;
    this.archivedAt = data.archivedAt || null;
    
    // AI-generated metadata
    this.aiGenerated = data.aiGenerated || false;
    this.reasoning = data.reasoning || null;
    this.recommendationScore = data.recommendationScore || null;
    
    // Related data
    this.subGoalIds = data.subGoalIds || [];
    this.relatedValues = data.relatedValues || [];
    this.relatedBlockers = data.relatedBlockers || [];
    
    // Tracking data
    this.totalWorkingSessions = data.totalWorkingSessions || 0;
    this.totalTimeSpent = data.totalTimeSpent || 0; // in minutes
    this.lastWorkedOn = data.lastWorkedOn || null;
    
    // Validate required fields
    this.validate();
  }

  /**
   * Validate goal data
   */
  validate() {
    const errors = [];

    if (!this.userId) {
      errors.push('User ID is required');
    }

    if (!this.text || this.text.trim().length === 0) {
      errors.push('Goal text is required');
    }

    if (this.text && this.text.length > 500) {
      errors.push('Goal text must be 500 characters or less');
    }

    if (!['personal_growth', 'creativity', 'relationships', 'purpose', 'wellbeing', 'career', 'health', 'learning'].includes(this.category)) {
      errors.push('Invalid goal category');
    }

    if (!['active', 'completed', 'paused', 'archived', 'cancelled'].includes(this.status)) {
      errors.push('Invalid goal status');
    }

    if (!['low', 'medium', 'high'].includes(this.priority)) {
      errors.push('Invalid goal priority');
    }

    if (this.progress < 0 || this.progress > 100) {
      errors.push('Progress must be between 0 and 100');
    }

    if (this.recommendationScore && (this.recommendationScore < 0 || this.recommendationScore > 1)) {
      errors.push('Recommendation score must be between 0 and 1');
    }

    if (errors.length > 0) {
      throw new Error(`Goal validation failed: ${errors.join(', ')}`);
    }
  }

  /**
   * Check if goal is active
   */
  isActive() {
    return this.status === 'active';
  }

  /**
   * Check if goal is completed
   */
  isCompleted() {
    return this.status === 'completed' || this.progress >= 100;
  }

  /**
   * Check if goal is overdue
   */
  isOverdue() {
    if (!this.targetDate || this.isCompleted()) {
      return false;
    }
    
    const now = new Date();
    const target = new Date(this.targetDate);
    return now > target;
  }

  /**
   * Get goal age in days
   */
  getAgeInDays() {
    const now = new Date();
    const created = new Date(this.createdAt);
    const diffTime = now - created;
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  }

  /**
   * Get days until target date
   */
  getDaysUntilTarget() {
    if (!this.targetDate) {
      return null;
    }
    
    const now = new Date();
    const target = new Date(this.targetDate);
    const diffTime = target - now;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  /**
   * Update progress
   */
  updateProgress(newProgress) {
    const oldProgress = this.progress;
    this.progress = Math.max(0, Math.min(100, newProgress));
    this.updatedAt = new Date().toISOString();
    this.lastWorkedOn = new Date().toISOString();
    
    // Auto-complete if progress reaches 100%
    if (this.progress >= 100 && this.status === 'active') {
      this.complete();
    }
    
    return {
      oldProgress,
      newProgress: this.progress,
      completed: this.isCompleted()
    };
  }

  /**
   * Complete the goal
   */
  complete() {
    this.status = 'completed';
    this.progress = 100;
    this.completedAt = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }

  /**
   * Pause the goal
   */
  pause() {
    if (this.status === 'active') {
      this.status = 'paused';
      this.updatedAt = new Date().toISOString();
    }
  }

  /**
   * Resume the goal
   */
  resume() {
    if (this.status === 'paused') {
      this.status = 'active';
      this.updatedAt = new Date().toISOString();
    }
  }

  /**
   * Archive the goal
   */
  archive() {
    this.status = 'archived';
    this.archivedAt = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }

  /**
   * Add working session
   */
  addWorkingSession(minutes = 0) {
    this.totalWorkingSessions += 1;
    this.totalTimeSpent += minutes;
    this.lastWorkedOn = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }

  /**
   * Update goal data
   */
  update(data) {
    const allowedFields = [
      'text', 'description', 'category', 'priority', 'targetDate',
      'relatedValues', 'relatedBlockers'
    ];

    allowedFields.forEach(field => {
      if (data[field] !== undefined) {
        this[field] = data[field];
      }
    });

    this.updatedAt = new Date().toISOString();
    this.validate();
  }

  /**
   * Convert to plain object for database storage
   */
  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      text: this.text,
      description: this.description,
      category: this.category,
      status: this.status,
      priority: this.priority,
      progress: this.progress,
      targetDate: this.targetDate,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      completedAt: this.completedAt,
      archivedAt: this.archivedAt,
      aiGenerated: this.aiGenerated,
      reasoning: this.reasoning,
      recommendationScore: this.recommendationScore,
      subGoalIds: this.subGoalIds,
      relatedValues: this.relatedValues,
      relatedBlockers: this.relatedBlockers,
      totalWorkingSessions: this.totalWorkingSessions,
      totalTimeSpent: this.totalTimeSpent,
      lastWorkedOn: this.lastWorkedOn
    };
  }

  /**
   * Create goal from database data
   */
  static fromJSON(data) {
    return new Goal(data);
  }

  /**
   * Create goal from AI suggestion
   */
  static fromAISuggestion(userId, suggestion) {
    return new Goal({
      userId,
      text: suggestion.title,
      description: suggestion.description,
      category: suggestion.category,
      aiGenerated: true,
      reasoning: suggestion.reasoning,
      recommendationScore: suggestion.score || null,
      relatedValues: suggestion.relatedValues || [],
      relatedBlockers: suggestion.relatedBlockers || []
    });
  }

  /**
   * Get available categories
   */
  static getCategories() {
    return [
      { id: 'personal_growth', name: 'Personal Growth', icon: '🌱' },
      { id: 'creativity', name: 'Creativity', icon: '🎨' },
      { id: 'relationships', name: 'Relationships', icon: '👥' },
      { id: 'purpose', name: 'Purpose', icon: '🎯' },
      { id: 'wellbeing', name: 'Wellbeing', icon: '💚' },
      { id: 'career', name: 'Career', icon: '💼' },
      { id: 'health', name: 'Health', icon: '🏃' },
      { id: 'learning', name: 'Learning', icon: '📚' }
    ];
  }

  /**
   * Get available priorities
   */
  static getPriorities() {
    return [
      { id: 'low', name: 'Low', color: '#10b981' },
      { id: 'medium', name: 'Medium', color: '#f59e0b' },
      { id: 'high', name: 'High', color: '#ef4444' }
    ];
  }
}

/**
 * SubGoal model for breaking down larger goals
 */
class SubGoal {
  constructor(data) {
    this.id = data.id || uuidv4();
    this.goalId = data.goalId;
    this.text = data.text;
    this.description = data.description || null;
    this.completed = data.completed || false;
    this.order = data.order || 0;
    this.estimatedMinutes = data.estimatedMinutes || null;
    this.actualMinutes = data.actualMinutes || null;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
    this.completedAt = data.completedAt || null;
    
    this.validate();
  }

  validate() {
    const errors = [];

    if (!this.goalId) {
      errors.push('Goal ID is required');
    }

    if (!this.text || this.text.trim().length === 0) {
      errors.push('Sub-goal text is required');
    }

    if (this.text && this.text.length > 200) {
      errors.push('Sub-goal text must be 200 characters or less');
    }

    if (errors.length > 0) {
      throw new Error(`SubGoal validation failed: ${errors.join(', ')}`);
    }
  }

  complete() {
    this.completed = true;
    this.completedAt = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }

  uncomplete() {
    this.completed = false;
    this.completedAt = null;
    this.updatedAt = new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      goalId: this.goalId,
      text: this.text,
      description: this.description,
      completed: this.completed,
      order: this.order,
      estimatedMinutes: this.estimatedMinutes,
      actualMinutes: this.actualMinutes,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      completedAt: this.completedAt
    };
  }

  static fromJSON(data) {
    return new SubGoal(data);
  }
}

module.exports = { Goal, SubGoal };
