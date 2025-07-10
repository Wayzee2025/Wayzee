const { v4: uuidv4 } = require('uuid');

/**
 * Journal Entry model schema and validation
 */
class JournalEntry {
  constructor(data) {
    this.id = data.id || uuidv4();
    this.userId = data.userId;
    this.type = data.type; // 'voice', 'text', 'mood', 'photo', 'reflection'
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
    
    // Content fields (depending on type)
    this.text = data.text || null;
    this.audioPath = data.audioPath || null;
    this.audioUrl = data.audioUrl || null;
    this.audioDuration = data.audioDuration || null; // in seconds
    this.photoPath = data.photoPath || null;
    this.photoUrl = data.photoUrl || null;
    
    // Voice-specific fields
    this.transcript = data.transcript || null;
    this.transcriptVisible = data.transcriptVisible !== undefined ? data.transcriptVisible : false;
    this.transcriptConfidence = data.transcriptConfidence || null;
    
    // Mood-specific fields
    this.mood = data.mood || null;
    this.emoji = data.emoji || null;
    this.moodIntensity = data.moodIntensity || null; // 1-10 scale
    
    // AI-generated insights
    this.detectedMood = data.detectedMood || null;
    this.sentimentScore = data.sentimentScore || null;
    this.keywords = data.keywords || [];
    this.aiInsights = data.aiInsights || null;
    this.themes = data.themes || [];
    
    // Metadata
    this.tags = data.tags || [];
    this.isPrivate = data.isPrivate !== undefined ? data.isPrivate : true;
    this.isFavorite = data.isFavorite || false;
    this.wordCount = data.wordCount || null;
    this.characterCount = data.characterCount || null;
    
    // Related data
    this.relatedGoalId = data.relatedGoalId || null;
    this.relatedNudgeId = data.relatedNudgeId || null;
    this.parentEntryId = data.parentEntryId || null; // for threaded entries
    
    // Processing status
    this.processingStatus = data.processingStatus || 'completed'; // 'pending', 'processing', 'completed', 'failed'
    this.processingError = data.processingError || null;
    
    // Validate required fields
    this.validate();
  }

  /**
   * Validate journal entry data
   */
  validate() {
    const errors = [];

    if (!this.userId) {
      errors.push('User ID is required');
    }

    if (!this.type) {
      errors.push('Entry type is required');
    }

    if (!['voice', 'text', 'mood', 'photo', 'reflection'].includes(this.type)) {
      errors.push('Invalid entry type');
    }

    // Type-specific validations
    if (this.type === 'text' && (!this.text || this.text.trim().length === 0)) {
      errors.push('Text is required for text entries');
    }

    if (this.type === 'voice' && !this.audioPath && !this.audioUrl) {
      errors.push('Audio path or URL is required for voice entries');
    }

    if (this.type === 'mood' && (!this.mood || !this.emoji)) {
      errors.push('Mood and emoji are required for mood entries');
    }

    if (this.type === 'photo' && !this.photoPath && !this.photoUrl) {
      errors.push('Photo path or URL is required for photo entries');
    }

    if (this.text && this.text.length > 10000) {
      errors.push('Text must be 10,000 characters or less');
    }

    if (this.moodIntensity && (this.moodIntensity < 1 || this.moodIntensity > 10)) {
      errors.push('Mood intensity must be between 1 and 10');
    }

    if (this.sentimentScore && (this.sentimentScore < -1 || this.sentimentScore > 1)) {
      errors.push('Sentiment score must be between -1 and 1');
    }

    if (!['pending', 'processing', 'completed', 'failed'].includes(this.processingStatus)) {
      errors.push('Invalid processing status');
    }

    if (errors.length > 0) {
      throw new Error(`Journal entry validation failed: ${errors.join(', ')}`);
    }
  }

  /**
   * Check if entry has content
   */
  hasContent() {
    return !!(this.text || this.audioPath || this.audioUrl || this.photoPath || this.photoUrl || this.mood);
  }

  /**
   * Check if entry is text-based (has readable content)
   */
  isTextBased() {
    return !!(this.text || (this.transcript && this.transcriptVisible));
  }

  /**
   * Get readable content from entry
   */
  getReadableContent() {
    if (this.text) {
      return this.text;
    }
    
    if (this.transcript && this.transcriptVisible) {
      return this.transcript;
    }
    
    if (this.type === 'mood') {
      return `${this.emoji} ${this.mood}`;
    }
    
    return null;
  }

  /**
   * Calculate and update text statistics
   */
  updateTextStats() {
    const content = this.getReadableContent();
    
    if (content) {
      this.characterCount = content.length;
      this.wordCount = content.trim().split(/\s+/).length;
    } else {
      this.characterCount = 0;
      this.wordCount = 0;
    }
    
    this.updatedAt = new Date().toISOString();
  }

  /**
   * Toggle transcript visibility
   */
  toggleTranscriptVisibility() {
    if (this.type === 'voice' && this.transcript) {
      this.transcriptVisible = !this.transcriptVisible;
      this.updatedAt = new Date().toISOString();
    }
  }

  /**
   * Add AI insights
   */
  addAIInsights(insights) {
    this.detectedMood = insights.detectedMood || this.detectedMood;
    this.sentimentScore = insights.sentimentScore || this.sentimentScore;
    this.keywords = insights.keywords || this.keywords;
    this.aiInsights = insights.insights || this.aiInsights;
    this.themes = insights.themes || this.themes;
    this.updatedAt = new Date().toISOString();
  }

  /**
   * Add tags
   */
  addTags(newTags) {
    const uniqueTags = [...new Set([...this.tags, ...newTags])];
    this.tags = uniqueTags;
    this.updatedAt = new Date().toISOString();
  }

  /**
   * Remove tags
   */
  removeTags(tagsToRemove) {
    this.tags = this.tags.filter(tag => !tagsToRemove.includes(tag));
    this.updatedAt = new Date().toISOString();
  }

  /**
   * Toggle favorite status
   */
  toggleFavorite() {
    this.isFavorite = !this.isFavorite;
    this.updatedAt = new Date().toISOString();
  }

  /**
   * Update processing status
   */
  updateProcessingStatus(status, error = null) {
    this.processingStatus = status;
    this.processingError = error;
    this.updatedAt = new Date().toISOString();
  }

  /**
   * Check if entry was created today
   */
  isFromToday() {
    const today = new Date().toDateString();
    const entryDate = new Date(this.createdAt).toDateString();
    return today === entryDate;
  }

  /**
   * Get entry age in days
   */
  getAgeInDays() {
    const now = new Date();
    const created = new Date(this.createdAt);
    const diffTime = now - created;
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  }

  /**
   * Check if entry is recent (within last 24 hours)
   */
  isRecent() {
    const now = new Date();
    const created = new Date(this.createdAt);
    const diffHours = (now - created) / (1000 * 60 * 60);
    return diffHours <= 24;
  }

  /**
   * Update entry data
   */
  update(data) {
    const allowedFields = [
      'text', 'tags', 'isPrivate', 'isFavorite', 'transcriptVisible',
      'relatedGoalId', 'relatedNudgeId'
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
      type: this.type,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      text: this.text,
      audioPath: this.audioPath,
      audioUrl: this.audioUrl,
      audioDuration: this.audioDuration,
      photoPath: this.photoPath,
      photoUrl: this.photoUrl,
      transcript: this.transcript,
      transcriptVisible: this.transcriptVisible,
      transcriptConfidence: this.transcriptConfidence,
      mood: this.mood,
      emoji: this.emoji,
      moodIntensity: this.moodIntensity,
      detectedMood: this.detectedMood,
      sentimentScore: this.sentimentScore,
      keywords: this.keywords,
      aiInsights: this.aiInsights,
      themes: this.themes,
      tags: this.tags,
      isPrivate: this.isPrivate,
      isFavorite: this.isFavorite,
      wordCount: this.wordCount,
      characterCount: this.characterCount,
      relatedGoalId: this.relatedGoalId,
      relatedNudgeId: this.relatedNudgeId,
      parentEntryId: this.parentEntryId,
      processingStatus: this.processingStatus,
      processingError: this.processingError
    };
  }

  /**
   * Convert to public object (hide sensitive data)
   */
  toPublicJSON() {
    const publicData = this.toJSON();
    
    // Hide transcript if not visible
    if (!this.transcriptVisible) {
      delete publicData.transcript;
    }
    
    // Hide audio path (keep URL if public)
    delete publicData.audioPath;
    delete publicData.photoPath;
    
    // Hide processing errors
    delete publicData.processingError;
    
    return publicData;
  }

  /**
   * Create entry from database data
   */
  static fromJSON(data) {
    return new JournalEntry(data);
  }

  /**
   * Create a mood entry
   */
  static createMoodEntry(userId, mood, emoji, intensity = null) {
    return new JournalEntry({
      userId,
      type: 'mood',
      mood,
      emoji,
      moodIntensity: intensity
    });
  }

  /**
   * Create a text entry
   */
  static createTextEntry(userId, text, tags = []) {
    const entry = new JournalEntry({
      userId,
      type: 'text',
      text,
      tags
    });
    
    entry.updateTextStats();
    return entry;
  }

  /**
   * Create a voice entry
   */
  static createVoiceEntry(userId, audioPath, duration = null) {
    return new JournalEntry({
      userId,
      type: 'voice',
      audioPath,
      audioDuration: duration,
      processingStatus: 'pending'
    });
  }

  /**
   * Get available entry types
   */
  static getEntryTypes() {
    return [
      { id: 'text', name: 'Text', icon: '✏️', description: 'Write your thoughts' },
      { id: 'voice', name: 'Voice', icon: '🎤', description: 'Record audio note' },
      { id: 'mood', name: 'Mood', icon: '😊', description: 'Track your mood' },
      { id: 'photo', name: 'Photo', icon: '📸', description: 'Capture moments' },
      { id: 'reflection', name: 'Reflection', icon: '🤔', description: 'Deep thoughts' }
    ];
  }

  /**
   * Get common mood options
   */
  static getMoodOptions() {
    return [
      { mood: 'happy', emoji: '😊', intensity: 8 },
      { mood: 'peaceful', emoji: '😌', intensity: 7 },
      { mood: 'excited', emoji: '🤩', intensity: 9 },
      { mood: 'grateful', emoji: '🙏', intensity: 8 },
      { mood: 'confident', emoji: '😎', intensity: 8 },
      { mood: 'uncertain', emoji: '🤔', intensity: 5 },
      { mood: 'tired', emoji: '😴', intensity: 4 },
      { mood: 'anxious', emoji: '😰', intensity: 3 },
      { mood: 'frustrated', emoji: '😤', intensity: 3 },
      { mood: 'sad', emoji: '😔', intensity: 2 },
      { mood: 'overwhelmed', emoji: '😵', intensity: 2 }
    ];
  }
}

module.exports = JournalEntry;
