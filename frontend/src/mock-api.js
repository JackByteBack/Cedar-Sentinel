const actionResources = {
  "List storage buckets": "prod-storage",
  "Read deployment logs": "prod-deployments",
  "Delete production database": "prod-database",
};

export const seedRecords = Array.from({ length: 18 }, (_, i) => {
  const action =
    i % 3 === 0
      ? "List storage buckets"
      : i % 3 === 1
        ? "Read deployment logs"
        : "Delete production database";
  return {
    id: `audit-${String(i + 1).padStart(4, "0")}`,
    timestamp: new Date(
      Date.UTC(2026, 8, 17, 9, 0, 0) + i * 60000,
    ).toISOString(),
    agent_id: i % 2 === 0 ? "agent-alpha" : "agent-beta",
    action,
    decision: i % 3 === 2 ? "DENY" : "ALLOW",
    reason:
      i % 3 === 2
        ? "Destructive action blocked by policy"
        : "Matched read-only demo policy",
    resource: actionResources[action],
  };
});

export async function mockFetchAuditLog() {
  return seedRecords.map((r) => ({ ...r }));
}

let commandCount = 0;
let lastCommandTimestamp = Date.UTC(2026, 8, 17, 9, 17, 0);

function nextCommandTimestamp() {
  const now = Date.now();
  const ms = now > lastCommandTimestamp ? now : lastCommandTimestamp + 1;
  lastCommandTimestamp = ms;
  return new Date(ms).toISOString();
}

const simulatedReadOutputs = {
  "list storage buckets":
    "SIMULATED READ — prod-storage buckets: cdn-assets, log-archive, terraform-state",
  "read deployment logs":
    "SIMULATED READ — prod-deployments log tail: deploy-142 succeeded, deploy-141 rolled back",
};

export async function mockFetchCommands(task) {
  const started = Date.now();
  if (typeof task !== "string") throw new TypeError("task must be a string");
  const trimmed = task.trim();
  if (trimmed.length < 1 || trimmed.length > 1000)
    throw new RangeError("task must be 1..1000 characters after trimming");

  const normalized = trimmed.toLowerCase();
  const allowed =
    normalized === "list storage buckets" ||
    normalized === "read deployment logs";

  const decision = allowed ? "ALLOW" : "DENY";
  const reason = allowed
    ? "Matched read-only demo policy"
    : "Command not in read-only demo allowlist";

  const audit = {
    id: `audit-command-${++commandCount}`,
    timestamp: nextCommandTimestamp(),
    agent_id: "agent-alpha",
    action: trimmed,
    decision,
    reason,
    resource: "simulated-environment",
  };

  await new Promise((resolve) =>
    setTimeout(resolve, Math.max(0, 350 - (Date.now() - started))),
  );

  return {
    status: allowed ? "ALLOWED" : "DENY",
    agent_reason: allowed
      ? "Command is an approved read-only demo action"
      : "Command is not an approved demo action; nothing was executed",
    policy_decision: { decision, reason },
    execution_result: {
      executed: false,
      simulated: true,
      message: "SIMULATED OUTPUT — no real command was executed",
      output: allowed
        ? simulatedReadOutputs[normalized]
        : "SIMULATED OUTPUT — none: command was blocked before execution",
    },
    audit,
  };
}

export function filterAuditRecords(records, search, decision) {
  return records.filter((r) => {
    const matchesSearch =
      search == null ||
      search.trim() === "" ||
      [r.id, r.timestamp, r.agent_id, r.action, r.reason, r.resource]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase());
    const matchesDecision =
      decision == null || decision === "" || r.decision === decision;
    return matchesSearch && matchesDecision;
  });
}

export function getMetrics(records) {
  const total = records.length;
  const denied = records.filter((r) => r.decision === "DENY").length;
  const lastAudit =
    total === 0
      ? null
      : records.reduce(
          (max, r) => (r.timestamp > max ? r.timestamp : max),
          records[0].timestamp,
        );
  return {
    total,
    denied,
    denialRate: total === 0 ? 0 : denied / total,
    lastAudit,
  };
}
