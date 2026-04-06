export interface RetryConfig {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

export interface CircuitBreakerConfig {
  failureThreshold: number;
  successThreshold: number;
  timeout: number; // Time in ms before attempting to close circuit
}

export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export interface RequestMetrics {
  requestId: string;
  endpoint: string;
  attempts: number;
  startTime: number;
  endTime?: number;
  success: boolean;
  error?: string;
  circuitState: CircuitState;
}

export interface ApiClientConfig {
  baseURL: string;
  retry: RetryConfig;
  circuitBreaker: CircuitBreakerConfig;
  timeout?: number;
}
