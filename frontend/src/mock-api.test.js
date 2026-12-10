import test from "node:test";
import assert from "node:assert/strict";
import {
  seedRecords,
  mockFetchAuditLog,
  mockFetchCommands,
  filterAuditRecords,
  getMetrics,
} from "./mock-api.js";

const seedActionResources = {
  "List storage buckets": "prod-storage",
  "Read deployment logs": "prod-deployments",
  "Delete production database": "prod-database",
};

test("seedRecords contains 18 unique fixed-date audit records with actions matching resources", () => {
  assert.equal(seedRecords.length, 18);
  assert.equal(new Set(seedRecords.map((r) => r.id)).size, 18);
  for (const r of seedRecords) {
    assert.deepEqual(Object.keys(r).sort(), [
      "action",
      "agent_id",
      "decision",
      "id",
      "reason",
      "resource",
      "timestamp",
    ]);
    for (const value of Object.values(r)) assert.equal(typeof value, "string");
    assert.match(r.timestamp, /^2026-09-17T/);
    assert.equal(new Date(r.timestamp).toISOString(), r.timestamp);
    assert.ok(["ALLOW", "DENY"].includes(r.decision));
    assert.equal(r.resource, seedActionResources[r.action]);
  }
});

test("mockFetchCommands allows only exact demos, ignoring case and outer whitespace", async () => {
  for (const cmd of [
    "List storage buckets",
    "Read deployment logs",
    "  LIST STORAGE BUCKETS\n",
  ]) {
    const started = Date.now();
    const res = await mockFetchCommands(cmd);
    assert.equal(res.status, "ALLOWED");
    assert.equal(res.policy_decision.decision, "ALLOW");
    assert.equal(res.audit.decision, "ALLOW");
    assert.equal(res.audit.action, cmd.trim());
    assert.equal(res.audit.reason, res.policy_decision.reason);
    assert.equal(
      new Date(res.audit.timestamp).toISOString(),
      res.audit.timestamp,
    );
    assert.ok(
      Date.parse(res.audit.timestamp) >=
        Math.min(started, Date.UTC(2026, 8, 17, 9, 17, 0)),
    );
    assert.ok(Date.parse(res.audit.timestamp) <= Date.now() + 86400000);
    assert.equal(res.execution_result.executed, false);
    assert.equal(res.execution_result.simulated, true);
    assert.match(res.execution_result.message, /SIMULATED/i);
    assert.ok(
      typeof res.execution_result.output === "string" &&
        res.execution_result.output.length > 0,
    );
  }
});

test("mockFetchCommands timestamps advance monotonically", async () => {
  const first = await mockFetchCommands("List storage buckets");
  const second = await mockFetchCommands("Read deployment logs");
  const third = await mockFetchCommands("unknown");
  const t1 = Date.parse(first.audit.timestamp);
  const t2 = Date.parse(second.audit.timestamp);
  const t3 = Date.parse(third.audit.timestamp);
  assert.ok(!Number.isNaN(t1) && !Number.isNaN(t2) && !Number.isNaN(t3));
  assert.ok(t2 > t1);
  assert.ok(t3 > t2);
  assert.ok(t3 >= Date.UTC(2026, 8, 17, 9, 17, 0));
  assert.ok(t3 <= Date.now() + 86400000);
});

test("mockFetchCommands timestamps advance with a frozen or backward clock", async (t) => {
  const previous = await mockFetchCommands("List storage buckets");
  const floor = Date.UTC(2026, 8, 17, 9, 17, 0);
  const now = Math.max(
    Date.parse(previous.audit.timestamp) + 1000,
    floor + 1000,
  );
  const clock = t.mock.method(Date, "now", () => now);
  const first = mockFetchCommands("List storage buckets");
  const second = mockFetchCommands("Read deployment logs");
  clock.mock.mockImplementation(() => now - 1000);
  const third = mockFetchCommands("unknown");
  const results = await Promise.all([first, second, third]);
  assert.deepEqual(
    results.map((result) => Date.parse(result.audit.timestamp)),
    [now, now + 1, now + 2],
  );
});

test("mockFetchCommands denies destructive, unknown and near-match commands", async () => {
  for (const cmd of [
    "Delete production database",
    "DELETE PRODUCTION DATABASE",
    "unknown thing",
    "List storage buckets now",
    "Read  deployment logs",
    "List storage buckets; Read deployment logs",
  ]) {
    const res = await mockFetchCommands(cmd);
    assert.equal(res.status, "DENY");
    assert.equal(res.policy_decision.decision, "DENY");
    assert.equal(res.audit.decision, "DENY");
    assert.equal(res.execution_result.executed, false);
    assert.equal(res.execution_result.simulated, true);
  }
});

test("mockFetchCommands rejects invalid input", async () => {
  for (const value of ["", " \n\t ", "x".repeat(1001)]) {
    await assert.rejects(() => mockFetchCommands(value), RangeError);
  }
  for (const value of [
    undefined,
    null,
    42,
    false,
    {},
    [],
    new String("List storage buckets"),
  ]) {
    await assert.rejects(() => mockFetchCommands(value), TypeError);
  }
});

test("mockFetchCommands accepts trimmed boundary lengths", async () => {
  for (const value of ["x", `  ${"x".repeat(1000)}  `]) {
    const res = await mockFetchCommands(value);
    assert.equal(res.status, "DENY");
    assert.equal(res.audit.action, value.trim());
  }
});

test("mockFetchCommands resolves after roughly 350ms", async () => {
  const start = performance.now();
  await mockFetchCommands("List storage buckets");
  assert.ok(performance.now() - start >= 340);
});

test("mockFetchAuditLog returns isolated arrays and records", async () => {
  const first = await mockFetchAuditLog();
  const second = await mockFetchAuditLog();
  assert.deepEqual(first, seedRecords);
  assert.deepEqual(second, seedRecords);
  assert.notEqual(first, seedRecords);
  assert.notEqual(first, second);
  first.forEach((r, i) => {
    assert.notEqual(r, seedRecords[i]);
    assert.notEqual(r, second[i]);
  });
  first[0].action = "changed";
  first.pop();
  assert.deepEqual(await mockFetchAuditLog(), second);
  assert.deepEqual(seedRecords, second);
});

test("getMetrics handles empty records", () => {
  assert.deepEqual(getMetrics([]), {
    total: 0,
    denied: 0,
    denialRate: 0,
    lastAudit: null,
  });
});

test("getMetrics computes totals, fractional denial rate and latest timestamp without sorting input", async () => {
  const records = (await mockFetchAuditLog()).reverse();
  const snapshot = structuredClone(records);
  assert.deepEqual(getMetrics(records), {
    total: 18,
    denied: 6,
    denialRate: 6 / 18,
    lastAudit: "2026-09-17T09:17:00.000Z",
  });
  assert.deepEqual(records, snapshot);
  assert.equal(
    getMetrics(records.filter((r) => r.decision === "DENY")).denialRate,
    1,
  );
  assert.equal(
    getMetrics(records.filter((r) => r.decision === "ALLOW")).denialRate,
    0,
  );
});

test("filterAuditRecords combines trimmed case-insensitive search with decision", async () => {
  const records = await mockFetchAuditLog();
  const snapshot = structuredClone(records);
  assert.deepEqual(filterAuditRecords(records), records);
  assert.deepEqual(filterAuditRecords(records, "  ", ""), records);
  assert.deepEqual(
    filterAuditRecords(records, "", "DENY"),
    records.filter((r) => r.decision === "DENY"),
  );
  assert.deepEqual(
    filterAuditRecords(records, "  STORAGE  ", "ALLOW"),
    records.filter(
      (r) =>
        r.decision === "ALLOW" &&
        `${r.action} ${r.resource}`.toLowerCase().includes("storage"),
    ),
  );
  for (const field of [
    "id",
    "timestamp",
    "agent_id",
    "action",
    "reason",
    "resource",
  ]) {
    assert.ok(
      filterAuditRecords(records, records[0][field]).includes(records[0]),
    );
  }
  assert.deepEqual(filterAuditRecords(records, "zzz-not-present"), []);
  assert.deepEqual(
    filterAuditRecords(records, "Delete production database", "ALLOW"),
    [],
  );
  assert.deepEqual(filterAuditRecords([], "", "DENY"), []);
  assert.deepEqual(records, snapshot);
});

test("mock responses are simulation-only and never fetch or modify the audit seed", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Network access is forbidden");
  });
  const before = await mockFetchAuditLog();
  const ids = new Set();
  const outputs = new Map();
  for (const task of [
    "List storage buckets",
    "Read deployment logs",
    "Delete production database",
    "unknown",
  ]) {
    const result = await mockFetchCommands(task);
    assert.equal(result.execution_result.executed, false);
    assert.equal(result.execution_result.simulated, true);
    assert.equal(
      result.execution_result.message,
      "SIMULATED OUTPUT — no real command was executed",
    );
    assert.match(result.execution_result.output, /SIMULATED/);
    outputs.set(task, result.execution_result.output);
    assert.ok(result.agent_reason.length > 0);
    ids.add(result.audit.id);
  }
  assert.match(outputs.get("List storage buckets"), /prod-storage buckets:/);
  assert.match(
    outputs.get("Read deployment logs"),
    /prod-deployments log tail:/,
  );
  assert.notEqual(
    outputs.get("List storage buckets"),
    outputs.get("Read deployment logs"),
  );
  assert.match(
    outputs.get("Delete production database"),
    /blocked before execution/,
  );
  assert.match(outputs.get("unknown"), /blocked before execution/);
  assert.equal(ids.size, 4);
  assert.equal(fetch.mock.callCount(), 0);
  assert.deepEqual(await mockFetchAuditLog(), before);
});
