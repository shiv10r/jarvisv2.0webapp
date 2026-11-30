export function ellipsizePath(path: string, max: number): string {
  if (path.length <= max) return path;
  const limit = Math.floor(max);
  if (limit <= 0) return "";
  if (limit < 3) return path.slice(0, limit);
  const slash = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  const base = slash >= 0 ? path.slice(slash + 1) : path;
  if (base.length >= limit) return "…" + base.slice(-(limit - 1));
  const startLength = limit - base.length - 1;
  return path.slice(0, startLength) + "…" + base;
}
