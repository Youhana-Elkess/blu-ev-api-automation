import { MetricsCollector } from '../utils/metrics-collector';

class PerfReporter {
  onEnd() {
    const summary = MetricsCollector.getSummary();
    if (summary.length === 0) return;

    console.log('\n' + '═'.repeat(100));
    console.log('                    API PERFORMANCE SUMMARY');
    console.log('═'.repeat(100));

    const header = `${'ENDPOINT'.padEnd(55)} ${'CALLS'.padStart(6)} ${'AVG(ms)'.padStart(8)} ${'MIN(ms)'.padStart(8)} ${'MAX(ms)'.padStart(8)} ${'P95(ms)'.padStart(8)}  FAILS`;
    console.log(header);
    console.log('─'.repeat(100));

    for (const s of summary) {
      const endpoint = s.endpoint.length > 53
        ? s.endpoint.slice(0, 50) + '...'
        : s.endpoint.padEnd(53);
      const line =
        `${endpoint}  ` +
        `${String(s.count).padStart(6)} ` +
        `${String(s.avgMs).padStart(8)} ` +
        `${String(s.minMs).padStart(8)} ` +
        `${String(s.maxMs).padStart(8)} ` +
        `${String(s.p95Ms).padStart(8)} ` +
        `  ${String(s.failures).padStart(3)}`;

      if (s.avgMs >= 2000) {
        console.log(`⚠ ${line}  SLOW`);
      } else {
        console.log(`  ${line}`);
      }
    }

    console.log('─'.repeat(100));
    console.log(`Total API calls: ${MetricsCollector.getAll().length}`);
    console.log('═'.repeat(100) + '\n');

    MetricsCollector.reset();
  }
}

export default PerfReporter;
