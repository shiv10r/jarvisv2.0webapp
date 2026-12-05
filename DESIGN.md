# Jarvis 2.0 Design System

Base: Linear's quiet, dense, dark-first style, adapted for a voice-first agent. Tokens live in `src/design/tokens.css`. Components use tokens only: no raw hex, no `!important`, one CSS Module per component. Live reference: `docs/screens/preview.html`.

## Principles

1. **One signature element: the voice orb.** Everything else stays quiet: flat surfaces, 1 px lines, no gradients except the orb.
2. **Warm, not robotic.** Plain first-person copy ("I would like to change one line"), short sentences, no jargon, no exclamation marks.
3. **Show the state, always.** Mode, tier and what Jarvis is doing are visible at all times.
4. **One accent for actions.** Colour carries meaning, never decoration.

## Colour

| Role | Token | Dark | Light | Use |
|---|---|---|---|---|
| Canvas | `--bg` | #0a0c13 | #f6f6fa | page |
| Surface | `--surface`, `--bg-raised` | #151926, #10131d | #ffffff, #eeeef5 | cards, orb body |
| Line | `--line`, `--line-strong` | #262c3f, #3a4260 | #dcdde8, #bfc1d3 | borders |
| Text | `--fg`, `--fg-muted` | #eceef5, #9aa1b8 | #141625, #565c74 | body, secondary |
| Accent | `--accent` | #8088f8 | #4e57d6 | primary action, selected mode, focus |
| Listening | `--listening` | #f472b6 | #be185d | **only** listening or recording |
| Success | `--ok` | #4cc38a | #1b7a4e | done steps |
| Confirm | `--confirm` | #f2b34c | #8f5700 | needs confirmation (T2 and above) |
| Blocked | `--blocked` | #f0656b | #c0353d | blocked, failed |

Modes (Ask, Code, Build, Owner, Demo) are not colour-coded; the selected pill uses `--accent-soft`. `--fg-faint` is for decoration or large text only.

Contrast (checked): body and muted text 4.5:1 or better on `--bg` and `--surface` in both themes; accent, ok, confirm, blocked and listening colours 4.5:1 or better as text on `--surface`; `--accent-ink` on `--accent` 4.5:1 or better. Never rely on colour alone: every state also has a label or icon.

## Type

Inter for UI, JetBrains Mono (fallback system mono) for code, paths, terminal and diffs.

| Token | Size / line | Use |
|---|---|---|
| `--text-xs` | 12 / 16 | labels, tier chips (uppercase, +0.06em) |
| `--text-sm` | 14 / 20 | controls, secondary |
| `--text-md` | 16 / 24 | body |
| `--text-lg` | 20 / 28 | section titles |
| `--text-caption` | 22 / 30 | live voice captions |
| `--text-xl` | 28 / 34 | empty-state headline |

Weights 400, 500, 600. Tight tracking (-0.01em) on 20 px and up.

## Spacing, radius, size

8 px grid: `--space-1` 4, 2 = 8, 3 = 12, 4 = 16, 5 = 24, 6 = 32, 7 = 48, 8 = 64. Radius: 6 (chips in code), 10 (buttons, inputs), 16 (cards), pill (talk button, chips). Minimum touch target `--touch-min` 44 px; Hold-to-talk is 56 px.

## Motion

120 / 200 / 400 ms with `--ease-out`. State changes fade or slide 8 px at most. Reduced motion: all durations become 0; the orb shows a static ring (listening: pink ring, thinking: accent ring, speaking: accent ring) and a static bar shape instead of a live waveform; spinners become a filled dot.

## Signature: the voice orb

176 px circle (96 px on small landscape, full-screen in hands-free). Seven bars driven by mic level (listening) or output level (speaking).

| State | Look | Label |
|---|---|---|
| Idle | slow dim pulse, accent glow | "Tap to talk" |
| Listening | pink ring and pink waveform from the mic | "Listening" |
| Thinking | rotating accent ring, flat dim bars | "Thinking" |
| Speaking | accent waveform from Jarvis's voice | "Speaking" |
| Needs confirm | amber ring, no waveform | "Waiting for your OK" |
| Blocked | red ring, brief | "I cannot do that" |

State label sits under the orb in a `role="status"` live region. Captions under it are 22 px, max 2 lines, 22 ch wide.

## Components (`src/design/`)

- **Button:** primary (accent fill), secondary (line border), ghost, danger (blocked outline). 44 px minimum height. Focus ring `--focus-ring`, 2 px, 2 px offset, always visible with keyboard.
- **Card:** surface, 1 px line, radius 16, padding 16. Approval variant: confirm border and `--confirm-soft` fill.
- **Pill:** mode pill (selectable, `aria-pressed`), tier chip (T0 to T3), status pill (ok, confirm, blocked).
- **Sheet:** bottom sheet on phone for the work drawer; side panel on desktop. Drag handle 44 px tall, closes on Escape, traps focus.
- **Segmented control** (Ask/Build, history tabs, project panes): pill track; the selected item has `--accent-soft` fill, accent border and `--fg` text. Solid accent is kept for actions.
- **Page card** (`src/design/Card.module.css`): sections compose `card` from it, so Settings panels share one shape and one secondary button.
- **Wide data on phones:** a table that cannot fit turns each row into a labelled block (container query); code and tables inside an answer scroll inside their box. The page never scrolls sideways.
- **Status colour:** running and queued are accent; amber is only for "needs your OK".
- **VoiceOrb:** props `state`, `level` (0 to 1), `size`. Owns the canvas or bars; respects reduced motion.
- **Timeline step:** status mark (done, running, waiting, failed), title, mono detail, tier chip.
- **Approval card:** plain-language summary, exact diff or command in mono, Approve (primary), Edit, Deny; voice hint "or say confirm".

## Accessibility

- 4.5:1 text contrast in both themes (see Colour); 3:1 for borders of interactive controls.
- Visible focus on every interactive element; no focus removal.
- Targets at least 44 px; 8 px gap between adjacent targets.
- Reduced motion honoured via `prefers-reduced-motion` and tokens.
- Orb has a text label and live region; timeline is an ordered list; approval card is a labelled group; Hold-to-talk also works with Space and a tap-to-toggle setting.
- Theme: dark default, light via toggle, stored choice sets `data-theme` on `<html>`; with no choice the system preference applies.

## Layouts

**Phone (320 to 440 px):** sticky top bar (brand, scrollable mode pills, theme), orb and captions centred, timeline below, approval card inline in the timeline, sticky bottom bar with the 56 px Hold-to-talk button, work drawer as a bottom sheet. Landscape: orb left, drawer right.

**Desktop (768 px and up):** left sidebar (projects, history, runs), centre orb and timeline, right work panels in tabs (terminal in mono, diff, live preview, files). Orb sticks while the timeline scrolls. Owner mode adds a PIN pad and multi-run view.

Detailed screen specs and states are in `docs/screens/README.md`.
