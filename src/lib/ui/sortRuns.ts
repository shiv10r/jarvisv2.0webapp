export function sortRuns(
  runs: { id: string; startedAt: string; title: string }[],
): { id: string; startedAt: string; title: string }[] {
  return runs
    .map((run, index) => ({ run, index, time: Date.parse(run.startedAt) }))
    .sort((a, b) => {
      const aInvalid = Number.isNaN(a.time);
      const bInvalid = Number.isNaN(b.time);
      if (aInvalid && bInvalid) return a.index - b.index;
      if (aInvalid) return 1;
      if (bInvalid) return -1;
      if (a.time !== b.time) return b.time - a.time;
      return a.index - b.index;
    })
    .map((entry) => entry.run);
}
