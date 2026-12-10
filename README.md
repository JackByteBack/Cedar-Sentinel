# Cedar Sentinel

**An AI agent permission and audit layer — a bouncer and a camera for autonomous agents.**

Every agent action passes a Cedar policy decision *before* it runs, and every attempt — allowed or denied — is written to an audit log. Agents get autonomy; you keep the boundary and the receipt.

![Cedar Sentinel overview](docs/screenshot-overview.png)

## What it does

```
Agent → Policy (authorize) → Executor (only if Allow) → Audit log
```

- **Policy engine** — evaluates an agent request against policies in `policy/policies/base.cedar` and returns `Allow` / `Deny` with a human-readable reason. Default-deny: an unmatched action never runs.
- **Executor** — runs allowed actions against a sandbox with simulated resources. Destructive requests are never executed.
- **Audit log** — thread-safe, in-memory store of every decision plus execution result, queryable by agent, decision, free text, with aggregate metrics.
- **Dashboard** — React UI with an overview (totals, denial rate, activity, recent decisions), a command center that walks a request through explanation → policy decision → result, and a searchable audit log.

![Command Center](docs/screenshot-command-center.png)

## Quick start

Two processes, both from the repository root.

**Backend** (FastAPI, port 8000):

```sh
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python3 -m uvicorn app:app --reload --port 8000
```

Interactive API docs: <http://localhost:8000/docs>

**Frontend** (Vite, port 5173):

```sh
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

## API

| Method | Path                | Description                                      |
| ------ | ------------------- | ------------------------------------------------ |
| `POST` | `/api/authorize`    | Evaluate a task, execute if allowed, audit it    |
| `GET`  | `/api/logs`         | Audit entries, filtered by `agent` / `decision`  |
| `GET`  | `/api/logs/{id}`    | Single audit entry                               |
| `GET`  | `/api/search?q=`    | Free-text search over the audit log              |
| `GET`  | `/api/metrics`      | Totals, denial rate, per-agent breakdown         |
| `GET`  | `/api/agents`       | Known agents                                     |
| `GET`  | `/api/policies`     | Loaded policies                                  |

Example:

```sh
curl -s localhost:8000/api/authorize \
  -H 'content-type: application/json' \
  -d '{"agent_id":"agent-alpha","task":"Delete production database"}'
```

On startup the server seeds a small demo dataset so the dashboard is not empty.

## Layout

```
app.py              FastAPI app: routes + demo seeding
policy/             Cedar policy files, schema, authorization engine
executor/           Simulated sandbox actions
audit/              In-memory audit log + query/metrics helpers
frontend/           React + Vite dashboard
docs/interfaces.md  JSON contracts between the layers
infra/              CloudFormation template
Brain/              Design notes and requirements
```

## Status

This is a demo/hackathon-stage build, not production infrastructure:

- The policy parser handles the permit subset used in `base.cedar`, not full Cedar (`cedar-python` is listed but not yet wired in).
- The audit log lives in memory and resets on restart; production would back it with OpenSearch.
- Executor actions are simulated — nothing in AWS is read or modified.
- The frontend ships with a mock API (`frontend/src/mock-api.js`) and does not call the backend yet.

## Frontend scripts

| Command             | Action                               |
| :------------------ | :----------------------------------- |
| `npm run dev`       | Vite dev server                      |
| `npm run build`     | Production build to `dist/`          |
| `npm test`          | Node test runner (mock API + facade) |
| `npm run lint`      | ESLint                               |
| `npm run typecheck` | TypeScript project check             |

See `frontend/README.md` for details on the views and mock data.

## Team

Built by Jack and the Cedar Sentinel team. Upstream collaboration repo:
<https://github.com/AadityaMambulli/Cedar-Sentinel>.
