import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { ApiClient } from '../lib/ApiClient';
import type { RequestMetrics } from '../lib/types';
import { CircuitState } from '../lib/types';
import './Dashboard.css';

// Memoized metric item to prevent unnecessary re-renders
const MetricItem = memo(({ metric }: { metric: RequestMetrics }) => (
  <div
    className={`metric-item ${metric.success ? 'success' : 'failure'}`}
  >
    <div className="metric-header">
      <span className="metric-endpoint">{metric.endpoint}</span>
      <span className="metric-status">
        {metric.success ? '✓ Success' : '✗ Failed'}
      </span>
    </div>
    <div className="metric-details">
      <span>Attempts: {metric.attempts}</span>
      <span>
        Duration:{' '}
        {metric.endTime
          ? `${metric.endTime - metric.startTime}ms`
          : 'N/A'}
      </span>
      <span>Circuit: {metric.circuitState}</span>
    </div>
    {metric.error && (
      <div className="metric-error">{metric.error}</div>
    )}
  </div>
));

MetricItem.displayName = 'MetricItem';

interface Props {
  apiClient: ApiClient;
}

export function Dashboard({ apiClient }: Props) {
  const [metrics, setMetrics] = useState<RequestMetrics[]>([]);
  const [circuitState, setCircuitState] = useState<CircuitState>(CircuitState.CLOSED);
  const [inFlightCount, setInFlightCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [circuitBreakerStep, setCircuitBreakerStep] = useState(0);

  useEffect(() => {
    const unsubscribe = apiClient.onMetrics((metric) => {
      setMetrics((prev) => [metric, ...prev].slice(0, 20)); // Keep last 20
      setCircuitState(apiClient.getCircuitState());
    });

    // Optimize: Poll less frequently and only when needed
    const interval = setInterval(() => {
      const count = apiClient.getInFlightCount();
      if (count !== inFlightCount) {
        setInFlightCount(count);
      }
    }, 200); // Reduced from 100ms

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [apiClient]);

  const makeSuccessRequest = async () => {
    setIsLoading(true);
    try {
      await apiClient.get('/success');
    } catch (error) {
      console.error('Request failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const makeFailureRequest = async () => {
    setIsLoading(true);
    try {
      await apiClient.get('/failure');
    } catch (error) {
      console.error('Expected failure:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const makeDuplicateRequests = async () => {
    setIsLoading(true);
    try {
      // Make 5 identical requests simultaneously - only 1 should actually execute
      await Promise.allSettled([
        apiClient.get('/duplicate-test'),
        apiClient.get('/duplicate-test'),
        apiClient.get('/duplicate-test'),
        apiClient.get('/duplicate-test'),
        apiClient.get('/duplicate-test'),
      ]);
    } catch (error) {
      console.error('Duplicate test failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const resetCircuit = () => {
    apiClient.resetCircuitBreaker();
    setCircuitState(apiClient.getCircuitState());
  };

  const clearMetrics = useCallback(() => {
    apiClient.clearMetrics();
    setMetrics([]);
    setCircuitBreakerStep(0);
  }, [apiClient]);

  const runCircuitBreakerDemo = async () => {
    setIsLoading(true);
    setCircuitBreakerStep(1);
    
    // Step 1-3: Make 3 failed requests to open the circuit
    for (let i = 0; i < 3; i++) {
      try {
        await makeFailureRequest();
      } catch (error) {
        // Expected
      }
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    setCircuitBreakerStep(2);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Step 2: Try to make a request - it should be blocked
    setCircuitBreakerStep(3);
    try {
      await makeFailureRequest();
    } catch (error) {
      // Expected - circuit is open
    }
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 3: Wait for timeout (5 seconds total)
    setCircuitBreakerStep(4);
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 4: Circuit moves to HALF_OPEN, make success requests
    setCircuitBreakerStep(5);
    try {
      await makeSuccessRequest();
      await new Promise(resolve => setTimeout(resolve, 500));
      await makeSuccessRequest();
    } catch (error) {
      console.error('Error in recovery:', error);
    }
    
    setCircuitBreakerStep(6);
    setIsLoading(false);
  };

  const getCircuitStateClass = () => {
    switch (circuitState) {
      case CircuitState.CLOSED:
        return 'circuit-closed';
      case CircuitState.OPEN:
        return 'circuit-open';
      case CircuitState.HALF_OPEN:
        return 'circuit-half-open';
    }
  };

  // Memoize expensive calculations
  const { successCount, failureCount } = useMemo(() => {
    return {
      successCount: metrics.filter((m) => m.success).length,
      failureCount: metrics.filter((m) => !m.success).length,
    };
  }, [metrics]);

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>🔄 API Client with Reliability Patterns</h1>
        <p className="subtitle">
          Demonstrating Request Deduplication, Exponential Backoff & Circuit Breaker
        </p>
      </header>

      <div className="status-panel">
        <div className="status-card">
          <h3>Circuit Breaker</h3>
          <div className={`circuit-state ${getCircuitStateClass()}`}>
            {circuitState}
          </div>
          <button onClick={resetCircuit} className="reset-button">
            Reset Circuit
          </button>
        </div>

        <div className="status-card">
          <h3>Request Stats</h3>
          <div className="stats">
            <div className="stat-item success">✓ Success: {successCount}</div>
            <div className="stat-item failure">✗ Failed: {failureCount}</div>
            <div className="stat-item in-flight">
              ⟳ In-Flight: {inFlightCount}
            </div>
          </div>
        </div>
      </div>

      <div className="circuit-breaker-guide">
        <h2>🛡️ Circuit Breaker Demo</h2>
        <div className="demo-steps">
          <div className={`demo-step ${circuitBreakerStep >= 1 ? 'active' : ''} ${circuitBreakerStep > 1 ? 'completed' : ''}`}>
            <span className="step-number">1</span>
            <div className="step-content">
              <strong>Trigger Failures</strong>
              <p>Make 3 failed requests to open the circuit</p>
            </div>
          </div>
          <div className={`demo-step ${circuitBreakerStep >= 2 ? 'active' : ''} ${circuitBreakerStep > 2 ? 'completed' : ''}`}>
            <span className="step-number">2</span>
            <div className="step-content">
              <strong>Circuit Opens</strong>
              <p>Circuit breaker opens - requests are blocked</p>
            </div>
          </div>
          <div className={`demo-step ${circuitBreakerStep >= 3 ? 'active' : ''} ${circuitBreakerStep > 3 ? 'completed' : ''}`}>
            <span className="step-number">3</span>
            <div className="step-content">
              <strong>Fast Fail</strong>
              <p>New requests fail immediately (no retry)</p>
            </div>
          </div>
          <div className={`demo-step ${circuitBreakerStep >= 4 ? 'active' : ''} ${circuitBreakerStep > 4 ? 'completed' : ''}`}>
            <span className="step-number">4</span>
            <div className="step-content">
              <strong>Wait Period</strong>
              <p>Circuit waits 5 seconds before trying again</p>
            </div>
          </div>
          <div className={`demo-step ${circuitBreakerStep >= 5 ? 'active' : ''} ${circuitBreakerStep > 5 ? 'completed' : ''}`}>
            <span className="step-number">5</span>
            <div className="step-content">
              <strong>Half-Open State</strong>
              <p>Test with success requests to recover</p>
            </div>
          </div>
          <div className={`demo-step ${circuitBreakerStep >= 6 ? 'active' : ''}`}>
            <span className="step-number">6</span>
            <div className="step-content">
              <strong>Circuit Closes</strong>
              <p>After 2 successes, circuit returns to normal</p>
            </div>
          </div>
        </div>
        <button
          onClick={runCircuitBreakerDemo}
          disabled={isLoading}
          className="demo-button"
        >
          {isLoading ? '⏳ Running Demo...' : '▶️ Run Circuit Breaker Demo'}
        </button>
      </div>

      <div className="controls">
        <h2>Manual Test Actions</h2>
        <div className="button-group">
          <button
            onClick={makeSuccessRequest}
            disabled={isLoading}
            className="action-button success-btn"
          >
            ✓ Success Request
          </button>
          <button
            onClick={makeFailureRequest}
            disabled={isLoading}
            className="action-button failure-btn"
          >
            ✗ Trigger Failure
          </button>
          <button
            onClick={makeDuplicateRequests}
            disabled={isLoading}
            className="action-button duplicate-btn"
          >
            🔄 Test Deduplication (5x)
          </button>
          <button onClick={clearMetrics} className="action-button clear-btn">
            Clear Metrics
          </button>
        </div>
      </div>

      <div className="metrics-panel">
        <h2>Request Metrics</h2>
        {metrics.length === 0 ? (
          <p className="no-metrics">No requests yet. Try the actions above!</p>
        ) : (
          <div className="metrics-list">
            {metrics.map((metric) => (
              <MetricItem key={metric.requestId} metric={metric} />
            ))}
          </div>
        )}
      </div>

      <div className="info-panel">
        <h2>How It Works</h2>
        <div className="info-cards">
          <div className="info-card">
            <h3>🔄 Request Deduplication</h3>
            <p>
              Prevents duplicate concurrent requests. Multiple identical requests
              return the same promise, executing only once.
            </p>
          </div>
          <div className="info-card">
            <h3>⏱️ Exponential Backoff</h3>
            <p>
              Failed requests automatically retry with increasing delays (100ms →
              200ms → 400ms), preventing server overload.
            </p>
          </div>
          <div className="info-card">
            <h3>🛡️ Circuit Breaker</h3>
            <p>
              After 3 failures, circuit opens for 5 seconds. This isolates failing
              services and prevents cascading failures.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
