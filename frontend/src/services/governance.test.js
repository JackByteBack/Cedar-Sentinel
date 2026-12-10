import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeDecision,
  fetchAuditLog,
  submitCommand,
} from "./governance.js";

test("normalizeDecision accepts allow variants", () => {
  for (const value of ["ALLOW", "Allow", "ALLOWED", "allowed", "  allow  "]) {
    assert.equal(normalizeDecision(value), "ALLOW");
  }
});

test("normalizeDecision accepts deny variants", () => {
  for (const value of ["DENY", "Deny", "BLOCKED", "blocked", "  deny  "]) {
    assert.equal(normalizeDecision(value), "DENY");
  }
});

test("normalizeDecision maps unknown values to UNKNOWN, not denial", () => {
  for (const value of [
    undefined,
    null,
    "",
    "   ",
    "MAYBE",
    "block",
    "APPROVED",
    42,
    false,
    {},
    ["ALLOW"],
    { toString: () => "DENY" },
  ]) {
    assert.equal(normalizeDecision(value), "UNKNOWN");
  }
});

test("facade fetchAuditLog delegates to mock audit log", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Network access is forbidden");
  });
  const records = await fetchAuditLog();
  assert.equal(records.length, 18);
  assert.match(records[0].timestamp, /^2026-09-17T/);
});

test("facade submitCommand delegates to simulation-only mock responses", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Network access is forbidden");
  });
  const allowed = await submitCommand("List storage buckets");
  assert.equal(allowed.status, "ALLOWED");
  assert.equal(allowed.policy_decision.decision, "ALLOW");
  assert.equal(allowed.execution_result.executed, false);
  assert.equal(allowed.execution_result.simulated, true);
  const denied = await submitCommand("Delete production database");
  assert.equal(denied.status, "DENY");
  assert.equal(denied.policy_decision.decision, "DENY");
  assert.equal(denied.execution_result.executed, false);
  assert.equal(denied.execution_result.simulated, true);
});
