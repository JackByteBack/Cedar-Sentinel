"""
Cedar Sentinel — Audit Logger

Records every authorization decision to an in-memory log.
In production, this would write to OpenSearch.
"""

import uuid
from datetime import datetime, timezone
from threading import Lock


class AuditLogger:
    """Thread-safe in-memory audit log store."""

    def __init__(self):
        self._entries = []
        self._lock = Lock()

    def log(self, decision: dict, action_result: dict = None) -> dict:
        """
        Record an audit entry.

        Args:
            decision: Output from policy/authorize.py
            action_result: Output from executor/actions.py (None if denied)

        Returns:
            The created audit entry
        """
        entry = {
            "id": str(uuid.uuid4()),
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "agent_id": decision.get("agent_id", "unknown"),
            "action": decision.get("action", "Unknown"),
            "decision": decision["decision"],
            "reason": decision["reason"],
            "policy_id": decision.get("policy_id"),
            "resource": decision.get("resource_type", "Resource"),
            "action_result": action_result,
        }

        with self._lock:
            self._entries.insert(0, entry)

        return entry

    def query(self, agent_id: str = None, decision: str = None, limit: int = 50) -> list:
        """
        Query audit entries.

        Args:
            agent_id: Filter by agent
            decision: Filter by ALLOW/DENY
            limit: Max entries to return

        Returns:
            List of audit entries
        """
        results = self._entries

        if agent_id:
            results = [e for e in results if e["agent_id"] == agent_id]

        if decision:
            wanted = decision.upper()
            results = [e for e in results if e["decision"].upper() == wanted]

        return results[:limit]

    def get(self, entry_id: str) -> dict:
        """Get a single audit entry by ID."""
        for entry in self._entries:
            if entry["id"] == entry_id:
                return entry
        return None

    def count(self) -> int:
        """Return total number of entries."""
        return len(self._entries)


# Global singleton
audit_log = AuditLogger()
