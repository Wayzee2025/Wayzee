const { useState, useEffect } = React;

function SimpleApp() {
  const [message, setMessage] = useState('Loading...');

  useEffect(() => {
    setMessage('Wayzee app is working!');
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="glass-card rounded-lg p-8 text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">Wayzee</h1>
        <p className="text-gray-600 mb-4">{message}</p>
        <button 
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          onClick={() => setMessage('Button clicked! React is working.')}
        >
          Test Button
        </button>
      </div>
    </div>
  );
}

// Make component available globally
window.SimpleApp = SimpleApp;