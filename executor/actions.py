"""
Cedar Sentinel — Action Executor

Executes allowed actions against sandbox resources.
"""

from .sandbox_resources import execute as sandbox_execute


def run_action(action: str, context: dict = None) -> dict:
    """
    Execute an allowed action.

    Returns:
        {
            "status": "success" | "error",
            "action": str,
            ...action-specific fields
        }
    """
    try:
        return sandbox_execute(action, context)
    except Exception as e:
        return {
            "status": "error",
            "action": action,
            "message": str(e),
        }
