import App from './App.js';

const { useState, useEffect } = React;

// Simple router implementation
function Router() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  return React.createElement(App, { currentPath, navigate });
}

ReactDOM.render(React.createElement(Router), document.getElementById('root'));
