# Cedar Sentinel — UI Specification (Pi-inspired)

Status: Proposed visual direction. This file documents the target look for the
governance console (Dashboard / Command Center / Audit Log), derived from the
pi.security reference site. It supersedes the Vercel/Geist direction in
`Brain/DESIGN.md` for the frontend. Backend scope is unchanged and remains
owned by the backend team; the frontend must connect only to the real deployed
backend (no mock backend in the final build).

---

## 1. Design DNA (extracted from pi.security)

- Deep navy ink base (`#001d3f` family) with a single electric-blue accent
  (`#4d65ff` — the reference site's documented focus color) for CTAs, links,
  and focus rings.
- Editorial display headlines with one italic serif accent word
  ("Secure as *fast* as you build." → "Every action *accounted* for.").
- Frosted-glass cards: `rgba(255,255,255,.92)` + `backdrop-filter: blur(12px)`,
  1px hairline `rgba(0,29,63,.1)`, soft navy shadow plus a faint accent glow:
  `0 6px 24px rgba(0,29,63,.08), 0 0 28px rgba(77,101,255,.18)`.
- Pill-shaped primary buttons with a trailing chevron; uppercase letterspaced
  kicker eyebrows; small mono micro-labels for metadata.
- Restrained motion: soft entrance animations only, with
  `prefers-reduced-motion` support.

## 2. Color tokens

| Token | Value | Use |
|---|---|---|
| `--navy` | `#001d3f` | Sidebar, footer, dark surfaces |
| `--ink` | `#0b1f3a` | Headings, primary text |
| `--canvas` | `#eef3fb` | Page background (icy blue-white) |
| `--surface` | `#ffffff` | Cards, panels |
| `--surface-glass` | `rgba(255,255,255,.92)` | Glass panels over gradients |
| `--accent` | `#4d65ff` | Primary buttons, links, focus rings |
| `--accent-deep` | `#2f47e6` | Accent hover/press |
| `--accent-soft` | `#e6eaff` | Selected nav, active states |
| `--muted` | `#5a6b85` | Secondary text |
| `--border` | `rgba(0,29,63,.12)` | Hairlines |
| Allow (semantic) | `#188968` family | ALLOW badges, success states |
| Deny (semantic) | `#b64762` family | DENY badges, blocked states |

Semantic Allow/Deny colors stay emerald/rose from `Brain/frontend.md:28`;
the electric blue is chrome, not a status color.

## 3. Typography

- Display / headings: serif (Pi uses YTF Giong; fallback Georgia, 'Times New
  Roman', serif), weight 600–700, large sizes, with the italic accent-word
  pattern in `--accent`.
- Body / UI: system sans (Inter first), 14px base, 1.5–1.8 line height.
- Eyebrows / labels / data: monospace (Consolas, ui-monospace), uppercase,
  letter-spacing 0.06–0.07em, used for kickers, badges, log IDs, timestamps.

## 4. Layout & components

- Shell: fixed navy sidebar (brand, nav, boundary card), light workspace with
  topbar breadcrumb, per-view page heading with kicker eyebrow + serif title.
- Dashboard: three glass metric cards (Total Actions, Denial Rate, Last Audit),
  bar chart of decisions over time, donut of Allow/Deny split.
- Command Center: chat stream with distinct blocks — agent reasoning (plain),
  Cedar decision (Allow/Deny badge + reason, "bouncer"), execution result
  (mono, "camera"). Composer textarea + primary pill button. Pending, error,
  and denied-not-executed states are mandatory.
- Audit Log: read-only hairline table (timestamp, agent, action, decision
  badge, reason, resource), text search, decision filter, pagination.
- Empty/error/loading states for every async surface; no fabricated data.

## 5. Interaction & states

- Focus: 2px `--accent` outline, offset 4px (matches Pi's documented focus
  color `#4d65ff`).
- Disabled controls at reduced opacity; buttons keep `cursor: not-allowed`.
- Hover: subtle background shifts, no heavy elevation changes.
- Motion: 0.15s background/color transitions; entrance fades only;
  disable under `prefers-reduced-motion`.

## 6. Responsive behavior

- ≥1600px: wider paddings, larger metric cards.
- ≤1200px: narrower sidebar, condensed grids.
- ≤960px: single-column analytics, condensed help panel.
- ≤680px: sidebar becomes top bar with horizontal nav; metrics stack;
  tables scroll horizontally.

## 7. Backend integration (unchanged)

- No local/mock backend in the final implementation; connect to the real
  deployed backend once access is provided (see `docs/interfaces.md`).
- Until then the current interactive sandbox remains clearly labeled as
  simulation-only; its data is ephemeral and reset on reload.
- Distinguish Denied vs Execution failed vs Request failed in all surfaces.

## 8. Verification

- `npm run build`, `npm test`, `npm run lint`, `npm run typecheck`
  (see `frontend/package.json`).
