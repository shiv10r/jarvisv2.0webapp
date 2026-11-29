export function percentile(values: number[], p: number): number {
  if (values.length === 0 || !(p >= 0 && p <= 100)) {
    throw new RangeError('Invalid percentile value');
  }

  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil(p / 100 * sorted.length);
  return sorted[Math.max(0, Math.min(rank - 1, sorted.length - 1))];
}

export function summarize(values: number[]): { count: number; mean: number; p50: number; p95: number; max: number } {
  if (values.length === 0) {
    return { count: 0, mean: 0, p50: 0, p95: 0, max: 0 };
  }

  const sum = values.reduce((a, b) => a + b, 0);
  const mean = sum / values.length;
  const sorted = [...values].sort((a, b) => a - b);
  const p50 = percentile(sorted, 50);
  const p95 = percentile(sorted, 95);
  const max = sorted[sorted.length - 1];

  return { count: values.length, mean, p50, p95, max };
}
