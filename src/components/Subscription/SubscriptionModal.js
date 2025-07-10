const { useState } = React;
import PaymentForm from './PaymentForm.js';

function SubscriptionModal({ subscriptionStatus, onClose, onSubscribe }) {
  const [selectedPlan, setSelectedPlan] = useState('monthly');
  const [showPayment, setShowPayment] = useState(false);

  const plans = {
    monthly: {
      name: 'Monthly',
      price: 19.95,
      period: 'month',
      description: 'Perfect for trying out Wayzee'
    },
    yearly: {
      name: 'Yearly',
      price: 199.00,
      period: 'year',
      description: 'Best value - 2 months free!',
      savings: 'Save $39.40'
    }
  };

  const handleContinue = () => {
    setShowPayment(true);
  };

  const handleRemindLater = () => {
    onClose();
    // Set reminder for tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    localStorage.setItem('wayzee_remind_date', tomorrow.toISOString());
  };

  if (showPayment) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="glass-card rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-800">Complete Subscription</h2>
              <button
                onClick={() => setShowPayment(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <i className="fas fa-arrow-left"></i>
              </button>
            </div>
            
            <div className="mb-6">
              <div className="bg-blue-50 rounded-lg p-4">
                <h3 className="font-semibold text-blue-800">
                  {plans[selectedPlan].name} Plan
                </h3>
                <p className="text-2xl font-bold text-blue-800">
                  ${plans[selectedPlan].price}
                  <span className="text-sm font-normal">/{plans[selectedPlan].period}</span>
                </p>
                {plans[selectedPlan].savings && (
                  <p className="text-sm text-green-600 font-medium">
                    {plans[selectedPlan].savings}
                  </p>
                )}
              </div>
            </div>
            
            <PaymentForm
              planType={selectedPlan}
              onSuccess={onSubscribe}
              onError={(error) => {
                console.error('Payment error:', error);
                alert('Payment failed. Please try again.');
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="glass-card rounded-lg max-w-md w-full">
        <div className="p-6">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Your Trial Has Ended</h2>
            <p className="text-gray-600">
              Continue your journey with Wayzee to keep receiving personalized guidance and support.
            </p>
          </div>
          
          {/* Plan Selection */}
          <div className="space-y-3 mb-6">
            {Object.entries(plans).map(([key, plan]) => (
              <div
                key={key}
                onClick={() => setSelectedPlan(key)}
                className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                  selectedPlan === key 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold text-gray-800">{plan.name}</h3>
                    <p className="text-sm text-gray-600">{plan.description}</p>
                    {plan.savings && (
                      <p className="text-sm text-green-600 font-medium">{plan.savings}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-gray-800">
                      ${plan.price}
                    </p>
                    <p className="text-sm text-gray-600">/{plan.period}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {/* Features */}
          <div className="mb-6">
            <h4 className="font-medium text-gray-800 mb-3">What you'll get:</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-center">
                <i className="fas fa-check text-green-500 mr-2"></i>
                Unlimited AI-powered goal recommendations
              </li>
              <li className="flex items-center">
                <i className="fas fa-check text-green-500 mr-2"></i>
                Personalized daily nudges and motivation
              </li>
              <li className="flex items-center">
                <i className="fas fa-check text-green-500 mr-2"></i>
                Voice journaling with AI insights
              </li>
              <li className="flex items-center">
                <i className="fas fa-check text-green-500 mr-2"></i>
                Progress tracking and celebrations
              </li>
              <li className="flex items-center">
                <i className="fas fa-check text-green-500 mr-2"></i>
                Local opportunities and resources
              </li>
            </ul>
          </div>
          
          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleContinue}
              className="w-full bg-blue-500 text-white py-3 px-4 rounded-md hover:bg-blue-600 transition-colors font-medium"
            >
              Subscribe to {plans[selectedPlan].name} - ${plans[selectedPlan].price}/{plans[selectedPlan].period}
            </button>
            
            <button
              onClick={handleRemindLater}
              className="w-full border border-gray-300 text-gray-700 py-3 px-4 rounded-md hover:bg-gray-50 transition-colors"
            >
              Remind Me Tomorrow
            </button>
          </div>
          
          <p className="text-xs text-gray-500 text-center mt-4">
            You can cancel anytime. No questions asked.
          </p>
        </div>
      </div>
    </div>
  );
}

export default SubscriptionModal;
