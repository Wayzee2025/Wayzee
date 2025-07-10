const API_BASE = '/api';

async function apiRequest(method, endpoint, data = null) {
  const token = localStorage.getItem('wayzee_token');
  
  const config = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  if (data && method !== 'GET') {
    config.body = JSON.stringify(data);
  }

  const url = `${API_BASE}${endpoint}`;
  console.log('Making API request:', method, url, data);
  
  const response = await fetch(url, config);
  
  console.log('Response status:', response.status, response.statusText);
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('API Error:', errorData);
    throw new Error(errorData.error || 'Request failed');
  }

  return response.json();
}

// Make apiRequest available globally
window.apiRequest = apiRequest;
