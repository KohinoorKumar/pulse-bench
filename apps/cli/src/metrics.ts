// Exact Latency Percentiles

export interface LoadTestSummary {
    totalRequests: number;
    successCount: number;
    errorCount: number;
    durationSec: number;
    rps: number; //throughput
    minMs: number;
    avgMs: number;
    p50Ms: number;
    p95Ms: number;
    p99Ms: number;
    maxMs: number;
}


export function calculateMetrics(
    latenciesMs: number[],
    errorCount: number,
    totalDurationMs: number
): LoadTestSummary {
    const sorted = [...latenciesMs].sort((a, b) => a - b);
    const totalRequests = latenciesMs.length + errorCount; 
    const durationSec = Math.max(totalDurationMs / 1000, 0.001);

    const percentile = (p: number): number => {
        if (sorted.length === 0) return 0;
        const index = Math.ceil((p / 100) * sorted.length) - 1;
        return Number(sorted[Math.max(0, Math.min(index, sorted.length - 1))]?.toFixed(2))
    }

    const sum = sorted.reduce((acc, val) => acc + val, 0);

    return {
        totalRequests,
        successCount: sorted.length,
        errorCount,
        durationSec: Number(durationSec.toFixed(2)),
        rps: Number((totalRequests / durationSec).toFixed(2)),
        minMs: sorted.length ? Number(sorted[0]?.toFixed(2)) : 0,
        avgMs: sorted.length ? Number((sum / sorted.length).toFixed(2)): 0,
        p50Ms: percentile(50),
        p95Ms: percentile(95),
        p99Ms: percentile(99),
        maxMs: sorted.length ? Number(sorted[sorted.length - 1]?.toFixed(2)) : 0,
    }

}