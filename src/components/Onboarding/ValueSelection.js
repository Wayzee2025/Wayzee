const { useState } = React;
import { CORE_VALUES } from '../../utils/constants.js';

function ValueSelection({ onNext }) {
  const [selectedValues, setSelectedValues] = useState([]);
  const [error, setError] = useState('');

  const toggleValue = (value) => {
    if (selectedValues.includes(value)) {
      setSelectedValues(selectedValues.filter(v => v !== value));
    } else if (selectedValues.length < 3) {
      setSelectedValues([...selectedValues, value]);
    }
  };

  const handleContinue = () => {
    if (selectedValues.length < 2) {
      setError('Please select at least 2 values');
      return;
    }
    
    if (selectedValues.length > 3) {
      setError('Please select no more than 3 values');
      return;
    }
    
    onNext(selectedValues);
  };

  return (
    <div>
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">What matters most to you?</h2>
        <p className="text-gray-600">Select 2-3 core values that guide your life</p>
      </div>
      
      <div className="space-y-4 mb-6">
        <div className="flex flex-wrap justify-center">
          {CORE_VALUES.map((value) => (
            <div
              key={value}
              onClick={() => toggleValue(value)}
              className={`value-chip ${selectedValues.includes(value) ? 'selected' : ''}`}
            >
              {value}
            </div>
          ))}
        </div>
        
        <div className="text-center text-sm text-gray-500">
          Selected: {selectedValues.length}/3
        </div>
      </div>
      
      {error && (
        <div className="text-red-600 text-sm mb-4 text-center">{error}</div>
      )}
      
      <button
        onClick={handleContinue}
        disabled={selectedValues.length < 2}
        className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Continue
      </button>
    </div>
  );
}

export default ValueSelection;
