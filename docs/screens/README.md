# Screen specs (W0)

Visual reference: `preview.html` (open in a browser; dark default, theme toggle top right). Tokens: `src/design/tokens.css`. Rules: see `DESIGN.md`.

## Phone shell

1. Top bar (56 px): brand, mode pills Ask / Code / Build / Owner / Demo (scrolls sideways), theme toggle. The mode is always shown; a higher mode needs a tap.
2. Stage: orb, state label, live caption.
3. Timeline: ordered steps with status mark and tier chip (T0 to T3). Newest at the bottom, auto-scrolls unless the user scrolled up.
4. Bottom bar: Hold-to-talk (56 px, pill). Safe-area padding on iOS.
5. Work drawer: bottom sheet with Terminal, Diff, Preview tabs; drag handle 44 px.

## Desktop shell

Sidebar 240 px (projects, history), centre column (orb, timeline), right panels 40 percent (Terminal, Diff, Preview, Files tabs). Space holds to talk. Panels use mono text at 13 px / 20 px.

## States (every screen)

| State | What the user sees | Copy example |
|---|---|---|
| Empty | Idle orb, three tappable suggestion chips, no timeline | "What shall we work on?" |
| Loading | Thinking orb, skeleton timeline rows (no spinner walls), cold-start notice after 3 s | "Waking the server, about 20 seconds." |
| Error | Red status pill, one-sentence cause, Retry button, details collapsed in mono | "I lost the connection. Retry?" |
| Confirmation | Amber approval card, orb in confirm state, Approve / Edit / Deny, voice "confirm" works for T2 only; deletes always need a tap or PIN | "I would like to install two packages in the sandbox." |
| Blocked | Red card, reason, no Approve button | "That is blocked in every mode." |
| Offline | Banner at top, talk button disabled with reason | "You are offline. I will pick up when you are back." |

## Accessibility checks for QA

Contrast 4.5:1 text in both themes; focus ring visible on every control; targets at least 44 px; reduced motion shows a static orb; screen reader reads the orb state change and each new timeline step.
