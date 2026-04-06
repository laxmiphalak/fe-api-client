import { Dashboard } from './components/Dashboard';
import { ApiClient } from './lib/ApiClient';
import { setupMockFetch } from './lib/mockApi';
import './App.css';

// Setup mock API server
setupMockFetch();

// Initialize API client with reliability configurations
const apiClient = new ApiClient({
  baseURL: 'https://api.example.com',
  retry: {
    maxRetries: 3,
    initialDelayMs: 100,
    maxDelayMs: 2000,
    backoffMultiplier: 2,
  },
  circuitBreaker: {
    failureThreshold: 3, // Open circuit after 3 failures
    successThreshold: 2, // Close circuit after 2 successes in half-open state
    timeout: 5000, // Wait 5 seconds before trying again
  },
  timeout: 10000,
});

function App() {
  return (
    <div className="app">
      <Dashboard apiClient={apiClient} />
    </div>
  );
}

export default App;
