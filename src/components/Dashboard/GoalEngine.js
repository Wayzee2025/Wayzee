const { useState, useEffect } = React;
import { apiRequest } from '../../utils/api.js';

function GoalEngine({ user }) {
  const [activeGoal, setActiveGoal] = useState(null);
  const [suggestedGoals, setSuggestedGoals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [subGoals, setSubGoals] = useState([]);

  useEffect(() => {
    loadActiveGoal();
  }, []);

  const loadActiveGoal = async () => {
    try {
      const response = await apiRequest('GET', '/api/goals');
      const active = response.goals.find(goal => goal.status === 'active');
      setActiveGoal(active);
      
      if (active) {
        // Load sub-goals (in a real app, this would be included in the goal response)
        setSubGoals(active.subGoals || []);
      }
    } catch (error) {
      console.error('Failed to load goals:', error);
    }
  };

  const generateGoals = async () => {
    setLoading(true);
    try {
      // Get recent mood and journal entries for better personalization
      const journalResponse = await apiRequest('GET', '/api/journaling?limit=3');
      const recentEntries = journalResponse.entries
        .filter(entry => entry.type === 'text' || entry.transcript)
        .map(entry => entry.text || entry.transcript)
        .filter(Boolean);

      const currentMood = journalResponse.entries
        .find(entry => entry.type === 'mood')?.mood;

      const response = await apiRequest('POST', '/api/goals/generate', {
        currentMood,
        recentJournalEntries: recentEntries
      });
      
      setSuggestedGoals(response.goals.goals || []);
      setShowSuggestions(true);
    } catch (error) {
      console.error('Failed to generate goals:', error);
      alert('Failed to generate goals. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const commitToGoal = async (goal) => {
    setLoading(true);
    try {
      await apiRequest('POST', '/api/goals/commit', {
        goalText: goal.title,
        category: goal.category,
        subGoals: goal.subGoals
      });
      
      await loadActiveGoal();
      setShowSuggestions(false);
      setSuggestedGoals([]);
      
      // Show confetti animation
      createConfetti();
    } catch (error) {
      console.error('Failed to commit to goal:', error);
      alert('Failed to commit to goal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const updateGoalProgress = async (progress) => {
    try {
      await apiRequest('PATCH', `/api/goals/${activeGoal.id}/progress`, {
        progress,
        completed: progress >= 100
      });
      
      if (progress >= 100) {
        createConfetti();
        // Show reflection prompt after a delay
        setTimeout(() => {
          const reflection = prompt('Congratulations! How do you feel about completing this goal?');
          if (reflection) {
            // Save reflection (could be a separate API call)
            console.log('Goal reflection:', reflection);
          }
        }, 2000);
      }
      
      await loadActiveGoal();
    } catch (error) {
      console.error('Failed to update goal progress:', error);
    }
  };

  const createConfetti = () => {
    for (let i = 0; i < 50; i++) {
      const confetti = document.createElement('div');
      confetti.className = 'confetti';
      confetti.style.left = Math.random() * window.innerWidth + 'px';
      confetti.style.backgroundColor = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24', '#f0932b'][Math.floor(Math.random() * 5)];
      confetti.style.animationDelay = Math.random() * 3 + 's';
      document.body.appendChild(confetti);
      
      setTimeout(() => {
        confetti.remove();
      }, 3000);
    }
  };

  if (activeGoal) {
    return (
      <div className="glass-card rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Current Goal</h3>
        
        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-gray-800 mb-2">{activeGoal.text}</h4>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${activeGoal.progress || 0}%` }}
              ></div>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              {activeGoal.progress || 0}% complete
            </p>
          </div>
          
          {/* Progress Controls */}
          <div className="flex gap-2">
            <button
              onClick={() => updateGoalProgress((activeGoal.progress || 0) + 25)}
              disabled={activeGoal.progress >= 100}
              className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600 transition-colors disabled:opacity-50"
            >
              +25%
            </button>
            <button
              onClick={() => updateGoalProgress(100)}
              disabled={activeGoal.progress >= 100}
              className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 transition-colors disabled:opacity-50"
            >
              Mark Complete
            </button>
          </div>
          
          {/* Sub-goals */}
          {subGoals.length > 0 && (
            <div>
              <h5 className="font-medium text-gray-700 mb-2">Steps:</h5>
              <ul className="space-y-1">
                {subGoals.map((subGoal, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={subGoal.completed}
                      onChange={() => {
                        // Update sub-goal completion
                        const updated = [...subGoals];
                        updated[index].completed = !updated[index].completed;
                        setSubGoals(updated);
                      }}
                      className="rounded"
                    />
                    <span className={subGoal.completed ? 'line-through text-gray-500' : ''}>
                      {subGoal.text || subGoal}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {activeGoal.status === 'completed' && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-3 py-2 rounded">
              🎉 Goal completed! Great work!
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card rounded-lg p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Goal Setting</h3>
      
      {!showSuggestions ? (
        <div className="text-center space-y-4">
          <p className="text-gray-600">
            Ready to set a meaningful goal? Let's find something that aligns with your values and helps you grow.
          </p>
          
          <button
            onClick={generateGoals}
            disabled={loading}
            className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600 transition-colors disabled:opacity-50"
          >
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Generating personalized goals...
              </>
            ) : (
              'Generate My Goals'
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="font-medium text-gray-800">Suggested Goals</h4>
            <button
              onClick={() => setShowSuggestions(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
          
          {suggestedGoals.map((goal, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <h5 className="font-medium text-gray-800 mb-2">{goal.title}</h5>
              <p className="text-sm text-gray-600 mb-3">{goal.description}</p>
              
              {goal.subGoals && goal.subGoals.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-medium text-gray-700 mb-1">Steps:</p>
                  <ul className="text-xs text-gray-600 list-disc list-inside">
                    {goal.subGoals.map((subGoal, subIndex) => (
                      <li key={subIndex}>{subGoal}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              <div className="flex justify-between items-center">
                <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                  {goal.category.replace('_', ' ')}
                </span>
                
                <button
                  onClick={() => commitToGoal(goal)}
                  disabled={loading}
                  className="bg-blue-500 text-white px-4 py-1 rounded text-sm hover:bg-blue-600 transition-colors disabled:opacity-50"
                >
                  {loading ? 'Committing...' : 'Choose This Goal'}
                </button>
              </div>
            </div>
          ))}
          
          <button
            onClick={generateGoals}
            disabled={loading}
            className="w-full border border-gray-300 text-gray-700 py-2 rounded-md hover:bg-gray-50 transition-colors"
          >
            Generate New Goals
          </button>
        </div>
      )}
    </div>
  );
}

export default GoalEngine;
