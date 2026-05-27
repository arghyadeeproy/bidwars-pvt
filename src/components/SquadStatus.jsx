import { SQUAD_RULES } from "../utils/squadValidator";

const Row = ({ label, value, max, warn, ok }) => {
  const color = ok ? "#4caf50" : warn ? "#FFD700" : "#ff4d4d";
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
      padding: "0.3rem 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
      <span style={{ fontSize: "0.78rem", color: "rgba(255,255,255,0.6)" }}>{label}</span>
      <span style={{ fontWeight: 700, color, fontFamily: "monospace", fontSize: "0.85rem" }}>
        {value}{max !== undefined ? ` / ${max}` : ""}
      </span>
    </div>
  );
};

/**
 * SquadStatus — shows real-time squad constraint health for a team.
 * @param {object} status - result of getSquadStatus()
 */
export default function SquadStatus({ status }) {
  if (!status) return null;
  return (
    <div style={{ padding: "0.75rem", background: "rgba(0,0,0,0.25)", borderRadius: 8, fontSize: "0.8rem" }}>
      <div style={{ fontWeight: 700, color: "#FFD700", marginBottom: "0.5rem", fontSize: "0.72rem", letterSpacing: 1 }}>
        SQUAD STATUS
      </div>
      <Row label="Total Players"    value={status.total}          max={SQUAD_RULES.MAX_PLAYERS} ok={status.total > 0} />
      <Row label="Overseas"         value={status.overseas}       max={SQUAD_RULES.MAX_OVERSEAS}
           warn={status.overseas > 0 && status.overseas < SQUAD_RULES.MAX_OVERSEAS}
           ok={!status.hasMaxOverseas} />
      <Row label="Wicket Keepers"   value={status.wicketKeepers}  max={`min ${SQUAD_RULES.MIN_WK}`}  ok={status.hasMinWK} />
      <Row label="Bowling Options"  value={status.bowlingOptions} max={`min ${SQUAD_RULES.MIN_BOWLING}`} ok={status.hasMinBowling} />
      <Row label="Batting Options"  value={status.battingOptions} max={`min ${SQUAD_RULES.MIN_BATTING}`} ok={status.hasMinBatting} />
    </div>
  );
}
