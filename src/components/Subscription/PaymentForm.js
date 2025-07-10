const { useState, useEffect } = React;
import { apiRequest } from '../../utils/api.js';

// Initialize Stripe
const stripe = window.Stripe(window.VITE_STRIPE_PUBLIC_KEY || 'pk_test_default');

function PaymentForm({ planType, onSuccess, onError }) {
  const [loading, setLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState('');
  const [elements, setElements] = useState(null);
  const [cardElement, setCardElement] = useState(null);

  useEffect(() => {
    createSubscription();
  }, [planType]);

  useEffect(() => {
    if (clientSecret && !elements) {
      const stripeElements = stripe.elements({
        clientSecret,
        appearance: {
          theme: 'stripe',
          variables: {
            colorPrimary: '#3b82f6',
          }
        }
      });
      
      const paymentElement = stripeElements.create('payment');
      paymentElement.mount('#payment-element');
      
      setElements(stripeElements);
      setCardElement(paymentElement);
    }
  }, [clientSecret]);

  const createSubscription = async () => {
    try {
      const response = await apiRequest('POST', '/api/subscription/create', {
        planType
      });
      
      setClientSecret(response.clientSecret);
    } catch (error) {
      console.error('Failed to create subscription:', error);
      onError('Failed to initialize payment');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!elements || !stripe) {
      return;
    }

    setLoading(true);

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: window.location.origin,
        },
        redirect: 'if_required'
      });

      if (error) {
        onError(error.message);
      } else {
        onSuccess();
      }
    } catch (err) {
      onError('Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!clientSecret) {
    return (
      <div className="text-center py-4">
        <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
        <p className="text-gray-600">Initializing payment...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div id="payment-element" className="mb-6">
        {/* Stripe Elements will mount here */}
      </div>
      
      <button
        type="submit"
        disabled={loading || !elements}
        className="w-full bg-blue-500 text-white py-3 px-4 rounded-md hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
      >
        {loading ? (
          <>
            <i className="fas fa-spinner fa-spin mr-2"></i>
            Processing...
          </>
        ) : (
          'Complete Subscription'
        )}
      </button>
      
      <div className="mt-4 text-center">
        <div className="flex items-center justify-center text-xs text-gray-500">
          <i className="fas fa-lock mr-1"></i>
          Secured by Stripe
        </div>
      </div>
    </form>
  );
}

export default PaymentForm;
