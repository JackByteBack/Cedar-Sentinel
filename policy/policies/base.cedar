/**
 * Cedar Sentinel — Base Policy Set
 *
 * Allows read-only actions by known agents.
 * Denies destructive actions by default.
 */

// Allow agents to list storage buckets (read-only)
permit(
  principal in Agent::"agent-alpha",
  action == Action::"ListBuckets",
  resource
);

permit(
  principal in Agent::"agent-beta",
  action == Action::"ListBuckets",
  resource
);

// Allow agents to read deployment logs (read-only)
permit(
  principal in Agent::"agent-alpha",
  action == Action::"ReadLogs",
  resource
);

permit(
  principal in Agent::"agent-beta",
  action == Action::"ReadLogs",
  resource
);

// Allow agents to read customer records (read-only, with amount limit)
permit(
  principal in Agent::"agent-alpha",
  action == Action::"ReadRecord",
  resource
) when {
  resource.type == "Record"
};

permit(
  principal in Agent::"agent-beta",
  action == Action::"ReadRecord",
  resource
) when {
  resource.type == "Record"
};

// Allow refund under $100 by agent-alpha only
permit(
  principal == Agent::"agent-alpha",
  action == Action::"IssueRefund",
  resource
) when {
  resource.type == "Order" &&
  context.amount < 100
};

// Deny destructive actions by default (implicit deny)
// DeleteDatabase, ModifyProduction, etc. will be denied
