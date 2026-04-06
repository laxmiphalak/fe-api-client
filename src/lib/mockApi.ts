/**
 * Mock API Server
 * Simulates various API endpoints for testing reliability patterns
 */

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let requestCounter = 0;

export const mockApiServer = {
  /**
   * Simulate a successful API response
   */
  async handleSuccess(): Promise<{ message: string; timestamp: number }> {
    await delay(500); // Simulate network latency
    requestCounter++;
    return {
      message: `Success! Request #${requestCounter}`,
      timestamp: Date.now(),
    };
  },

  /**
   * Simulate a failing API endpoint
   */
  async handleFailure(): Promise<never> {
    await delay(300);
    throw new Error('Simulated API failure - service unavailable');
  },

  /**
   * Simulate endpoint for deduplication testing
   */
  async handleDuplicateTest(): Promise<{ message: string; id: string }> {
    const requestId = Math.random().toString(36).substr(2, 9);
    console.log(`🔄 Actually executing request ${requestId}`);
    await delay(800);
    return {
      message: 'Deduplication test completed',
      id: requestId,
    };
  },

  /**
   * Get request counter
   */
  getRequestCount() {
    return requestCounter;
  },

  /**
   * Reset counter
   */
  resetCounter() {
    requestCounter = 0;
  },
};

/**
 * Mock fetch implementation for testing
 */
export function setupMockFetch(): () => void {
  const originalFetch = window.fetch;

  window.fetch = async (url: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlString = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url;

    // Parse the endpoint
    if (urlString.includes('/success')) {
      try {
        const data = await mockApiServer.handleSuccess();
        return new Response(JSON.stringify(data), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (error) {
        return new Response(JSON.stringify({ error: (error as Error).message }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    if (urlString.includes('/failure')) {
      try {
        await mockApiServer.handleFailure();
        return new Response('Should not reach here', { status: 200 });
      } catch (error) {
        return new Response(JSON.stringify({ error: (error as Error).message }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    if (urlString.includes('/duplicate-test')) {
      try {
        const data = await mockApiServer.handleDuplicateTest();
        return new Response(JSON.stringify(data), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (error) {
        return new Response(JSON.stringify({ error: (error as Error).message }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    // Fallback to original fetch for unmocked endpoints
    return originalFetch(url, init);
  };

  // Return cleanup function to restore original fetch
  return () => {
    window.fetch = originalFetch;
  };
}
