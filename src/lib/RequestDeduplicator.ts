/**
 * Request Deduplicator prevents duplicate concurrent requests to the same endpoint
 * by maintaining a cache of in-flight requests and returning the same promise.
 */
export class RequestDeduplicator {
  private inFlightRequests: Map<string, Promise<any>> = new Map();
  private readonly MAX_CACHE_SIZE = 50; // Prevent unbounded cache growth

  /**
   * Execute a request with deduplication
   * @param key Unique identifier for the request (e.g., URL + method + body hash)
   * @param operation The actual request operation to execute
   * @returns Promise that resolves with the request result
   */
  async execute<T>(key: string, operation: () => Promise<T>): Promise<T> {
    // Check if this request is already in-flight
    const existingRequest = this.inFlightRequests.get(key);
    if (existingRequest) {
      return existingRequest;
    }

    // Prevent cache from growing too large (LRU-style)
    if (this.inFlightRequests.size >= this.MAX_CACHE_SIZE) {
      const firstKey = this.inFlightRequests.keys().next().value;
      if (firstKey) {
        this.inFlightRequests.delete(firstKey);
      }
    }

    // Create new request and store it
    const request = operation()
      .then((result) => {
        // Clean up after successful completion
        this.inFlightRequests.delete(key);
        return result;
      })
      .catch((error) => {
        // Clean up after error
        this.inFlightRequests.delete(key);
        throw error;
      });

    this.inFlightRequests.set(key, request);
    return request;
  }

  /**
   * Clear all in-flight requests
   */
  clear(): void {
    this.inFlightRequests.clear();
  }

  /**
   * Get the number of in-flight requests
   */
  getInFlightCount(): number {
    return this.inFlightRequests.size;
  }
}
