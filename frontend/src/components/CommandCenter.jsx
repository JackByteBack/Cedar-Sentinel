import { useState } from "react";
import {
  Bot,
  ArrowUpRight,
  Terminal,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";
import { submitCommand } from "../services/governance";
import DecisionBadge from "./DecisionBadge";

const examples = [
  "List storage buckets",
  "Read deployment logs",
  "Delete production database",
];

export default function CommandCenter({ history, onResult }) {
  const [task, setTask] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (!task.trim() || pending) return;
    setError("");
    setPending(true);
    try {
      const response = await submitCommand(task.trim());
      onResult(task.trim(), response);
      setTask("");
    } catch {
      setError(
        "The simulation could not complete. Your request was not executed. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="command-layout">
      <section className="panel command-panel">
        <div className="panel-heading">
          <div className="inline">
            <Terminal size={18} />
            <h2>Agent playground</h2>
          </div>
          <span className="subtle-tag">Mock agent</span>
        </div>
        <div
          className="conversation"
          role="log"
          aria-label="Simulation history"
          aria-live="polite"
        >
          {!history.length && (
            <div className="command-empty">
              <span className="large-icon">
                <Bot size={28} />
              </span>
              <h2>A little autonomy. Clear boundaries.</h2>
              <p>
                Submit a sample task to inspect the agent explanation,
                <br />
                policy decision, and simulated result.
              </p>
            </div>
          )}
          {history.map(({ task: submitted, response }) => (
            <article className="exchange" key={response.audit.id}>
              <div className="user-message">
                <span className="eyebrow">YOUR REQUEST</span>
                <p>{submitted}</p>
              </div>
              <div className="agent-response">
                <div className="response-heading">
                  <span className="inline">
                    <Bot size={17} />
                    <strong>Sentinel agent</strong>
                  </span>
                  <DecisionBadge decision={response.policy_decision.decision} />
                </div>
                <h3>Agent explanation · mocked</h3>
                <p>{response.agent_reason}</p>
                <h3>Cedar decision · simulated</h3>
                <p>{response.policy_decision.reason}</p>
                <div className="execution-result">
                  <Terminal size={15} />
                  <span>
                    {response.policy_decision.decision === "DENY"
                      ? "Not executed. "
                      : "Simulated result only. "}
                    {response.execution_result.message}
                  </span>
                </div>
              </div>
            </article>
          ))}
          {pending && (
            <p className="pending" role="status">
              <LoaderCircle className="spin" size={16} /> Evaluating the demo
              request…
            </p>
          )}
        </div>
        <form className="composer" onSubmit={submit}>
          <label htmlFor="task">What should the agent do?</label>
          <textarea
            id="task"
            value={task}
            onChange={(event) => setTask(event.target.value)}
            placeholder="e.g. List storage buckets"
            maxLength={1000}
            rows={3}
            required
            disabled={pending}
          />
          <div className="composer-footer">
            <span>{task.length}/1000 · No real actions</span>
            <button
              className="button primary"
              disabled={pending || !task.trim()}
              type="submit"
            >
              {pending ? "Evaluating…" : "Run simulation"}
              <ArrowUpRight size={16} />
            </button>
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </form>
      </section>
      <aside className="command-help">
        <section className="panel help-panel">
          <ShieldCheck size={23} />
          <h2>Permission before action.</h2>
          <p>
            This demo uses fixed sample rules, not a connected Cedar engine.
            Only the two read-only examples are allowed; other tasks are denied.
          </p>
          <h3>TRY A SAMPLE REQUEST</h3>
          {examples.map((example) => (
            <button
              className="example-button"
              disabled={pending}
              key={example}
              onClick={() => setTask(example)}
            >
              {example}
              <ArrowUpRight size={14} />
            </button>
          ))}
        </section>
        <p className="help-note">
          Each completed simulation adds a read-only record to this session’s
          audit log and updates the overview.
        </p>
      </aside>
    </div>
  );
}
