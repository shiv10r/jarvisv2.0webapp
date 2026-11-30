export function groupBy<T, K>(items: readonly T[], keyFn: (item: T, index: number) => K): Map<K, T[]> {
  const result = new Map<K, T[]>();
  items.forEach((item, index) => {
    const key = keyFn(item, index);
    const group = result.get(key);
    if (group) group.push(item);
    else result.set(key, [item]);
  });
  return result;
}
