import {performance} from "node:perf_hooks";
//* Concurrent Worker Pool

import { calculateMetrics, type LoadTestSummary } from "./metrics.js";


export interface LoadConfig {
    url: string;
    method?: string;
    concurrency: number;
    durationSec: number;
    headers?: Record<string, string>;
    body?: string;
    onBatch?: (batch: {
        timestamp: number; 
        rps: number;
        p95Ms: number;
        errors: number
    }) => void;
}

export async function runLoadTest(config: LoadConfig): Promise<LoadTestSummary> {
    const latencies: number[] = [];
    let errorCount = 0;
    const startTime = performance.now();
    const endTime = startTime + config.durationSec * 1000;

    let windowLatencies: number[] = [];
    let windowErrors = 0;

    const ticker = setInterval(() => {
        if (!config.onBatch) return;
        const sorted = [...windowLatencies].sort((a,b) => a-b);
        const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 0;
        config.onBatch({
            timestamp: Date.now(),
            rps: (windowLatencies.length + windowErrors) * 2, // 500ms window -> per sec
            p95Ms: Number(p95?.toFixed(2)),
            errors: windowErrors,
        });
        windowLatencies = [];
        windowErrors = 0;
    }, 500);

    const worker = async () => {
        while (performance.now() < endTime) {
            const reqStart = performance.now();
            try {

                const res = await fetch(config.url, {
                    method: config.method ?? "GET",
                    headers: config.headers ?? {},
                    body: config.body ?? null,
                })

                await res.arrayBuffer(); // Consume full response body for accurate timing
                const elapsed = performance.now() - reqStart;

                if (res.ok){
                    latencies.push(elapsed);
                    windowLatencies.push(elapsed)
                } else {
                    errorCount++;
                    windowErrors++;
                }
            } catch {
                errorCount++;
                windowErrors++;
            }
        }
    };
    
    try {
        await Promise.all(Array.from({ length: config.concurrency }, () => worker()));
    } catch (error) {
        clearInterval(ticker);
    }

    return calculateMetrics(latencies, errorCount, performance.now() - startTime);
}