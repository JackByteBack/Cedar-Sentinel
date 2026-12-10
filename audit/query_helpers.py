"""
Cedar Sentinel — Audit Query Helpers

Utility functions for querying and formatting audit data.
"""

from .logger import audit_log


def get_metrics() -> dict:
    """Get aggregate metrics from the audit log."""
    entries = audit_log.query(limit=10000)
    total = len(entries)
    denied = sum(1 for e in entries if e["decision"].upper() == "DENY")

    last_audit = None
    if entries:
        last_audit = entries[0]["timestamp"]

    return {
        "total": total,
        "denied": denied,
        "denialRate": denied / total if total > 0 else 0,
        "lastAudit": last_audit,
    }


def get_recent(limit: int = 10) -> list:
    """Get recent audit entries."""
    return audit_log.query(limit=limit)


def search_logs(query: str, limit: int = 50) -> list:
    """Search audit logs by text query."""
    entries = audit_log.query(limit=10000)
    query_lower = query.lower()

    results = []
    for entry in entries:
        searchable = " ".join(
            [
                entry.get("action", ""),
                entry.get("reason", ""),
                entry.get("agent_id", ""),
                entry.get("resource", ""),
            ]
        ).lower()

        if query_lower in searchable:
            results.append(entry)

    return results[:limit]
