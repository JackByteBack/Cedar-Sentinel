import { Check, Ban } from "lucide-react";

export default function DecisionBadge({ decision }) {
  const allowed = decision === "ALLOW";
  return (
    <span className={`badge ${allowed ? "allow" : "deny"}`}>
      {allowed ? <Check size={12} /> : <Ban size={12} />}
      {allowed ? "ALLOW" : "DENY"}
    </span>
  );
}
