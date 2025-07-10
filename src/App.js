import { useState, useEffect } from 'react';
import EmailSignup from './components/Onboarding/EmailSignup.js';
import LocationInput from './components/Onboarding/LocationInput.js';
import ValueSelection from './components/Onboarding/ValueSelection.js';
import BlockerSelection from './components/Onboarding/BlockerSelection.js';
import MoodTracker from './components/Dashboard/MoodTracker.js';
import VoiceJournal from './components/Dashboard/VoiceJournal.js';
import GoalEngine from './components/Dashboard/GoalEngine.js';
import DailyNudges from './components/Dashboard/DailyNudges.js';
import SubscriptionModal from './components/Subscription/SubscriptionModal.js';
import { apiRequest } from './utils/api.js';

const { useState, useEffect } = React;

function App({ currentPath, navigate }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [subscriptionStatus, setSubscriptionStatus] = useState(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);

  // Load user data on app start
  useEffect(() => {
    const token = localStorage.getItem('wayzee_token');
    if (token) {
      loadUserData();
    } else {
      setLoading(false);
    }
  }, []);

  // Check subscription status
  useEffect(() => {
    if (user) {
      checkSubscriptionStatus();
    }
  }, [user]);

  const loadUserData = async () => {
    try {
      const response = await apiRequest('GET', '/api/auth/me');
      setUser(response.user);
      
      if (!response.user.onboardingCompleted) {
        setOnboardingStep(1);
      }
    } catch (error) {
      console.error('Failed to load user data:', error);
      localStorage.removeItem('wayzee_token');
    } finally {
      setLoading(false);
    }
  };

  const checkSubscriptionStatus = async () => {
    try {
      const response = await apiRequest('GET', '/api/subscription/status');
      setSubscriptionStatus(response);
      
      // Show subscription modal if trial ended and not subscribed
      if (!response.isTrialActive && !response.isSubscribed) {
        setShowSubscriptionModal(true);
      }
    } catch (error) {
      console.error('Failed to check subscription status:', error);
    }
  };

  const handleLogin = async (email) => {
    try {
      const response = await apiRequest('POST', '/api/auth/login', { email });
      localStorage.setItem('wayzee_token', response.token);
      setUser(response.user);
      
      if (response.isNewUser) {
        setOnboardingStep(1);
      }
    } catch (error) {
      throw new Error('Login failed');
    }
  };

  const handleOnboardingComplete = async (data) => {
    try {
      const response = await apiRequest('POST', '/api/auth/complete-onboarding', data);
      setUser(response.user);
      setOnboardingStep(0);
    } catch (error) {
      throw new Error('Failed to complete onboarding');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('wayzee_token');
    setUser(null);
    setOnboardingStep(0);
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-card rounded-lg p-8">
          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div>
          <p className="text-gray-600 mt-4">Loading...</p>
        </div>
      </div>
    );
  }

  // Show subscription modal if needed
  if (showSubscriptionModal && subscriptionStatus && !subscriptionStatus.isSubscribed) {
    return (
      <SubscriptionModal
        subscriptionStatus={subscriptionStatus}
        onClose={() => setShowSubscriptionModal(false)}
        onSubscribe={() => {
          setShowSubscriptionModal(false);
          checkSubscriptionStatus();
        }}
      />
    );
  }

  // Onboarding flow
  if (user && onboardingStep > 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-card rounded-lg p-8 w-full max-w-md">
          {onboardingStep === 1 && (
            <LocationInput
              onNext={(city) => {
                setUser(prev => ({ ...prev, city }));
                setOnboardingStep(2);
              }}
            />
          )}
          {onboardingStep === 2 && (
            <ValueSelection
              onNext={(values) => {
                setUser(prev => ({ ...prev, values }));
                setOnboardingStep(3);
              }}
            />
          )}
          {onboardingStep === 3 && (
            <BlockerSelection
              onComplete={(blockers) => {
                handleOnboardingComplete({
                  city: user.city,
                  values: user.values,
                  blockers
                });
              }}
            />
          )}
        </div>
      </div>
    );
  }

  // Login screen
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-card rounded-lg p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Wayzee</h1>
            <p className="text-gray-600">Find clarity and purpose in your journey</p>
          </div>
          <EmailSignup onLogin={handleLogin} />
        </div>
      </div>
    );
  }

  // Main dashboard
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass-card p-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Wayzee</h1>
          <p className="text-sm text-gray-600">Welcome back, {user.email}</p>
        </div>
        <div className="flex items-center gap-4">
          {subscriptionStatus && (
            <div className="text-sm">
              {subscriptionStatus.isSubscribed ? (
                <span className="text-green-600 font-semibold">Subscribed</span>
              ) : (
                <span className="text-orange-600">
                  Trial: {subscriptionStatus.daysRemaining} days left
                </span>
              )}
            </div>
          )}
          <button
            onClick={handleLogout}
            className="text-gray-600 hover:text-gray-800 transition-colors"
          >
            <i className="fas fa-sign-out-alt"></i>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto p-4 space-y-6">
        {/* Mood Tracker */}
        <MoodTracker user={user} />
        
        {/* Voice Journal */}
        <VoiceJournal user={user} />
        
        {/* Goal Engine */}
        <GoalEngine user={user} />
        
        {/* Daily Nudges */}
        <DailyNudges user={user} />
      </main>
    </div>
  );
}

export default App;
