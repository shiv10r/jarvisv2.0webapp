export type RunSummary = { id: string; startedAt: string; title: string };

export function sortRuns(runs: readonly RunSummary[]): RunSummary[] {
  return runs
    .map((run, index) => ({ run, index, time: Date.parse(run.startedAt) }))
    .sort((a, b) => {
      const aValid = Number.isFinite(a.time);
      const bValid = Number.isFinite(b.time);
      if (aValid && bValid) {
        if (b.time !== a.time) return b.time - a.time;
        return a.index - b.index;
      }
      if (aValid) return -1;
      if (bValid) return 1;
      return a.index - b.index;
    })
    .map((entry) => entry.run);
}
