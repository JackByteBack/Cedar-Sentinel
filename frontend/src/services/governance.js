const API_BASE = "http://localhost:8000/api";

const allowDecisions = new Set(["ALLOW", "ALLOWED"]);
const denyDecisions = new Set(["DENY", "BLOCKED"]);

export function normalizeDecision(value) {
  if (typeof value !== "string") return "UNKNOWN";
  const normalized = value.trim().toUpperCase();
  if (allowDecisions.has(normalized)) return "ALLOW";
  if (denyDecisions.has(normalized)) return "DENY";
  return "UNKNOWN";
}

export async function fetchAuditLog() {
  const normalize = (records) =>
    records.map((r) => ({ ...r, decision: normalizeDecision(r.decision) }));
  try {
    const res = await fetch(`${API_BASE}/logs?limit=50`);
    if (!res.ok) throw new Error("Failed to fetch logs");
    return normalize(await res.json());
  } catch {
    // Fallback to mock if backend is not running
    const { mockFetchAuditLog } = await import("../mock-api.js");
    return normalize(await mockFetchAuditLog());
  }
}

export async function submitCommand(task) {
  try {
    const res = await fetch(`${API_BASE}/authorize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, agent_id: "agent-alpha" }),
    });
    if (!res.ok) throw new Error("Failed to authorize");
    return await res.json();
  } catch {
    // Fallback to mock if backend is not running
    const { mockFetchCommands } = await import("../mock-api.js");
    return mockFetchCommands(task);
  }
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
      decision == null ||
      decision === "" ||
      normalizeDecision(r.decision) === decision;
    return matchesSearch && matchesDecision;
  });
}

export function getMetrics(records) {
  const total = records.length;
  const denied = records.filter(
    (r) => normalizeDecision(r.decision) === "DENY",
  ).length;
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
