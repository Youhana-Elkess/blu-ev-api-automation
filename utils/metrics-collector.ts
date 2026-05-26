export interface ApiMetric {
  endpoint: string;
  method: string;
  status: number;
  durationMs: number;
  timestamp: string;
  success: boolean;
}

export interface EndpointSummary {
  endpoint: string;
  count: number;
  avgMs: number;
  minMs: number;
  maxMs: number;
  p95Ms: number;
  failures: number;
}

export class MetricsCollector {
  private static metrics: ApiMetric[] = [];

  static record(metric: ApiMetric): void {
    this.metrics.push(metric);
  }

  static getAll(): ApiMetric[] {
    return [...this.metrics];
  }

  static getSummary(): EndpointSummary[] {
    const groups = new Map<string, ApiMetric[]>();
    for (const m of this.metrics) {
      const key = `${m.method} ${m.endpoint}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(m);
    }

    return Array.from(groups.entries()).map(([endpoint, calls]) => {
      const durations = calls.map(c => c.durationMs).sort((a, b) => a - b);
      const sum = durations.reduce((a, b) => a + b, 0);
      return {
        endpoint,
        count: calls.length,
        avgMs: durations.length > 0 ? Math.round(sum / durations.length) : 0,
        minMs: durations[0] || 0,
        maxMs: durations[durations.length - 1] || 0,
        p95Ms: percentile(durations, 95),
        failures: calls.filter(c => !c.success).length,
      };
    });
  }

  static reset(): void {
    this.metrics = [];
  }
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'fetch'];

export function createTimedRequest(request: any): any {
  return new Proxy(request, {
    get(target, prop, receiver) {
      if (HTTP_METHODS.includes(prop as string)) {
        return async (...args: any[]) => {
          const url = typeof args[0] === 'string' ? args[0] : String(args[0]);
          const start = performance.now();
          try {
            const originalMethod = Reflect.get(target, prop, receiver) as Function;
            const response: any = await originalMethod.apply(target, args);
            MetricsCollector.record({
              endpoint: url,
              method: (prop as string).toUpperCase(),
              status: response.status(),
              durationMs: Math.round(performance.now() - start),
              timestamp: new Date().toISOString(),
              success: response.ok(),
            });
            return response;
          } catch (err) {
            MetricsCollector.record({
              endpoint: url,
              method: (prop as string).toUpperCase(),
              status: 0,
              durationMs: Math.round(performance.now() - start),
              timestamp: new Date().toISOString(),
              success: false,
            });
            throw err;
          }
        };
      }
      return Reflect.get(target, prop, receiver);
    },
  });
}
