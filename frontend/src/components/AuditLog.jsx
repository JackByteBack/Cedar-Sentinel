import { useState } from "react";
import { Search, ChevronLeft, ChevronRight, LockKeyhole } from "lucide-react";
import { filterAuditRecords } from "../mock-api";
import DecisionBadge from "./DecisionBadge";

export default function AuditLog({ records }) {
  const [search, setSearch] = useState("");
  const [decision, setDecision] = useState("ALL");
  const [page, setPage] = useState(1);
  const filtered = filterAuditRecords(
    records,
    search,
    decision === "ALL" ? "" : decision,
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 8));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * 8;
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Decision history</h2>
          <p>Read-only session records · {records.length} events</p>
        </div>
        <span className="inline muted">
          <LockKeyhole size={14} /> Mock audit store
        </span>
      </div>
      <div className="filters">
        <label className="search-field">
          <Search size={16} />
          <span className="sr-only">Search audit records</span>
          <input
            type="search"
            placeholder="Search agents, actions, resources…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className="decision-filter">
          Decision
          <select
            value={decision}
            onChange={(event) => {
              setDecision(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All decisions</option>
            <option value="ALLOW">Allow</option>
            <option value="DENY">Deny</option>
          </select>
        </label>
      </div>
      <div className="table-scroll">
        <table>
          <caption className="sr-only">
            Simulated agent decision history
          </caption>
          <thead>
            <tr>
              <th>Timestamp (UTC)</th>
              <th>Agent</th>
              <th>Action / Resource</th>
              <th>Decision</th>
              <th>Policy reason</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(start, start + 8).map((record) => (
              <tr key={record.id}>
                <td className="mono">
                  {new Date(record.timestamp)
                    .toISOString()
                    .replace("T", " ")
                    .slice(0, 19)}
                </td>
                <td>
                  <strong>{record.agent_id}</strong>
                </td>
                <td>
                  <strong>{record.action}</strong>
                  <small className="resource">{record.resource}</small>
                </td>
                <td>
                  <DecisionBadge decision={record.decision} />
                </td>
                <td className="reason-cell">{record.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <div className="empty">
            <Search size={24} />
            <h3>No matching records</h3>
            <p>Try another search or decision filter.</p>
            <button
              className="button"
              onClick={() => {
                setSearch("");
                setDecision("ALL");
                setPage(1);
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
      <div className="pagination">
        <span role="status">
          {filtered.length
            ? `${start + 1}–${Math.min(start + 8, filtered.length)} of ${filtered.length}`
            : "0"}{" "}
          records
        </span>
        <div>
          <button
            className="button"
            aria-label="Previous page"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft size={15} />
          </button>
          <span>
            Page {currentPage} of {pages}
          </span>
          <button
            className="button"
            aria-label="Next page"
            disabled={currentPage === pages}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}
