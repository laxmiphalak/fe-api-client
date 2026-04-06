import type { ApiClientConfig, RequestMetrics } from './types';
import { CircuitBreaker } from './CircuitBreaker';
import { RetryStrategy } from './RetryStrategy';
import { RequestDeduplicator } from './RequestDeduplicator';

export class ApiClient {
  private config: ApiClientConfig;
  private circuitBreaker: CircuitBreaker;
  private retryStrategy: RetryStrategy;
  private deduplicator: RequestDeduplicator;
  private metrics: RequestMetrics[] = [];
  private metricsListeners: Array<(metrics: RequestMetrics) => void> = [];
  private readonly MAX_METRICS = 100; // Limit metrics to prevent memory bloat

  constructor(config: ApiClientConfig) {
    this.config = config;
    this.circuitBreaker = new CircuitBreaker(config.circuitBreaker);
    this.retryStrategy = new RetryStrategy(config.retry);
    this.deduplicator = new RequestDeduplicator();
  }

  /**
   * Make a GET request with retry, circuit breaker, and deduplication
   */
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>('GET', endpoint);
  }

  /**
   * Make a POST request with retry, circuit breaker, and deduplication
   */
  async post<T>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>('POST', endpoint, body);
  }

  /**
   * Core request method with all reliability patterns applied
   */
  private async request<T>(
    method: string,
    endpoint: string,
    body?: any
  ): Promise<T> {
    const requestId = this.generateRequestId();
    const url = `${this.config.baseURL}${endpoint}`;
    const dedupeKey = this.createDedupeKey(method, endpoint, body);

    const metric: RequestMetrics = {
      requestId,
      endpoint,
      attempts: 0,
      startTime: Date.now(),
      success: false,
      circuitState: this.circuitBreaker.getState(),
    };

    try {
      // Use deduplicator to prevent duplicate concurrent requests
      const result = await this.deduplicator.execute(dedupeKey, async () => {
        // Execute with circuit breaker
        return await this.circuitBreaker.execute(async () => {
          // Execute with retry strategy
          return await this.retryStrategy.execute(
            async () => {
              metric.attempts++;
              return await this.performRequest<T>(method, url, body);
            },
            (attempt, delay) => {
              console.log(`Retry attempt ${attempt} after ${delay}ms delay`);
            }
          );
        });
      });

      metric.success = true;
      metric.endTime = Date.now();
      this.addMetric(metric);
      return result;
    } catch (error) {
      metric.success = false;
      metric.error = (error as Error).message;
      metric.endTime = Date.now();
      metric.circuitState = this.circuitBreaker.getState();
      this.addMetric(metric);
      throw error;
    }
  }

  /**
   * Perform the actual HTTP request
   */
  private async performRequest<T>(
    method: string,
    url: string,
    body?: any
  ): Promise<T> {
    const controller = new AbortController();
    const timeout = this.config.timeout || 10000;

    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      if ((error as Error).name === 'AbortError') {
        throw new Error(`Request timeout after ${timeout}ms`);
      }
      throw error;
    }
  }

  /**
   * Create a unique key for request deduplication
   */
  private createDedupeKey(method: string, endpoint: string, body?: any): string {
    const bodyHash = body ? JSON.stringify(body) : '';
    return `${method}:${endpoint}:${bodyHash}`;
  }

  /**
   * Generate a unique request ID
   */
  private generateRequestId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Add metrics and notify listeners
   */
  private addMetric(metric: RequestMetrics): void {
    this.metrics.push(metric);
    // Keep only the most recent metrics to prevent memory bloat
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics = this.metrics.slice(-this.MAX_METRICS);
    }
    this.metricsListeners.forEach((listener) => listener(metric));
  }

  /**
   * Subscribe to metrics updates
   */
  onMetrics(callback: (metrics: RequestMetrics) => void): () => void {
    this.metricsListeners.push(callback);
    return () => {
      const index = this.metricsListeners.indexOf(callback);
      if (index > -1) {
        this.metricsListeners.splice(index, 1);
      }
    };
  }

  /**
   * Get all metrics
   */
  getMetrics(): RequestMetrics[] {
    return [...this.metrics];
  }

  /**
   * Clear metrics
   */
  clearMetrics(): void {
    this.metrics = [];
  }

  /**
   * Reset circuit breaker
   */
  resetCircuitBreaker(): void {
    this.circuitBreaker.reset();
  }

  /**
   * Get circuit breaker state
   */
  getCircuitState() {
    return this.circuitBreaker.getState();
  }

  /**
   * Get in-flight request count
   */
  getInFlightCount(): number {
    return this.deduplicator.getInFlightCount();
  }
}
