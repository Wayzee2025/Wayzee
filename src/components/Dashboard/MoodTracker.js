const { useState, useEffect } = React;
import { apiRequest } from '../../utils/api.js';

const MOOD_OPTIONS = [
  { emoji: '😊', mood: 'happy', label: 'Happy' },
  { emoji: '😌', mood: 'peaceful', label: 'Peaceful' },
  { emoji: '😴', mood: 'tired', label: 'Tired' },
  { emoji: '😰', mood: 'anxious', label: 'Anxious' },
  { emoji: '😔', mood: 'sad', label: 'Sad' },
  { emoji: '😤', mood: 'frustrated', label: 'Frustrated' },
  { emoji: '🤔', mood: 'uncertain', label: 'Uncertain' },
  { emoji: '🙏', mood: 'grateful', label: 'Grateful' }
];

function MoodTracker({ user }) {
  const [selectedMood, setSelectedMood] = useState(null);
  const [loading, setLoading] = useState(false);
  const [todaysMood, setTodaysMood] = useState(null);

  useEffect(() => {
    checkTodaysMood();
  }, []);

  const checkTodaysMood = async () => {
    try {
      const response = await apiRequest('GET', '/api/journaling?limit=10');
      const today = new Date().toDateString();
      const todayMoodEntry = response.entries.find(entry => 
        entry.type === 'mood' && new Date(entry.createdAt).toDateString() === today
      );
      
      if (todayMoodEntry) {
        setTodaysMood(todayMoodEntry);
      }
    } catch (error) {
      console.error('Failed to check today\'s mood:', error);
    }
  };

  const handleMoodSelect = async (moodData) => {
    setLoading(true);
    try {
      await apiRequest('POST', '/api/journaling/mood', {
        mood: moodData.mood,
        emoji: moodData.emoji
      });
      
      setTodaysMood({
        mood: moodData.mood,
        emoji: moodData.emoji,
        createdAt: new Date().toISOString()
      });
      
      setSelectedMood(null);
    } catch (error) {
      console.error('Failed to save mood:', error);
    } finally {
      setLoading(false);
    }
  };

  if (todaysMood) {
    return (
      <div className="glass-card rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Today's Mood</h3>
        <div className="text-center">
          <div className="text-4xl mb-2">{todaysMood.emoji}</div>
          <p className="text-gray-600 capitalize">{todaysMood.mood}</p>
          <p className="text-sm text-gray-500 mt-2">
            Recorded at {new Date(todaysMood.createdAt).toLocaleTimeString()}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card rounded-lg p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">How are you feeling today?</h3>
      
      <div className="grid grid-cols-4 gap-4 mb-4">
        {MOOD_OPTIONS.map((option) => (
          <div
            key={option.mood}
            onClick={() => !loading && setSelectedMood(option)}
            className={`text-center p-3 rounded-lg cursor-pointer transition-all ${
              selectedMood?.mood === option.mood 
                ? 'bg-blue-100 border-2 border-blue-500' 
                : 'hover:bg-gray-100'
            }`}
          >
            <div className="mood-emoji">{option.emoji}</div>
            <p className="text-xs text-gray-600 mt-1">{option.label}</p>
          </div>
        ))}
      </div>
      
      {selectedMood && (
        <div className="text-center">
          <button
            onClick={() => handleMoodSelect(selectedMood)}
            disabled={loading}
            className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600 transition-colors disabled:opacity-50"
          >
            {loading ? 'Saving...' : `I'm feeling ${selectedMood.label.toLowerCase()}`}
          </button>
        </div>
      )}
    </div>
  );
}

export default MoodTracker;
