export function truncateMiddle(text: string, max: number): string {
  if (text.length <= max) return text;
  if (max < 3) return text.slice(0, Math.max(0, max));
  const startLength = Math.ceil((max - 1) / 2);
  const endLength = max - 1 - startLength;
  return `${text.slice(0, startLength)}…${text.slice(text.length - endLength)}`;
}
