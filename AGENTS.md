# jarvisv2.0webapp: rules for coding agents (OpenCode and others)

Read `../jarvis2.0webapi/docs/OPENCODE-GUIDELINES.md` first; it has the full flow, report template and review checklist. The root `C:\Users\ADMIN\Codebase\AGENTS.md` security boundary applies on top of these rules.

- Work on one ticket at a time from `../jarvis2.0webapi/docs/tickets/`, on your own branch `feature/jv-<wave>-oc-<id>`, in your own worktree.
- Touch only the folders the ticket names. Colors, spacing and type only from design tokens.
- No file over 300 lines. No `!important`. One CSS Module per component; global CSS is tokens and reset only.
- No new packages (only `../jarvis2.0webapi/docs/approved-deps.md`, from the lockfile).
- Microphone starts only on a tap. Every agent step shows its tier; T2 shows a confirm card; Stop is always visible.
- Tests use mocked data, never a live model. Never read, print or commit secrets.
- Never touch `main` or `devlop01`, force-push, merge, or approve a PR. Only the owner merges.
- Jarvis v1 (`C:\Users\ADMIN\Codebase\jarvis`) is a separate project: read-only, and only to learn when stuck.
- If the ticket is unclear, stop and write the question in the ticket report.
