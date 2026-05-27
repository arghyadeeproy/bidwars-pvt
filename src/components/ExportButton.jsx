import { useState } from "react";
import { exportBidLogCSV, exportResultsCSV, exportTeamSpendingCSV, exportFullExcel } from "../utils/exportUtils";

export default function ExportButton({ scores, teams, allPlayers, bidHistory, roomName }) {
  const [open, setOpen] = useState(false);
  const btn = (label, fn) => (
    <button onClick={() => { fn(); setOpen(false); }} style={{
      display: "block", width: "100%", textAlign: "left",
      padding: "0.6rem 1rem", background: "transparent", border: "none",
      color: "#fff", cursor: "pointer", fontSize: "0.85rem",
      borderBottom: "1px solid rgba(255,255,255,0.07)",
    }}
    onMouseOver={(e) => e.currentTarget.style.background = "rgba(255,215,0,0.1)"}
    onMouseOut={(e) => e.currentTarget.style.background = "transparent"}>
      {label}
    </button>
  );

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button onClick={() => setOpen((o) => !o)} style={{
        background: "linear-gradient(135deg,#1a4a1a,#2d7a2d)", color: "#fff",
        border: "none", borderRadius: 8, padding: "0.6rem 1.2rem",
        cursor: "pointer", fontWeight: 700, fontSize: "0.85rem",
      }}>
        📥 Export
      </button>
      {open && (
        <div style={{
          position: "absolute", right: 0, top: "110%", zIndex: 99,
          background: "#1a1a2e", border: "1px solid #333", borderRadius: 8,
          minWidth: 220, overflow: "hidden", boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
        }}>
          {btn("📊 Results CSV",       () => exportResultsCSV(scores))}
          {btn("📋 Team Squads CSV",   () => exportTeamSpendingCSV(teams, allPlayers))}
          {btn("📜 Bid Log CSV",       () => exportBidLogCSV(bidHistory))}
          {btn("📦 Full Excel Report", () => exportFullExcel(scores, teams, allPlayers, bidHistory, roomName))}
        </div>
      )}
    </div>
  );
}
