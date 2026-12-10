import {
  LayoutDashboard,
  Terminal,
  ListFilter,
  Shield,
  ChevronRight,
  LockKeyhole,
} from "lucide-react";

const items = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "commands", label: "Command Center", icon: Terminal },
  { id: "audit", label: "Audit Log", icon: ListFilter },
];

export default function Sidebar({ view, onNavigate }) {
  return (
    <aside className="sidebar">
      <a className="brand" href="#main" onClick={() => onNavigate("dashboard")}>
        <span className="brand-mark">
          <Shield size={21} />
        </span>
        <span>
          cedar<span className="brand-light">sentinel</span>
          <small>AI GOVERNANCE PLATFORM</small>
        </span>
      </a>
      <div className="workspace-card">
        <span className="workspace-icon">CS</span>
        <div>
          <strong>Sentinel workspace</strong>
          <small>Development</small>
        </div>
        <ChevronRight size={14} />
      </div>
      <p className="nav-label">WORKSPACE</p>
      <nav aria-label="Main navigation">
        {items.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav-item ${view === id ? "active" : ""}`}
            aria-current={view === id ? "page" : undefined}
            onClick={() => onNavigate(id)}
          >
            <Icon size={18} />
            {label}
            {view === id && <span className="nav-indicator" />}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="boundary-card">
          <LockKeyhole size={19} />
          <strong>Trust is a boundary.</strong>
          <p>Explore policy-aware agents in a safe, simulated environment.</p>
          <button onClick={() => onNavigate("commands")}>
            Try the command center <ChevronRight size={14} />
          </button>
        </div>
        <div className="sidebar-footer">
          <span className="status-dot" /> Local demo <span>v0.1</span>
        </div>
      </div>
    </aside>
  );
}
