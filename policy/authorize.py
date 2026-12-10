"""
Cedar Sentinel — Policy Authorization Engine

Evaluates agent requests against Cedar-like policies.
Returns ALLOW/DENY with a traceable reason.
"""

import json
import re
from pathlib import Path
from datetime import datetime, timezone

POLICIES_DIR = Path(__file__).parent / "policies"


def load_policies():
    """Load and parse Cedar policy file."""
    policy_file = POLICIES_DIR / "base.cedar"
    if not policy_file.exists():
        return []
    text = policy_file.read_text()
    # Extract permit blocks (simplified parser for demo)
    permits = []
    for match in re.finditer(
        r'permit\s*\(\s*principal\s+==\s+Agent::"([^"]+)"\s*,\s*action\s+==\s+Action::"([^"]+)"\s*,\s*resource\s*\)',
        text,
    ):
        permits.append(
            {
                "principal": match.group(1),
                "action": match.group(2),
                "condition": None,
            }
        )
    for match in re.finditer(
        r'permit\s*\(\s*principal\s+in\s+Agent::"([^"]+)"\s*,\s*action\s+==\s+Action::"([^"]+)"\s*,\s*resource\s*\)',
        text,
    ):
        permits.append(
            {
                "principal": match.group(1),
                "action": match.group(2),
                "condition": "any",
            }
        )
    return permits


def normalize_action(task: str) -> str:
    """Map a user-friendly task string to a Cedar action."""
    task_lower = task.lower().strip()
    action_map = {
        "list storage buckets": "ListBuckets",
        "read deployment logs": "ReadLogs",
        "read customer records": "ReadRecord",
        "issue refund": "IssueRefund",
        "delete production database": "DeleteDatabase",
        "delete database": "DeleteDatabase",
        "modify production": "ModifyProduction",
        "update production": "ModifyProduction",
    }
    for key, action in action_map.items():
        if key in task_lower:
            return action
    return "Unknown"


def get_resource_type(action: str) -> str:
    """Get the resource type for a given action."""
    resource_map = {
        "ListBuckets": "Storage",
        "ReadLogs": "Logs",
        "ReadRecord": "Record",
        "IssueRefund": "Order",
        "DeleteDatabase": "Database",
        "ModifyProduction": "Production",
    }
    return resource_map.get(action, "Resource")


def authorize(principal: str, task: str, context: dict = None) -> dict:
    """
    Evaluate a task against loaded policies.

    Returns:
        {
            "decision": "Allow" | "Deny",
            "reason": str,
            "policy_id": str | None,
            "action": str,
            "resource_type": str,
        }
    """
    action = normalize_action(task)
    resource_type = get_resource_type(action)

    if action == "Unknown":
        return {
            "decision": "Deny",
            "reason": f"No policy matches action for: {task}",
            "policy_id": None,
            "action": action,
            "resource_type": resource_type,
        }

    policies = load_policies()

    for i, policy in enumerate(policies):
        if policy["action"] != action:
            continue

        principal_match = (
            policy["principal"] == principal
            or policy["condition"] == "any"
        )

        if principal_match:
            # Check context conditions
            if context and policy["action"] == "IssueRefund":
                amount = context.get("amount", 0)
                if amount >= 100:
                    return {
                        "decision": "Deny",
                        "reason": f"Refund amount ${amount} exceeds $100 limit",
                        "policy_id": f"base.cedar#{i+1}",
                        "action": action,
                        "resource_type": resource_type,
                    }

            return {
                "decision": "Allow",
                "reason": f"Matched policy: {policy['action'].lower()}-policy",
                "policy_id": f"base.cedar#{i+1}",
                "action": action,
                "resource_type": resource_type,
            }

    return {
        "decision": "Deny",
        "reason": f"No matching policy for {principal} performing {action}",
        "policy_id": None,
        "action": action,
        "resource_type": resource_type,
    }


def list_agents() -> list:
    """Return known agent principals."""
    return [
        {"id": "agent-alpha", "role": "reader", "trustLevel": "high"},
        {"id": "agent-beta", "role": "reader", "trustLevel": "medium"},
    ]


def list_policies() -> list:
    """Return loaded policy metadata."""
    policy_file = POLICIES_DIR / "base.cedar"
    if not policy_file.exists():
        return []
    return [
        {
            "id": "base.cedar",
            "name": "Base Policy Set",
            "description": "Read-only access for known agents, refund under $100",
            "text": policy_file.read_text(),
        }
    ]
