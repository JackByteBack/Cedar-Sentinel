import {
  Activity,
  ShieldBan,
  Clock3,
  ArrowRight,
  Bot,
  ShieldCheck,
  Database,
} from "lucide-react";
import { getMetrics } from "../mock-api";
import DecisionBadge from "./DecisionBadge";

export default function Dashboard({ records, onNavigate }) {
  const metrics = getMetrics(records);
  const allowed = metrics.total - metrics.denied;
  const buckets = Array.from({ length: 24 }, (_, hour) => {
    const entries = records.filter(
      (record) => new Date(record.timestamp).getUTCHours() === hour,
    );
    return {
      hour,
      allow: entries.filter((record) => record.decision === "ALLOW").length,
      deny: entries.filter((record) => record.decision === "DENY").length,
    };
  });
  const maximum = Math.max(
    1,
    ...buckets.map((bucket) => bucket.allow + bucket.deny),
  );
  return (
    <>
      <div className="metrics-grid">
        <article className="metric-card">
          <div className="metric-label">
            Total actions <Activity size={17} />
          </div>
          <strong className="metric-value">
            {metrics.total.toLocaleString()}
          </strong>
          <p>
            <span className="mini-dot green" /> All simulated requests
          </p>
        </article>
        <article className="metric-card">
          <div className="metric-label">
            Denial rate <ShieldBan size={17} />
          </div>
          <strong className="metric-value">
            {(metrics.denialRate * 100).toFixed(1)}
            <span>%</span>
          </strong>
          <p>
            <span className="mini-dot rose" /> {metrics.denied} actions
            prevented in simulation
          </p>
        </article>
        <article className="metric-card">
          <div className="metric-label">
            Last audit <Clock3 size={17} />
          </div>
          <strong className="metric-value time-value">
            {metrics.lastAudit
              ? new Date(metrics.lastAudit).toISOString().slice(11, 19)
              : "—"}{" "}
            <span>UTC</span>
          </strong>
          <p>
            {metrics.lastAudit
              ? new Date(metrics.lastAudit).toISOString().slice(0, 10)
              : "No records yet"}
          </p>
        </article>
      </div>
      <div className="analytics-grid">
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Action activity</h2>
              <p>Sample requests grouped by hour · UTC</p>
            </div>
            <span className="subtle-tag">All demo records</span>
          </div>
          <div className="chart-legend">
            <span>
              <i className="mini-dot green" /> Allowed
            </span>
            <span>
              <i className="mini-dot rose" /> Denied
            </span>
          </div>
          <div
            className="bar-chart"
            role="img"
            aria-label={`${allowed} allowed and ${metrics.denied} denied actions grouped by UTC hour`}
          >
            {buckets.map((bucket) => (
              <div
                className="bar-column"
                key={bucket.hour}
                title={`${bucket.hour}:00 UTC: ${bucket.allow} allowed, ${bucket.deny} denied`}
              >
                <div className="bar-stack">
                  <div
                    className="bar-deny"
                    style={{ height: `${(bucket.deny / maximum) * 100}%` }}
                  />
                  <div
                    className="bar-allow"
                    style={{ height: `${(bucket.allow / maximum) * 100}%` }}
                  />
                </div>
                <span>
                  {bucket.hour % 4 === 0
                    ? `${String(bucket.hour).padStart(2, "0")}:00`
                    : ""}
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel decision-panel">
          <div className="panel-heading">
            <div>
              <h2>Decision breakdown</h2>
              <p>Policy evaluation outcomes</p>
            </div>
            <ShieldCheck size={18} />
          </div>
          <div
            className="donut"
            style={{
              background: `conic-gradient(#188968 0% ${metrics.total ? (allowed / metrics.total) * 100 : 0}%, #e78a9d ${metrics.total ? (allowed / metrics.total) * 100 : 0}% 100%)`,
            }}
          >
            <div>
              <strong>{metrics.total}</strong>
              <span>total decisions</span>
            </div>
          </div>
          <div className="decision-count">
            <span>
              <i className="mini-dot green" /> Allowed
            </span>
            <strong>{allowed}</strong>
          </div>
          <div className="decision-count">
            <span>
              <i className="mini-dot rose" /> Denied
            </span>
            <strong>{metrics.denied}</strong>
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Recent activity</h2>
            <p>The latest decisions across your agents</p>
          </div>
          <button className="text-button" onClick={() => onNavigate("audit")}>
            View audit log <ArrowRight size={14} />
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Agent / Action</th>
                <th>Resource</th>
                <th>Decision</th>
                <th>Timestamp (UTC)</th>
              </tr>
            </thead>
            <tbody>
              {records.slice(0, 5).map((record) => (
                <tr key={record.id}>
                  <td>
                    <div className="agent-cell">
                      <span className="agent-icon">
                        <Bot size={17} />
                      </span>
                      <div>
                        <strong>{record.agent_id}</strong>
                        <small>{record.action}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <code>{record.resource}</code>
                  </td>
                  <td>
                    <DecisionBadge decision={record.decision} />
                  </td>
                  <td className="mono muted">
                    {new Date(record.timestamp)
                      .toISOString()
                      .replace("T", " ")
                      .slice(0, 19)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!records.length && (
            <p className="empty">No activity yet. Run a simulation to begin.</p>
          )}
        </div>
      </section>
      <div className="pipeline">
        <span>
          <Bot size={16} /> Agent request
        </span>
        <ArrowRight size={15} />
        <span>
          <ShieldCheck size={16} /> Mock policy evaluation
        </span>
        <ArrowRight size={15} />
        <span>
          <Database size={16} /> Session audit record
        </span>
        <span className="pipeline-label">THE GOVERNANCE LAYER</span>
      </div>
    </>
  );
}
