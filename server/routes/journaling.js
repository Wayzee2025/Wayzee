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

// Submit voice journal entry
router.post('/voice', requireAuth, async (req, res) => {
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
      let detectedMood = null;

      try {
        // Transcribe audio using OpenAI Whisper
        const transcriptionResult = await transcribeAudio(audioPath);
        transcript = transcriptionResult.text;

        // Analyze mood from transcript
        if (transcript.trim()) {
          detectedMood = await analyzeMoodFromText(transcript);
        }
      } catch (transcriptionError) {
        console.error('Transcription error:', transcriptionError);
        // Continue without transcript if transcription fails
      }

      // Save journal entry to database
      const journalEntry = await createJournalEntry({
        id: uuidv4(),
        userId: req.user.id,
        type: 'voice',
        audioPath: audioPath,
        transcript: transcript,
        transcriptVisible: false, // Hidden by default
        detectedMood: detectedMood,
        createdAt: new Date().toISOString()
      });

      // Clean up the uploaded file after processing
      try {
        await fs.unlink(audioPath);
      } catch (cleanupError) {
        console.error('File cleanup error:', cleanupError);
      }

      res.json({ 
        journalEntry: {
          ...journalEntry,
          transcript: undefined // Don't return transcript unless requested
        }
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

// Submit text journal entry
router.post('/text', requireAuth, async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Journal text is required' });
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
      text: text,
      detectedMood: detectedMood,
      createdAt: new Date().toISOString()
    });

    res.json({ journalEntry });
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

// Text journal entry
router.post('/text', requireAuth, async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const entry = await createJournalEntry({
      id: uuidv4(),
      userId: req.user.id,
      type: 'text',
      content: content.trim(),
      createdAt: new Date().toISOString()
    });

    res.json({ entry, message: 'Journal entry saved successfully' });
  } catch (error) {
    console.error('Text journal error:', error);
    res.status(500).json({ error: 'Failed to save journal entry' });
  }
});

// Voice journal entry
router.post('/voice', requireAuth, async (req, res) => {
  try {
    const { duration, content } = req.body;
    
    const entry = await createJournalEntry({
      id: uuidv4(),
      userId: req.user.id,
      type: 'voice',
      content: content || 'Voice recording',
      duration: duration || 0,
      createdAt: new Date().toISOString()
    });

    res.json({ entry, message: 'Voice journal saved successfully' });
  } catch (error) {
    console.error('Voice journal error:', error);
    res.status(500).json({ error: 'Failed to save voice journal' });
  }
});

// Get journal entries
router.get('/entries', requireAuth, async (req, res) => {
  try {
    const entries = await getJournalEntriesByUserId(req.user.id, 20);
    res.json({ entries });
  } catch (error) {
    console.error('Get entries error:', error);
    res.status(500).json({ error: 'Failed to load journal entries' });
  }
});

// Mood tracking
router.post('/mood', requireAuth, async (req, res) => {
  try {
    const { mood, emoji, valence } = req.body;
    
    if (!mood || !emoji) {
      return res.status(400).json({ error: 'Mood and emoji are required' });
    }

    const entry = await createJournalEntry({
      id: uuidv4(),
      userId: req.user.id,
      type: 'mood',
      mood,
      emoji,
      valence: valence || 'neutral',
      createdAt: new Date().toISOString()
    });

    // Update user's last mood
    await updateUser(req.user.id, { lastMood: mood });

    res.json({ entry, message: 'Mood logged successfully' });
  } catch (error) {
    console.error('Mood tracking error:', error);
    res.status(500).json({ error: 'Failed to log mood' });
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
