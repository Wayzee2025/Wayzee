const axios = require('axios');

class YouTubeAnalyzer {
  async analyzeVideoFromUrl(videoUrl) {
    try {
      // Extract video ID from various YouTube URL formats
      const videoId = this.extractVideoId(videoUrl);
      if (!videoId) {
        return null;
      }

      // Use web scraping to get video metadata since we don't have YouTube API key
      const videoData = await this.scrapeVideoMetadata(videoUrl);
      
      return {
        videoId,
        title: videoData.title,
        description: videoData.description,
        category: videoData.category,
        tags: videoData.tags,
        duration: videoData.duration,
        themes: this.extractThemes(videoData),
        sentiment: this.analyzeSentiment(videoData),
        topicRelevance: this.getTopicRelevance(videoData)
      };
    } catch (error) {
      console.error('YouTube analysis error:', error);
      return null;
    }
  }

  extractVideoId(url) {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /youtube\.com\/watch\?.*v=([^&\n?#]+)/
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }
    return null;
  }

  async scrapeVideoMetadata(videoUrl) {
    try {
      const response = await axios.get(videoUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      });

      const html = response.data;
      
      // Extract title
      const titleMatch = html.match(/<title>([^<]+)<\/title>/);
      const title = titleMatch ? titleMatch[1].replace(' - YouTube', '') : '';

      // Extract description from meta tags
      const descMatch = html.match(/<meta name="description" content="([^"]+)"/);
      const description = descMatch ? descMatch[1] : '';

      // Extract keywords/tags
      const keywordsMatch = html.match(/<meta name="keywords" content="([^"]+)"/);
      const tags = keywordsMatch ? keywordsMatch[1].split(',').map(t => t.trim()) : [];

      return {
        title,
        description,
        tags,
        category: this.inferCategory(title, description),
        duration: this.extractDuration(html)
      };
    } catch (error) {
      console.error('Video scraping error:', error);
      return {
        title: '',
        description: '',
        tags: [],
        category: 'unknown',
        duration: 0
      };
    }
  }

  extractThemes(videoData) {
    const { title, description, tags } = videoData;
    const text = `${title} ${description} ${tags.join(' ')}`.toLowerCase();
    
    const themePatterns = {
      'motivation': /motivat|inspir|succeed|achiev|goal|dream|ambition/,
      'personal_growth': /growth|develop|self|improve|learn|skill|mindset/,
      'creativity': /creat|art|design|innovat|imagin|original/,
      'career': /career|job|work|profession|business|entrepreneur/,
      'relationships': /relationship|love|friend|family|connect|social/,
      'health': /health|fitness|wellness|mental|physical|exercise/,
      'spirituality': /spirit|meditat|mindful|conscious|peace|zen/,
      'education': /learn|teach|educat|knowledge|study|research/,
      'technology': /tech|digital|innovation|ai|computer|software/,
      'lifestyle': /lifestyle|travel|adventure|experience|culture/
    };

    const detectedThemes = [];
    for (const [theme, pattern] of Object.entries(themePatterns)) {
      if (pattern.test(text)) {
        detectedThemes.push(theme);
      }
    }

    return detectedThemes.length > 0 ? detectedThemes : ['general'];
  }

  analyzeSentiment(videoData) {
    const { title, description } = videoData;
    const text = `${title} ${description}`.toLowerCase();
    
    const positiveWords = /positive|good|great|amazing|wonderful|excellent|inspiring|uplifting|happy|joy|success|achieve|win|beautiful|love/;
    const negativeWords = /negative|bad|terrible|awful|sad|depressing|fail|problem|difficult|struggle|hard|challenge|issue/;
    
    const positiveCount = (text.match(positiveWords) || []).length;
    const negativeCount = (text.match(negativeWords) || []).length;
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }

  getTopicRelevance(videoData) {
    const { title, description, tags } = videoData;
    const text = `${title} ${description} ${tags.join(' ')}`.toLowerCase();
    
    const relevanceScores = {
      'self_help': this.countMatches(text, /self.help|personal.development|life.coach|motivat|inspir/),
      'education': this.countMatches(text, /learn|teach|educat|tutorial|how.to|guide/),
      'entertainment': this.countMatches(text, /fun|entertainment|comedy|music|game|movie/),
      'news': this.countMatches(text, /news|current|event|politic|world|report/),
      'technology': this.countMatches(text, /tech|digital|computer|software|ai|innovation/),
      'lifestyle': this.countMatches(text, /lifestyle|travel|food|fashion|health|fitness/)
    };

    const maxScore = Math.max(...Object.values(relevanceScores));
    return Object.keys(relevanceScores).find(key => relevanceScores[key] === maxScore) || 'general';
  }

  countMatches(text, pattern) {
    return (text.match(pattern) || []).length;
  }

  inferCategory(title, description) {
    const text = `${title} ${description}`.toLowerCase();
    
    if (/music|song|album|artist|band|concert/.test(text)) return 'music';
    if (/education|learn|tutorial|course|lesson/.test(text)) return 'education';
    if (/motivat|inspir|self.help|personal.development/.test(text)) return 'motivation';
    if (/tech|programming|computer|software/.test(text)) return 'technology';
    if (/comedy|funny|humor|entertainment/.test(text)) return 'entertainment';
    if (/news|politics|current|events/.test(text)) return 'news';
    if (/health|fitness|wellness|exercise/.test(text)) return 'health';
    if (/travel|adventure|culture|lifestyle/.test(text)) return 'lifestyle';
    
    return 'general';
  }

  extractDuration(html) {
    // Try to extract duration from various meta tags
    const durationPatterns = [
      /"lengthSeconds":"(\d+)"/,
      /"duration":"PT(\d+)M(\d+)S"/,
      /duration.*?(\d+):(\d+)/
    ];

    for (const pattern of durationPatterns) {
      const match = html.match(pattern);
      if (match) {
        if (pattern.source.includes('lengthSeconds')) {
          return parseInt(match[1]);
        }
        if (pattern.source.includes('PT')) {
          return parseInt(match[1]) * 60 + parseInt(match[2]);
        }
        return parseInt(match[1]) * 60 + parseInt(match[2]);
      }
    }
    
    return 0;
  }

  // Correlate video content with music preferences
  correlateMusicAndVideo(musicData, videoData) {
    if (!videoData) return { correlation: 'none', insights: [] };

    const correlations = [];
    const insights = [];

    // Theme correlation
    const musicThemes = this.extractMusicThemes(musicData);
    const videoThemes = videoData.themes || [];
    const commonThemes = musicThemes.filter(theme => videoThemes.includes(theme));

    if (commonThemes.length > 0) {
      correlations.push('thematic');
      insights.push(`Both your music and video choices reflect interest in: ${commonThemes.join(', ')}`);
    }

    // Sentiment correlation
    const musicSentiment = this.analyzeMusicSentiment(musicData);
    if (musicSentiment === videoData.sentiment) {
      correlations.push('emotional');
      insights.push(`Your music and video preferences align emotionally (${musicSentiment} sentiment)`);
    }

    // Topic relevance
    if (videoData.topicRelevance === 'self_help' && musicThemes.includes('motivation')) {
      correlations.push('growth-oriented');
      insights.push('You seek inspiration through both music and educational content');
    }

    return {
      correlation: correlations.length > 0 ? correlations.join(', ') : 'unique',
      insights,
      musicThemes,
      videoThemes,
      strength: this.calculateCorrelationStrength(correlations.length, commonThemes.length)
    };
  }

  extractMusicThemes(musicData) {
    const text = `${musicData.choice} ${musicData.reason}`.toLowerCase();
    
    const themes = [];
    if (/classic|timeless|tradition|heritage/.test(text)) themes.push('tradition');
    if (/hope|inspire|uplift|positive|motivat/.test(text)) themes.push('motivation');
    if (/deep|meaning|life|philosoph|spiritual/.test(text)) themes.push('spirituality');
    if (/creative|art|express|original/.test(text)) themes.push('creativity');
    if (/emotion|feel|heart|soul|love/.test(text)) themes.push('emotional');
    if (/energy|power|strong|dynamic/.test(text)) themes.push('energetic');
    if (/peace|calm|relax|sooth/.test(text)) themes.push('peaceful');
    
    return themes.length > 0 ? themes : ['general'];
  }

  analyzeMusicSentiment(musicData) {
    const text = `${musicData.choice} ${musicData.reason}`.toLowerCase();
    
    if (/hope|inspire|joy|happy|love|beautiful|amazing|wonderful/.test(text)) return 'positive';
    if (/sad|melancholy|dark|difficult|struggle|pain/.test(text)) return 'negative';
    return 'neutral';
  }

  calculateCorrelationStrength(correlationCount, commonThemeCount) {
    const score = correlationCount + (commonThemeCount * 0.5);
    if (score >= 3) return 'strong';
    if (score >= 1.5) return 'moderate';
    if (score >= 0.5) return 'weak';
    return 'minimal';
  }
}

module.exports = new YouTubeAnalyzer();