export type StatusTone = "ok" | "bad" | "busy" | "muted";

const TONES: Record<string, StatusTone> = {
  succeeded: "ok",
  failed: "bad",
  denied: "bad",
  running: "busy",
  queued: "busy",
  cancelled: "muted",
};

export function colorForStatus(status: string | undefined): StatusTone {
  if (typeof status !== "string") return "muted";
  return Object.hasOwn(TONES, status) ? TONES[status] : "muted";
}
