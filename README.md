# 🔄 API Client with Retry + Circuit Breaker

A React TypeScript application demonstrating **reliability engineering patterns** for robust client-side API communication. This project showcases enterprise-grade patterns for handling failures, preventing cascading failures, and optimizing network requests.

## 🎯 Key Features

### 1. **Request Deduplication**
Prevents duplicate concurrent requests to the same endpoint by maintaining a cache of in-flight requests and returning the same promise instance.

**Benefits:**
- Reduces unnecessary network traffic
- Prevents race conditions
- Optimizes server load

### 2. **Exponential Backoff Retry**
Automatically retries failed requests with increasing delays between attempts, including jitter to prevent thundering herd problems.

**Configuration:**
- Max retries: 3 attempts
- Initial delay: 100ms
- Backoff multiplier: 2x (100ms → 200ms → 400ms)
- Max delay: 2000ms
- Jitter: ±30% random variation

### 3. **Circuit Breaker Pattern**
Isolates failing services by "opening" the circuit after repeated failures, preventing cascading failures and allowing systems to recover.

**States:**
- **CLOSED**: Normal operation, requests pass through
- **OPEN**: Service is failing, requests are blocked (fast-fail)
- **HALF_OPEN**: Testing if service has recovered

**Configuration:**
- Failure threshold: 3 consecutive failures
- Success threshold: 2 consecutive successes (in half-open)
- Timeout: 5000ms before attempting recovery

## 🏗️ Architecture

```
┌─────────────┐
│  Dashboard  │  React UI Component
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  ApiClient  │  Orchestrates all reliability patterns
└──────┬──────┘
       │
       ├─────────────┬─────────────────┬──────────────────┐
       ▼             ▼                 ▼                  ▼
┌───────────┐ ┌──────────────┐ ┌──────────────┐  ┌────────┐
│Deduplicator│ │CircuitBreaker│ │RetryStrategy │  │ Fetch  │
└───────────┘ └──────────────┘ └──────────────┘  └────────┘
```

## 📁 Project Structure

```
src/
├── lib/
│   ├── types.ts                 # TypeScript interfaces and types
│   ├── ApiClient.ts             # Main API client orchestrator
│   ├── CircuitBreaker.ts        # Circuit breaker implementation
│   ├── RetryStrategy.ts         # Exponential backoff retry logic
│   ├── RequestDeduplicator.ts   # Request deduplication cache
│   └── mockApi.ts               # Mock API server for testing
├── components/
│   ├── Dashboard.tsx            # Main UI dashboard component
│   └── Dashboard.css            # Dashboard styles
├── App.tsx                      # Application entry point
└── App.css                      # Global styles
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm

### Installation & Setup

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Open your browser to the URL shown (typically http://localhost:5173)
```

### Production Build

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

## 🎮 How to Use

### Quick Start: Automated Demo

1. **Start the dev server** with `npm run dev`
2. **Click "▶️ Run Circuit Breaker Demo"** to see an automated walkthrough of all patterns
3. **Watch the 6-step visualization**:
   - Step 1: 3 failed requests trigger the circuit breaker
   - Step 2: Circuit opens (turns red)
   - Step 3: New requests are immediately blocked (fast-fail)
   - Step 4: 5-second timeout period
   - Step 5: Circuit goes half-open, tests with success requests
   - Step 6: Circuit closes (returns to green/normal)

### Manual Testing

**Test Individual Patterns:**
- **✓ Success Request**: Make a successful API call
- **✗ Trigger Failure**: Test retry logic with exponential backoff
- **🔄 Test Deduplication (5x)**: Send 5 identical concurrent requests (only 1 executes)
- **Clear Metrics**: Reset the metrics panel

**Monitor Real-Time:**
- **Circuit Breaker Status**: Watch state changes (CLOSED → OPEN → HALF_OPEN)
- **Request Stats**: Track success/failure counts
- **In-Flight Requests**: See concurrent request deduplication
- **Metrics Panel**: View detailed logs of each request with attempts, duration, and errors

## 🔍 What It Demonstrates

### Reliability Engineering
- Fault tolerance through automatic retries
- Graceful degradation with circuit breaker
- Request optimization via deduplication
- Real-time monitoring and observability

### Client-Side Architecture
- Clean separation of concerns
- Composable reliability patterns
- TypeScript for type safety
- Observable metrics and events
- Testable design with dependency injection

### Best Practices
- Exponential backoff with jitter
- Circuit breaker state machine
- Request deduplication cache
- Comprehensive error handling
- Real-time monitoring capabilities

## 📊 Monitoring

The dashboard provides real-time visibility into:
- **Circuit Breaker State**: Current state (CLOSED/OPEN/HALF_OPEN)
- **Request Statistics**: Success/failure counts
- **In-Flight Requests**: Current active request count
- **Request Metrics**: Individual request details including:
  - Endpoint called
  - Number of retry attempts
  - Duration
  - Success/failure status
  - Error messages

## 🛠️ Technology Stack

- **React 18**: Modern React with hooks
- **TypeScript**: Type-safe development
- **Vite**: Fast build tool and dev server
- **CSS3**: Modern styling with gradients and animations
- **Mock Fetch API**: Simulated backend for testing patterns

## 📂 Implementation Details

### Core Components

**ApiClient** (`src/lib/ApiClient.ts`)
- Orchestrates all reliability patterns
- Provides simple async API: `get()`, `post()`
- Emits real-time metrics for monitoring
- Handles timeouts and errors

**CircuitBreaker** (`src/lib/CircuitBreaker.ts`)
- Tracks failure/success counts
- Manages state transitions (CLOSED → OPEN → HALF_OPEN → CLOSED)
- Configurable thresholds and timeouts
- Fast-fail when circuit is open

**RetryStrategy** (`src/lib/RetryStrategy.ts`)
- Exponential backoff with jitter (prevents thundering herd)
- Configurable max retries and delays
- Callback support for retry notifications

**RequestDeduplicator** (`src/lib/RequestDeduplicator.ts`)
- In-memory cache of in-flight promises
- Automatic cleanup on success/failure
- Key-based deduplication (method + URL + body)

**Mock API** (`src/lib/mockApi.ts`)
- Intercepts fetch() calls
- Simulates network latency (300-800ms)
- Provides success/failure/deduplication test endpoints

## 🧪 Testing the Patterns

### Automated Circuit Breaker Demo
The easiest way to see all patterns in action:
1. Click **"▶️ Run Circuit Breaker Demo"**
2. Watch the 6-step visual guide as it:
   - Makes 3 failed requests (triggers circuit breaker)
   - Opens circuit (red status)
   - Blocks new requests (fast-fail)
   - Waits 5 seconds (timeout period)
   - Tests recovery with success requests (half-open)
   - Closes circuit back to normal (green status)

### Manual Testing Guide

#### Request Deduplication
1. Click **"🔄 Test Deduplication (5x)"**
2. Open browser console (F12)
3. You'll see **only ONE** log: `🔄 Actually executing request`
4. All 5 requests return the same result instantly
5. Check **In-Flight Requests** counter during execution

#### Exponential Backoff Retry
1. Click **"✗ Trigger Failure"** once
2. Watch the **Metrics Panel**
3. Observe retry attempts: 1 → 2 → 3 → 4
4. Note increasing delays: ~100ms → ~200ms → ~400ms
5. Final failure after max retries exceeded

#### Circuit Breaker (Manual)
1. Click **"✗ Trigger Failure"** 3 times rapidly
2. Circuit state changes to **OPEN** (red background)
3. Try another failure request - it's **blocked immediately** (no retries)
4. Wait 5 seconds
5. Circuit moves to **HALF_OPEN** (yellow)
6. Click **"✓ Success Request"** twice
7. Circuit closes back to **CLOSED** (green)

### Understanding the Metrics

Each request in the metrics panel shows:
- **Endpoint**: Which API endpoint was called
- **Attempts**: How many retry attempts were made
- **Duration**: Total time including retries
- **Circuit State**: Circuit breaker state during the request
- **Error Message**: Reason for failure (if any)

## 📈 Performance Benefits

- **Reduced Load**: Deduplication prevents redundant requests
- **Faster Failures**: Circuit breaker provides fast-fail behavior
- **Better UX**: Exponential backoff prevents request storms
- **System Protection**: Prevents cascading failures in distributed systems

## 🎓 Learning Outcomes

This project demonstrates:
- **Resilient Client Applications**: How to handle failures gracefully
- **Enterprise Reliability Patterns**: Circuit breaker, retry, and deduplication
- **React State Management**: Managing complex async state
- **TypeScript Best Practices**: Strong typing for better maintainability
- **Real-time Monitoring**: Observable systems with metrics
- **Clean Architecture**: Separation of concerns and composability

## 💡 Use Cases

These patterns are essential for:
- **Microservices Architecture**: Prevent cascading failures between services
- **Mobile Apps**: Handle unreliable network connections
- **Third-party API Integration**: Gracefully handle external service outages
- **High-traffic Applications**: Reduce server load with deduplication
- **Distributed Systems**: Improve overall system reliability

## 🔧 Configuration

Customize the API client in [src/App.tsx](src/App.tsx):

```typescript
const apiClient = new ApiClient({
  baseURL: 'https://api.example.com',
  retry: {
    maxRetries: 3,           // Number of retry attempts
    initialDelayMs: 100,     // Starting delay
    maxDelayMs: 2000,        // Maximum delay cap
    backoffMultiplier: 2,    // Exponential growth factor
  },
  circuitBreaker: {
    failureThreshold: 3,     // Failures before opening circuit
    successThreshold: 2,     // Successes to close circuit
    timeout: 5000,           // Wait time before retry (ms)
  },
  timeout: 10000,            // Request timeout (ms)
});
```

## 🐛 Troubleshooting

**Port already in use:**
```bash
# Kill process on port 5173
lsof -ti:5173 | xargs kill -9
npm run dev
```

**Dependencies not installing:**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

**TypeScript errors:**
```bash
# Check for errors
npm run build
```

## 📝 License

MIT

---

Built with ❤️ to demonstrate reliability engineering patterns in modern web applications.


