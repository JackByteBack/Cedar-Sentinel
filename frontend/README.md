# Cedar Sentinel — Frontend

The user interface for the **AI Agent Permission & Audit Layer** ("Bouncer + Camera" system for AI agents): every agent action passes a Cedar policy decision before execution, and every attempt is audited.

This is the frontend-only milestone described in `../Brain/frontend.md`. The Strands agent, Cedar policy engine, and OpenSearch are owned by teammates; until those APIs exist, all decisions and records are **clearly-labeled mocks** — no real infrastructure is connected or modified.

## Quick start

```sh
npm install
npm run dev
```

## Scripts

| Command             | Action                               |
| :------------------ | :----------------------------------- |
| `npm run dev`       | Vite dev server                      |
| `npm run build`     | Production build to `dist/`          |
| `npm run preview`   | Preview the production build         |
| `npm run lint`      | ESLint                               |
| `npm run typecheck` | TypeScript project check             |
| `npm test`          | Node test runner (mock API + facade) |
| `npm run format`    | Prettier                             |

## Views

1. **Overview (Dashboard)** — Total actions, denial rate, last audit, activity chart, decision breakdown, recent activity.
2. **Command Center** — Chat-like simulation: agent explanation (mocked), Cedar decision badge (emerald ALLOW / rose DENY), execution result. Denied actions are never executed.
3. **Audit Log** — Search, decision filter, and pagination over the session's records.

## Data

All data comes from `src/mock-api.js` (18 seeded records, fixed date) behind the
`src/services/governance.js` facade. Records and command responses carry an
explicit `SIMULATED` marking. Data resets on reload.

## Stack

React 19 (hooks + `useState` only) · Vite · Lucide React · plain CSS.

## Docs precedence

- `../Brain/frontend.md` — frontend deliverable + stack (primary)
- `../docs/interfaces.md` — backend contract (provisional)
- `../Brain/DESIGN.md` — visual reference; emerald/rose semantics override its blue "success" token
- Other `../Brain/` files — context and proposals, not literal specs
