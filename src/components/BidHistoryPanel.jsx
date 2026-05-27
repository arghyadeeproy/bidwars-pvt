import { formatBid } from "../utils/bidEngine";

const TYPE_COLORS = {
  sold: "#4caf50", unsold: "#ff4d4d", skip: "#888", bid: "#FFD700",
};

export default function BidHistoryPanel({ history = [], maxVisible = 12 }) {
  const visible = [...history].reverse().slice(0, maxVisible);
  return (
    <div style={{ maxHeight: 280, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
      {visible.length === 0 && (
        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.8rem", textAlign: "center", padding: "1rem" }}>
          No bids yet
        </p>
      )}
      {visible.map((b) => (
        <div key={b.id || b.timestamp}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem",
            padding: "0.35rem 0.6rem", background: "rgba(255,255,255,0.04)",
            borderRadius: 6, borderLeft: `3px solid ${TYPE_COLORS[b.type] || "#555"}` }}>
          <span style={{ fontSize: "0.65rem", color: TYPE_COLORS[b.type] || "#555",
            fontWeight: 700, textTransform: "uppercase", minWidth: 44 }}>
            {b.type}
          </span>
          <span style={{ flex: 1, fontSize: "0.78rem", color: "#fff" }}>{b.playerName || b.playerId}</span>
          {b.teamName && <span style={{ fontSize: "0.72rem", color: "#FFD700" }}>{b.teamName}</span>}
          {b.amount > 0 && <span style={{ fontSize: "0.75rem", color: "#aaa", fontFamily: "monospace" }}>{formatBid(b.amount)}</span>}
        </div>
      ))}
    </div>
  );
}
