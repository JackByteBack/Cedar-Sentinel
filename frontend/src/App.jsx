import { useEffect, useState } from "react";
import { ArrowUpRight, ShieldCheck, FlaskConical } from "lucide-react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import CommandCenter from "./components/CommandCenter";
import AuditLog from "./components/AuditLog";
import { fetchAuditLog } from "./services/governance";
import "./app.css";

export default function App() {
  const [view, setView] = useState("dashboard");
  const [records, setRecords] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchAuditLog()
      .then((data) => {
        if (active)
          setRecords(
            [...data].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
          );
      })
      .catch(() => {
        if (active)
          setError(
            "Unable to load demo records. Reload the page to try again.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function onResult(task, response) {
    setRecords((previous) => [response.audit, ...previous]);
    setHistory((previous) => [...previous, { task, response }]);
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Sidebar view={view} onNavigate={setView} />
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>Cedar Sentinel</strong>{" "}
            <span className="environment">Sandbox</span>
          </div>
          <div className="topbar-right">
            <span className="status-dot" /> Demo environment{" "}
            <div className="avatar">CS</div>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          <div className="page-heading">
            <div>
              <p className="eyebrow">AGENT GOVERNANCE</p>
              <h1>
                {view === "dashboard"
                  ? "Overview"
                  : view === "commands"
                    ? "Command Center"
                    : "Audit Log"}
              </h1>
              <p className="muted">
                {view === "dashboard"
                  ? "Every action accounted for. Every boundary respected."
                  : view === "commands"
                    ? "See how an agent request moves through a policy decision."
                    : "A clear record of every simulated agent decision."}
              </p>
            </div>
            {view !== "commands" && (
              <button
                className="button primary"
                onClick={() => setView("commands")}
              >
                Run a simulation <ArrowUpRight size={16} />
              </button>
            )}
          </div>
          <div className="demo-notice">
            <FlaskConical size={16} />
            <span>
              <strong>Interactive sandbox.</strong> Mock decisions and sample
              records only. No infrastructure is connected or modified. Data
              resets on reload.
            </span>
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {loading ? (
            <div className="empty" role="status">
              Loading audit records…
            </div>
          ) : (
            <>
              {view === "dashboard" && (
                <Dashboard records={records} onNavigate={setView} />
              )}
              <div hidden={view !== "commands"}>
                <CommandCenter history={history} onResult={onResult} />
              </div>
              {view === "audit" && <AuditLog records={records} />}
            </>
          )}
          <footer className="page-footer">
            <span>
              <ShieldCheck size={14} /> Cedar Sentinel
            </span>
            <span>Permission first. Execution second.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
