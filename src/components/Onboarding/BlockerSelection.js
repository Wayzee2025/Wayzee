const { useState } = React;
import { BLOCKERS } from '../../utils/constants.js';

function BlockerSelection({ onComplete }) {
  const [selectedBlockers, setSelectedBlockers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const toggleBlocker = (blocker) => {
    if (selectedBlockers.includes(blocker)) {
      setSelectedBlockers(selectedBlockers.filter(b => b !== blocker));
    } else if (selectedBlockers.length < 2) {
      setSelectedBlockers([...selectedBlockers, blocker]);
    }
  };

  const handleComplete = async () => {
    if (selectedBlockers.length !== 2) {
      setError('Please select exactly 2 blockers');
      return;
    }
    
    setLoading(true);
    try {
      await onComplete(selectedBlockers);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">What holds you back?</h2>
        <p className="text-gray-600">Select 2 main challenges you're facing</p>
      </div>
      
      <div className="space-y-4 mb-6">
        <div className="flex flex-wrap justify-center">
          {BLOCKERS.map((blocker) => (
            <div
              key={blocker}
              onClick={() => toggleBlocker(blocker)}
              className={`blocker-chip ${selectedBlockers.includes(blocker) ? 'selected' : ''}`}
            >
              {blocker}
            </div>
          ))}
        </div>
        
        <div className="text-center text-sm text-gray-500">
          Selected: {selectedBlockers.length}/2
        </div>
      </div>
      
      {error && (
        <div className="text-red-600 text-sm mb-4 text-center">{error}</div>
      )}
      
      <button
        onClick={handleComplete}
        disabled={selectedBlockers.length !== 2 || loading}
        className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Setting up your profile...' : 'Complete Setup'}
      </button>
    </div>
  );
}

export default BlockerSelection;
