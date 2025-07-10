const { useState, useEffect } = React;
function DailyNudges({ user }) {
  const [nudge, setNudge] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastGenerated, setLastGenerated] = useState(null);

  useEffect(() => {
    // Only generate nudge if user has been analyzed (has mood data and goal)
    checkUserReadinessForNudge();
  }, []);

  const checkUserReadinessForNudge = async () => {
    try {
      // Check if user has active goal and recent data
      const [goalsResponse, journalResponse] = await Promise.all([
        window.apiRequest('GET', '/goals'),
        window.apiRequest('GET', '/journaling?limit=5')
      ]);
      
      const hasActiveGoal = goalsResponse.goals.some(goal => goal.status === 'active');
      const hasRecentActivity = journalResponse.entries.length > 0;
      
      if (hasActiveGoal && hasRecentActivity) {
        checkForTodaysNudge();
      }
    } catch (error) {
      console.error('Error checking user readiness:', error);
    }
  };

  const checkForTodaysNudge = () => {
    const today = new Date().toDateString();
    const stored = localStorage.getItem('wayzee_daily_nudge');
    
    if (stored) {
      const data = JSON.parse(stored);
      if (data.date === today) {
        setNudge(data.nudge);
        setLastGenerated(data.date);
        return;
      }
    }
    
    // If no nudge for today, generate one
    generateDailyNudge();
  };

  const generateDailyNudge = async () => {
    setLoading(true);
    try {
      // Get recent mood and journal entry for personalization
      const journalResponse = await window.apiRequest('GET', '/journaling?limit=2');
      const currentMood = journalResponse.entries
        .find(entry => entry.type === 'mood')?.mood;
      
      const recentEntry = journalResponse.entries
        .find(entry => entry.type === 'text' || entry.transcript);
      
      const recentJournalEntry = recentEntry?.text || recentEntry?.transcript;

      const response = await window.apiRequest('POST', '/goals/nudge', {
        currentMood,
        recentJournalEntry
      });
      
      const today = new Date().toDateString();
      const nudgeData = {
        nudge: response.nudge,
        date: today
      };
      
      localStorage.setItem('wayzee_daily_nudge', JSON.stringify(nudgeData));
      setNudge(response.nudge);
      setLastGenerated(today);
    } catch (error) {
      console.error('Failed to generate daily nudge:', error);
      
      // Fallback nudge if API fails
      const fallbackNudge = {
        action: "Take 5 minutes to reflect on what you're grateful for today",
        motivation: "Every small step forward is progress worth celebrating",
        opportunity: null
      };
      
      setNudge(fallbackNudge);
    } finally {
      setLoading(false);
    }
  };

  const refreshNudge = () => {
    localStorage.removeItem('wayzee_daily_nudge');
    generateDailyNudge();
  };

  if (loading && !nudge) {
    return (
      <div className="glass-card rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Daily Nudge</h3>
        <div className="text-center py-8">
          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Generating your personalized nudge...</p>
        </div>
      </div>
    );
  }

  if (!nudge) {
    return (
      <div className="glass-card rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Daily Nudge</h3>
        <div className="text-center py-8">
          <p className="text-gray-600 mb-4">No nudge available. Please try again.</p>
          <button
            onClick={generateDailyNudge}
            className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 transition-colors"
          >
            Generate Nudge
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card rounded-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Daily Nudge</h3>
        <button
          onClick={refreshNudge}
          disabled={loading}
          className="text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
          title="Get new nudge"
        >
          <i className="fas fa-refresh"></i>
        </button>
      </div>
      
      <div className="space-y-4">
        {/* Action Step */}
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
          <div className="flex items-start">
            <div className="text-blue-500 mr-3 mt-1">
              <i className="fas fa-tasks"></i>
            </div>
            <div>
              <h4 className="font-medium text-blue-800 mb-1">Today's Action</h4>
              <p className="text-blue-700">{nudge.action}</p>
            </div>
          </div>
        </div>
        
        {/* Motivational Statement */}
        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
          <div className="flex items-start">
            <div className="text-green-500 mr-3 mt-1">
              <i className="fas fa-heart"></i>
            </div>
            <div>
              <h4 className="font-medium text-green-800 mb-1">Motivation</h4>
              <p className="text-green-700 italic">"{nudge.motivation}"</p>
            </div>
          </div>
        </div>
        
        {/* Local Opportunity */}
        {nudge.opportunity && (
          <div className="bg-purple-50 border-l-4 border-purple-500 p-4 rounded">
            <div className="flex items-start">
              <div className="text-purple-500 mr-3 mt-1">
                <i className="fas fa-map-marker-alt"></i>
              </div>
              <div>
                <h4 className="font-medium text-purple-800 mb-1">Local Opportunity</h4>
                <p className="text-purple-700">{nudge.opportunity}</p>
              </div>
            </div>
          </div>
        )}
        
        {/* Timestamp */}
        {lastGenerated && (
          <div className="text-center">
            <p className="text-xs text-gray-500">
              Generated for {new Date(lastGenerated).toLocaleDateString()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

window.DailyNudges = DailyNudges;