const { useState, useEffect } = React;

function TodaysAction({ user }) {
  const [action, setAction] = useState('');
  const [loading, setLoading] = useState(false);
  const [todaysActions, setTodaysActions] = useState([]);
  const [showInput, setShowInput] = useState(false);

  useEffect(() => {
    loadTodaysActions();
  }, []);

  const loadTodaysActions = async () => {
    try {
      const today = new Date().toDateString();
      const response = await window.apiRequest('GET', '/journaling?limit=10');
      
      // Filter for action entries from today
      const actionEntries = response.entries.filter(entry => 
        entry.type === 'action' && 
        new Date(entry.createdAt).toDateString() === today
      );
      
      setTodaysActions(actionEntries);
    } catch (error) {
      console.error('Failed to load today\'s actions:', error);
    }
  };

  const submitAction = async () => {
    if (!action.trim()) return;
    
    setLoading(true);
    try {
      const response = await window.apiRequest('POST', '/journaling/action', {
        action: action.trim()
      });
      
      setAction('');
      setShowInput(false);
      await loadTodaysActions();
      
      // Generate next action suggestion
      const suggestions = [
        "Consider documenting what you learned from this action",
        "Think about how this connects to your larger goals", 
        "Plan a follow-up action to build on this momentum",
        "Reflect on what obstacles you overcame",
        "Share your progress with someone who supports you"
      ];
      
      const suggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
      setTimeout(() => {
        if (confirm(`Great work! Here's a suggestion for your next step:\n\n"${suggestion}"\n\nWould you like to add this as another action?`)) {
          setAction(suggestion);
          setShowInput(true);
        }
      }, 1000);
      
    } catch (error) {
      console.error('Failed to submit action:', error);
      alert('Failed to save action');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitAction();
    }
  };

  return (
    <div className="glass-card rounded-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Today's Actions</h3>
        <button
          onClick={() => setShowInput(!showInput)}
          className="text-green-500 hover:text-green-600 transition-colors"
          title="Add action"
        >
          <i className="fas fa-plus"></i>
        </button>
      </div>

      {/* Add Action Input */}
      {showInput && (
        <div className="mb-4 p-4 bg-green-50 rounded-lg border border-green-200">
          <div className="space-y-3">
            <textarea
              value={action}
              onChange={(e) => setAction(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="What action did you take today? (e.g., 'Applied to 3 jobs', 'Practiced guitar for 30 minutes', 'Called a mentor')"
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
              rows="2"
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => {
                  setShowInput(false);
                  setAction('');
                }}
                className="px-3 py-1 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitAction}
                disabled={loading || !action.trim()}
                className="px-4 py-1 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Today's Actions List */}
      <div className="space-y-3">
        {todaysActions.length === 0 ? (
          <div className="text-center py-6">
            <div className="text-gray-400 mb-2">
              <i className="fas fa-clipboard-list text-2xl"></i>
            </div>
            <p className="text-gray-600 mb-3">No actions recorded today</p>
            <p className="text-sm text-gray-500">
              Track your daily progress to help improve your personalized guidance
            </p>
          </div>
        ) : (
          todaysActions.map((actionEntry, index) => (
            <div key={actionEntry.id || index} className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg border border-green-200">
              <div className="text-green-500 mt-1">
                <i className="fas fa-check-circle"></i>
              </div>
              <div className="flex-1">
                <p className="text-green-800">{actionEntry.action || actionEntry.text}</p>
                <p className="text-xs text-green-600 mt-1">
                  {new Date(actionEntry.createdAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      {todaysActions.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="text-center">
            <p className="text-sm text-gray-600">
              <span className="font-medium text-green-600">{todaysActions.length}</span> 
              {todaysActions.length === 1 ? ' action' : ' actions'} completed today
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Keep building momentum! 🌟
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

window.TodaysAction = TodaysAction;