# jarvisv2.0webapp

Web app for Jarvis 2.0: React 19 + TypeScript + Vite PWA for phone, tablet and desktop. Workspace rules, agent team and the v1 reuse map are in `../CLAUDE.md` (the `jarvisv2.0` folder); read that first. Product docs (plan, status, contracts, approved packages) live in `../jarvis2.0webapi/docs/`.

## Planned layout

- `src/app/`: shell, routing, providers. `src/features/`: voice, agent timeline, confirm cards, terminal, diff, preview, ask (RAG), settings. `src/lib/`: API and SignalR clients, helpers.
- `src/design/`: tokens and base components (ui-ux-designer). `DESIGN.md`: design system, based on Linear from getdesign.md.
- `e2e/`: Playwright device matrix with mocked data (qa-engineer).
- Owners: `../jarvis2.0webapi/docs/contracts/ownership.md`.

## Commands (filled in as the app is created)

- `npm run dev`, `npm run build`, `npm test`, `npx tsc -b --noEmit`.

## UI rules

- Phone first (320–440 px), safe areas, 44 px touch targets; desktop adds panels.
- Colors, spacing and type only from design tokens. No `!important`. No file over 400 lines.
- Dark (default) and light themes; text contrast 4.5:1 in both.
- Microphone starts only on a tap (push-to-talk); speaking interrupts spoken replies.
- Every agent step shows its tier; T2 shows a confirm card; "Stop" is always visible during a run.
- Every UI change ships with a screenshot gallery for the owner before deploy.
