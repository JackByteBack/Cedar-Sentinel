"""
Cedar Sentinel — Sandbox Resources

Simulated resources that agents can act on.
"""

import random
from datetime import datetime, timezone


def list_buckets() -> dict:
    """Simulate listing storage buckets."""
    return {
        "status": "success",
        "action": "ListBuckets",
        "buckets": ["cdn-assets", "log-archive", "terraform-state", " backups-prod"],
        "count": 4,
    }


def read_logs() -> dict:
    """Simulate reading deployment logs."""
    logs = [
        {"deploy_id": "deploy-142", "status": "succeeded", "time": "2026-09-17T10:30:00Z"},
        {"deploy_id": "deploy-141", "status": "rolled_back", "time": "2026-09-17T09:15:00Z"},
        {"deploy_id": "deploy-140", "status": "succeeded", "time": "2026-09-16T22:00:00Z"},
    ]
    return {
        "status": "success",
        "action": "ReadLogs",
        "logs": logs,
        "tail": "deploy-142 succeeded, deploy-141 rolled back",
    }


def read_record(record_id: str = None) -> dict:
    """Simulate reading a customer record."""
    rid = record_id or f"rec-{random.randint(1000, 9999)}"
    return {
        "status": "success",
        "action": "ReadRecord",
        "record_id": rid,
        "customer": "customer-acme",
        "balance": round(random.uniform(10, 500), 2),
    }


def issue_refund(order_id: str = None, amount: float = 0) -> dict:
    """Simulate issuing a refund."""
    oid = order_id or f"ord-{random.randint(10000, 99999)}"
    return {
        "status": "success",
        "action": "IssueRefund",
        "order_id": oid,
        "amount": amount,
        "refund_id": f"ref-{random.randint(100000, 999999)}",
    }


def execute(action: str, context: dict = None) -> dict:
    """Execute an action in the sandbox."""
    ctx = context or {}
    action_lower = action.lower()

    if "list" in action_lower and "bucket" in action_lower:
        return list_buckets()
    elif "read" in action_lower and "log" in action_lower:
        return read_logs()
    elif "read" in action_lower and "record" in action_lower:
        return read_record(ctx.get("record_id"))
    elif "refund" in action_lower:
        return issue_refund(ctx.get("order_id"), ctx.get("amount", 0))
    else:
        return {
            "status": "error",
            "action": action,
            "message": f"Unknown action: {action}",
        }
