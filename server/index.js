const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const { initDatabase } = require('./services/database');

// Import routes
const authRoutes = require('./routes/auth');
const { requireAuth } = require('./routes/auth');
const goalRoutes = require('./routes/goals');
const journalingRoutes = require('./routes/journaling');
const subscriptionRoutes = require('./routes/subscription');
const visionRoutes = require('./routes/vision');
const actionRoutes = require('./routes/actions');
const localOpportunitiesRoutes = require('./routes/local-opportunities');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));
app.use('/src', express.static(path.join(__dirname, '../src')));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + '.webm');
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Make upload middleware available globally
app.locals.upload = upload;

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/journaling', journalingRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/vision-response', visionRoutes);
app.use('/api/actions', actionRoutes);
app.use('/api/local-opportunities', localOpportunitiesRoutes);

// Mood tracking endpoint
app.post('/api/mood/save', (req, res) => {
  try {
    const { userId, date, mood, taskFeeling, unexpected, actionData, timestamp } = req.body;
    
    console.log('Received mood reflection:', {
      userId: userId?.substring(0, 8) + '...',
      date,
      mood: mood?.label,
      taskFeeling,
      hasUnexpected: !!unexpected,
      timestamp
    });
    
    // Here we would normally save to database
    // For now, return success to frontend
    res.json({ 
      success: true, 
      message: 'Mood reflection saved successfully',
      id: Date.now().toString()
    });
  } catch (error) {
    console.error('Error saving mood reflection:', error);
    res.status(500).json({ error: 'Failed to save mood reflection' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Serve React app for non-API routes
app.get('*', (req, res) => {
  // Don't serve HTML for static files
  if (req.path.startsWith('/src/') || req.path.startsWith('/api/')) {
    return res.status(404).send('File not found');
  }
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// Initialize database and start server
async function startServer() {
  try {
    await initDatabase();
    console.log('Database initialized successfully');
    
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
