/**
 * todo: Command-line Argument Parsing (commander)
 * todo: CLI String-to-Number Coercion
 * Todo: Local vs. Public Load Testing
 */

import { Command } from 'commander'
import { runLoadTest } from './engine.js';


const program = new Command();

program
    .name("pulse-bench")
    .description("Concurrent HTTP load testing CLI")
    .version("1.0.0")
    .requiredOption("-u, --url <url>", "Target URL to benchmark")
    .option("-c, --concurrency <number>", "Number of concurrent virtual users", "10")
    .option("-d, --duration <seconds>", "Test duration in seconds", "5")
    .option("-m, --method <method>", "HTTP method (GET, POST, etc.)", "GET")
    .action(async (options) => {
        const concurrency = Number(options.concurrency);
        const durationSec = Number(options.duration);

        if (!Number.isFinite(concurrency) || concurrency < 1) {
            console.error("Error: --concurrency must be a positive number.");
            process.exit(1);
        }

        if (!Number.isFinite(durationSec) || durationSec < 1) {
            console.error("Error: --duration must be a positive number.")
            process.exit(1)
        }

        console.log(
            `Starting load test on ${options.url} (${concurrency} workers for ${durationSec}s)...\n`
        )

        const summary = await runLoadTest({
            url: options.url,
            method: options.method,
            concurrency,
            durationSec,
            onBatch: (batch) => {
                process.stdout.write(
                    `\r[Live] RPS: ${batch.rps} | p95: ${batch.p95Ms}ms | Errors: ${batch.errors} `
                )
            }
        })

        console.log("\n\n=== Load Test Summary ===")
        console.log(summary)
    })
program.parse();