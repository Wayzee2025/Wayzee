const express = require('express');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs').promises;
const path = require('path');
const { requireAuth } = require('./auth');
const { transcribeAudio, analyzeMoodFromText } = require('../services/openai');
const { 
  createJournalEntry, 
  getJournalEntriesByUserId,
  updateJournalEntry,
  updateUser
} = require('../services/database');

const router = express.Router();

// Submit voice journal entry (enhanced)
router.post('/voice', requireAuth, async (req, res) => {
  const upload = req.app.locals.upload;
  
  upload.single('audio')(req, res, async (err) => {
    if (err) {
      console.error('Upload error:', err);
      return res.status(400).json({ error: 'Failed to upload audio file' });
    }

    console.log('Voice upload received:', { 
      hasFile: !!req.file, 
      userId: req.user?.id,
      fileSize: req.file?.size,
      body: req.body 
    });

    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No audio file provided' });
      }

      const audioPath = req.file.path;
      const { duration = 0, type = 'reflection' } = req.body;
      let transcript = '';
      let detectedMood = null;

      try {
        // Transcribe audio using OpenAI Whisper
        const transcriptionResult = await transcribeAudio(audioPath);
        transcript = transcriptionResult.text || '';

        // Analyze mood from transcript
        if (transcript.trim()) {
          detectedMood = await analyzeMoodFromText(transcript);
        }
      } catch (transcriptionError) {
        console.error('Transcription error:', transcriptionError);
        // Continue without transcript if transcription fails
        transcript = '';
      }

      // Save journal entry to database
      const journalEntry = await createJournalEntry({
        id: uuidv4(),
        userId: req.user.id,
        type: 'voice',
        audioPath: audioPath,
        transcript: transcript,
        transcriptVisible: true, // Show transcript by default
        detectedMood: detectedMood,
        duration: parseInt(duration) || 0,
        entryType: type,
        createdAt: new Date().toISOString()
      });

      // Extract insights and update user profile for better recommendations
      if (transcript.trim()) {
        await updateUserProfileWithJournalInsights(req.user.id, transcript, detectedMood, 'voice');
      }

      // Clean up the uploaded file after processing
      try {
        await fs.unlink(audioPath);
      } catch (cleanupError) {
        console.error('File cleanup error:', cleanupError);
      }

      res.json({ 
        journalEntry: {
          ...journalEntry,
          transcript: transcript // Return transcript for display
        },
        transcript: transcript,
        message: 'Voice entry saved successfully!',
        pointsEarned: 8
      });
    } catch (error) {
      console.error('Voice journaling error:', error);
      
      // Clean up uploaded file on error
      if (req.file) {
        try {
          await fs.unlink(req.file.path);
        } catch (cleanupError) {
          console.error('File cleanup error:', cleanupError);
        }
      }
      
      res.status(500).json({ error: 'Failed to process voice journal entry' });
    }
  });
});

// Submit voice action entry
router.post('/voice-action', requireAuth, async (req, res) => {
  const upload = req.app.locals.upload;
  
  upload.single('audio')(req, res, async (err) => {
    if (err) {
      console.error('Upload error:', err);
      return res.status(400).json({ error: 'Failed to upload audio file' });
    }

    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No audio file provided' });
      }

      const audioPath = req.file.path;
      let transcript = '';

      try {
        // Transcribe audio using OpenAI Whisper
        const transcriptionResult = await transcribeAudio(audioPath);
        transcript = transcriptionResult.text;
      } catch (transcriptionError) {
        console.error('Transcription error:', transcriptionError);
        // Continue without transcript if transcription fails
        transcript = 'Audio could not be transcribed';
      }

      // Save action entry to database
      const actionEntry = await createJournalEntry({
        id: uuidv4(),
        userId: req.user.id,
        type: 'action',
        action: transcript,
        audioPath: audioPath,
        createdAt: new Date().toISOString()
      });

      // Clean up the uploaded file after processing
      try {
        await fs.unlink(audioPath);
      } catch (cleanupError) {
        console.error('File cleanup error:', cleanupError);
      }

      res.json({ 
        actionEntry,
        suggestedNextAction: await generateNextActionSuggestion(req.user.id, transcript)
      });
    } catch (error) {
      console.error('Voice action error:', error);
      
      // Clean up uploaded file on error
      if (req.file) {
        try {
          await fs.unlink(req.file.path);
        } catch (cleanupError) {
          console.error('File cleanup error:', cleanupError);
        }
      }
      
      res.status(500).json({ error: 'Failed to process voice action entry' });
    }
  });
});

// Helper function to generate next action suggestion
async function generateNextActionSuggestion(userId, currentAction) {
  const suggestions = [
    "Consider documenting what you learned from this action",
    "Think about how this connects to your larger goals",
    "Plan a follow-up action to build on this momentum",
    "Reflect on what obstacles you overcame",
    "Share your progress with someone who supports you"
  ];
  
  return suggestions[Math.floor(Math.random() * suggestions.length)];
}

// Enhanced function to update user profile with journal insights
async function updateUserProfileWithJournalInsights(userId, content, mood, entryType) {
  try {
    const { extractJournalInsights } = require('../services/openai');
    const { getUserById, updateUser } = require('../services/database');
    
    // Get current user profile
    const user = await getUserById(userId);
    if (!user) return;
    
    // Extract insights from journal content
    const insights = await extractJournalInsights(content, mood, entryType, user);
    
    // Update user profile with insights
    const currentProfile = user.aiProfile || {};
    const updatedProfile = {
      ...currentProfile,
      lastUpdated: new Date().toISOString(),
      journalEntryCount: (currentProfile.journalEntryCount || 0) + 1,
      
      // Track themes and interests
      themes: mergeArrays(currentProfile.themes || [], insights.themes || []),
      interests: mergeArrays(currentProfile.interests || [], insights.interests || []),
      challenges: mergeArrays(currentProfile.challenges || [], insights.challenges || []),
      
      // Track emotional patterns
      moodPattern: updateMoodPattern(currentProfile.moodPattern || {}, mood),
      
      // Track communication style and preferences
      communicationStyle: insights.communicationStyle || currentProfile.communicationStyle,
      personalityTraits: mergeArrays(currentProfile.personalityTraits || [], insights.personalityTraits || []),
      
      // Track goals and aspirations mentioned in journals
      mentionedGoals: mergeArrays(currentProfile.mentionedGoals || [], insights.mentionedGoals || []),
      
      // Recent insights for recommendations
      recentInsights: [...(currentProfile.recentInsights || []).slice(-9), insights].slice(-10) // Keep last 10
    };
    
    await updateUser(userId, { aiProfile: updatedProfile });
    console.log(`Updated user profile for ${userId} with journal insights`);
    
  } catch (error) {
    console.error('Error updating user profile with journal insights:', error);
    // Don't throw - journal should still save even if profile update fails
  }
}

// Helper function to merge arrays and remove duplicates
function mergeArrays(existing, newItems) {
  if (!newItems || !Array.isArray(newItems)) return existing;
  const combined = [...existing, ...newItems];
  return [...new Set(combined)].slice(-20); // Keep last 20 unique items
}

// Helper function to update mood patterns
function updateMoodPattern(currentPattern, newMood) {
  if (!newMood) return currentPattern;
  
  const pattern = { ...currentPattern };
  pattern[newMood] = (pattern[newMood] || 0) + 1;
  pattern.lastMood = newMood;
  pattern.lastUpdated = new Date().toISOString();
  
  return pattern;
}

// Submit text journal entry (enhanced)
router.post('/text', requireAuth, async (req, res) => {
  try {
    const { text, type = 'reflection' } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Journal text is required' });
    }

    if (text.length > 1000) {
      return res.status(400).json({ error: 'Text is too long. Please keep it under 1000 characters.' });
    }

    let detectedMood = null;
    try {
      detectedMood = await analyzeMoodFromText(text);
    } catch (moodError) {
      console.error('Mood analysis error:', moodError);
      // Continue without mood analysis if it fails
    }

    const journalEntry = await createJournalEntry({
      id: uuidv4(),
      userId: req.user.id,
      type: 'text',
      text: text.trim(),
      detectedMood: detectedMood,
      entryType: type,
      createdAt: new Date().toISOString()
    });

    // Extract insights and update user profile for better recommendations
    await updateUserProfileWithJournalInsights(req.user.id, text.trim(), detectedMood, 'text');

    res.json({ 
      journalEntry,
      transcript: null,
      message: 'Text entry saved successfully!',
      pointsEarned: 8
    });
  } catch (error) {
    console.error('Text journaling error:', error);
    res.status(500).json({ error: 'Failed to save journal entry' });
  }
});

// Submit action journal entry
router.post('/action', requireAuth, async (req, res) => {
  try {
    const { action } = req.body;
    
    if (!action || action.trim().length === 0) {
      return res.status(400).json({ error: 'Action is required' });
    }

    const journalEntry = await createJournalEntry({
      id: uuidv4(),
      userId: req.user.id,
      type: 'action',
      action: action.trim(),
      createdAt: new Date().toISOString()
    });

    res.json({ journalEntry });
  } catch (error) {
    console.error('Action journaling error:', error);
    res.status(500).json({ error: 'Failed to save action entry' });
  }
});

// Get user's journal entries
router.get('/', requireAuth, async (req, res) => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    
    const entries = await getJournalEntriesByUserId(
      req.user.id, 
      parseInt(limit), 
      parseInt(offset)
    );

    // Filter out transcripts unless specifically requested
    const filteredEntries = entries.map(entry => ({
      ...entry,
      transcript: entry.transcriptVisible ? entry.transcript : undefined
    }));

    res.json({ entries: filteredEntries });
  } catch (error) {
    console.error('Get journal entries error:', error);
    res.status(500).json({ error: 'Failed to get journal entries' });
  }
});

// Toggle transcript visibility
router.patch('/:entryId/transcript-visibility', requireAuth, async (req, res) => {
  try {
    const { entryId } = req.params;
    const { visible } = req.body;
    
    if (typeof visible !== 'boolean') {
      return res.status(400).json({ error: 'Visible must be a boolean' });
    }

    const updatedEntry = await updateJournalEntry(entryId, {
      transcriptVisible: visible
    });

    if (!updatedEntry || updatedEntry.userId !== req.user.id) {
      return res.status(404).json({ error: 'Journal entry not found' });
    }

    res.json({ 
      entry: {
        ...updatedEntry,
        transcript: visible ? updatedEntry.transcript : undefined
      }
    });
  } catch (error) {
    console.error('Toggle transcript visibility error:', error);
    res.status(500).json({ error: 'Failed to toggle transcript visibility' });
  }
});

// Submit daily mood
router.post('/mood', requireAuth, async (req, res) => {
  try {
    const { mood, emoji } = req.body;
    
    if (!mood || !emoji) {
      return res.status(400).json({ error: 'Mood and emoji are required' });
    }

    const moodEntry = await createJournalEntry({
      id: uuidv4(),
      userId: req.user.id,
      type: 'mood',
      mood: mood,
      emoji: emoji,
      createdAt: new Date().toISOString()
    });

    res.json({ moodEntry });
  } catch (error) {
    console.error('Mood tracking error:', error);
    res.status(500).json({ error: 'Failed to save mood entry' });
  }
});

// Enhanced journal entries endpoint
router.get('/entries', requireAuth, async (req, res) => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    
    const entries = await getJournalEntriesByUserId(
      req.user.id, 
      parseInt(limit), 
      parseInt(offset)
    );

    // Format entries for frontend display
    const formattedEntries = entries.map(entry => ({
      ...entry,
      type: entry.type || 'text',
      transcript: entry.transcript && entry.transcriptVisible ? entry.transcript : undefined,
      mood: entry.detectedMood || entry.mood
    }));

    res.json({ entries: formattedEntries });
  } catch (error) {
    console.error('Get journal entries error:', error);
    res.status(500).json({ error: 'Failed to get journal entries' });
  }
});

// Save daily reflection
router.post('/reflection', requireAuth, async (req, res) => {
  try {
    const { question, response, date } = req.body;
    const userId = req.user.id;
    
    const reflection = {
      id: `reflection-${Date.now()}`,
      userId,
      type: 'reflection',
      question,
      response,
      date: date || new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
    
    // Save to database
    const { saveJournalEntry } = require('../services/database');
    await saveJournalEntry(reflection);
    
    res.json({
      success: true,
      message: 'Reflection saved successfully',
      pointsEarned: 8
    });
  } catch (error) {
    console.error('Reflection save error:', error);
    res.status(500).json({ error: 'Failed to save reflection' });
  }
});

module.exports = router;
