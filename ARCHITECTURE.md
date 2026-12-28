# PulseBench Architecture Notes

## 1. Why a Fixed Worker Pool Prevents Ephemeral Port Exhaustion

In `apps/cli/src/engine.ts`, PulseBench spawns a **fixed pool of `N` concurrent async workers** (`concurrency`) that loop sequentially until `endTime`, rather than firing `M` requests simultaneously via `Promise.all(requests.map(...))`.

### The Problem with Unbounded `Promise.all`

If you attempt to send 30,000 requests at once using `Promise.all`:

1. **Ephemeral Port Exhaustion (`EADDRNOTAVAIL`):** Every outbound TCP connection requires a unique local ephemeral port (typically ~16,000–28,000 ports available on Windows/Linux). When a connection closes, the OS places that socket into a `TIME_WAIT` state (usually 30–120 seconds) before the port can be reused. Firing 30,000 simultaneous requests exhausts the OS port table in milliseconds.
2. **Client-Side Queueing Distortion:** Launching tens of thousands of `fetch()` calls at once saturates Node.js's internal `libuv` thread pool and Undici connection queue. Measured latencies end up reflecting **local client queueing delay** rather than actual target server response time.
3. **Uncontrolled Burst Spikes:** Unbounded concurrency models a DDoS spike rather than sustained steady-state traffic (`N` active virtual users).

### How PulseBench's Fixed Worker Pool Solves It

- **Bounded Socket Footprint:** At any instant, at most `config.concurrency` (e.g., `50`) sockets are actively open.
- **Connection Reuse (HTTP Keep-Alive):** Because each worker waits for `await res.arrayBuffer()` before issuing its next `fetch()`, Node.js's built-in Undici agent reuses existing TCP connections from its keep-alive pool instead of opening 30,000 new sockets.
- **Accurate Backpressure:** If the target server slows down, each worker naturally slows down its request loop—accurately modeling how real concurrent users behave under load.

---

## 2. Core Pipeline Overview

```text
[CLI Flags] ──▶ [Fixed Worker Pool (N workers)] ──▶ [500ms Telemetry Ticker] ──▶ Live Console / Socket.io
                        │
                        ▼
               [Raw Latency Array]
                        │
                        ▼
             [calculateMetrics() Pure Fn] ──▶ p50 / p95 / p99 / RPS Summary
