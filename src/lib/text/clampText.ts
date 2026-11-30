export function clampText(text: string, min: number, max: number): string {
  const lower = Math.max(0, Math.floor(min));
  const upper = Math.max(lower, Math.floor(max));
  if (text.length < lower) return text.padEnd(lower, " ");
  if (text.length > upper) return text.slice(0, upper);
  return text;
}
