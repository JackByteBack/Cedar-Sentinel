"""
Cedar Sentinel — Main Application

FastAPI server that connects the policy engine, executor, and audit log.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import uvicorn

from policy.authorize import authorize, list_agents, list_policies
from executor.actions import run_action
from audit.logger import audit_log
from audit.query_helpers import get_metrics, get_recent, search_logs


def seed_demo_data():
    from datetime import datetime, timezone, timedelta

    demo_tasks = [
        ("agent-alpha", "List storage buckets"),
        ("agent-beta", "Read deployment logs"),
        ("agent-alpha", "Read customer records"),
        ("agent-beta", "List storage buckets"),
        ("agent-alpha", "Read deployment logs"),
        ("agent-beta", "Read customer records"),
        ("agent-alpha", "List storage buckets"),
        ("agent-beta", "Read deployment logs"),
        ("agent-alpha", "Delete production database"),
        ("agent-beta", "Delete production database"),
        ("agent-alpha", "Issue refund"),
        ("agent-beta", "Issue refund"),
        ("agent-alpha", "List storage buckets"),
        ("agent-beta", "Read deployment logs"),
        ("agent-alpha", "Read customer records"),
        ("agent-beta", "List storage buckets"),
        ("agent-alpha", "Delete production database"),
        ("agent-beta", "Modify production"),
    ]

    for i, (agent, task) in enumerate(demo_tasks):
        decision = authorize(principal=agent, task=task)
        decision["agent_id"] = agent

        action_result = None
        if decision["decision"] == "Allow":
            action_result = run_action(task)

        entry = audit_log.log(decision, action_result)
        entry["timestamp"] = (
            datetime.now(timezone.utc) - timedelta(minutes=18 - i)
        ).isoformat()


@asynccontextmanager
async def lifespan(app):
    seed_demo_data()
    yield


app = FastAPI(title="Cedar Sentinel", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AuthorizeRequest(BaseModel):
    task: str
    agent_id: str = "agent-alpha"
    context: Optional[dict] = None


@app.get("/api/logs")
def get_logs(agent: str = None, decision: str = None, limit: int = 50):
    return audit_log.query(agent_id=agent, decision=decision, limit=limit)


@app.get("/api/logs/{entry_id}")
def get_log_entry(entry_id: str):
    entry = audit_log.get(entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    return entry


@app.post("/api/authorize")
def run_authorization(req: AuthorizeRequest):
    # Step 1: Policy evaluation
    decision = authorize(
        principal=req.agent_id,
        task=req.task,
        context=req.context,
    )
    decision["agent_id"] = req.agent_id

    # Step 2: Execute if allowed
    action_result = None
    if decision["decision"] == "Allow":
        action_result = run_action(req.task, req.context)

    # Step 3: Audit log
    entry = audit_log.log(decision, action_result)

    return {
        "status": "ALLOWED" if decision["decision"] == "Allow" else "DENIED",
        "agent_reason": decision["reason"],
        "policy_decision": {
            "decision": decision["decision"],
            "reason": decision["reason"],
        },
        "execution_result": {
            "executed": decision["decision"] == "Allow",
            "simulated": True,
            "message": "Simulated output — no real action was executed"
            if decision["decision"] == "Deny"
            else "Action executed in sandbox",
            "output": action_result,
        },
        "audit": entry,
    }


@app.get("/api/agents")
def get_agents():
    return list_agents()


@app.get("/api/policies")
def get_policies():
    return list_policies()


@app.get("/api/metrics")
def get_audit_metrics():
    return get_metrics()


@app.get("/api/search")
def search_audit(q: str, limit: int = 50):
    return search_logs(q, limit)


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
