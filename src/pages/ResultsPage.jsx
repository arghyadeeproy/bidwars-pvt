import { useState } from "react";
import { useAuction } from "../context/AuctionContext";
import { useAuth } from "../context/AuthContext";
import { computeAllScores } from "../utils/scoreEngine";
import { validateFinalSquad } from "../utils/squadValidator";
import { computePenalties } from "../utils/penaltyEngine";
import { formatBid } from "../utils/bidEngine";
import ExportButton from "../components/ExportButton";
import "./ResultsPage.css";

export default function ResultsPage() {
  const { state }     = useAuction();
  const { role }      = useAuth();
  const isAdmin       = role === "admin";

  const [bonusRevealed, setBonusRevealed] = useState(false);
  const [computed, setComputed]           = useState(false);
  const [scores, setScores]               = useState([]);

  const { teams, players, bidHistory, auctionFinished, roomConfig, phase } = state;

  if (!auctionFinished) {
    return (
      <div className="page results-page">
        <div className="results-locked">
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🔒</div>
          <h2 className="section-title">RESULTS LOCKED</h2>
          <p style={{ color: "var(--white-dim)", marginTop: "0.5rem" }}>
            {isAdmin
              ? "The auction is still in progress. End the auction from the Admin Panel to unlock results."
              : "Results will be available once the auction is complete."}
          </p>
          {isAdmin && (
            <div style={{
              marginTop: "1.2rem",
              padding: "0.6rem 1.2rem",
              background: "rgba(255,215,0,0.08)",
              border: "1px solid rgba(255,215,0,0.25)",
              borderRadius: "8px",
              fontSize: "0.8rem",
              color: "#FFD700",
              display: "inline-block",
            }}>
              Current phase: <strong style={{ textTransform: "uppercase" }}>{phase || "pre"}</strong>
              {" — "}
              {phase === "pre" && "Auction hasn't started yet"}
              {phase === "main" && "Main auction running — sell or mark players unsold"}
              {!phase && "Waiting for auction data..."}
            </div>
          )}
        </div>
      </div>
    );
  }

  const handleCompute = () => {
    const penaltyCfg = roomConfig?.penaltyConfig || {};
    const penalties  = {};
    Object.values(teams).forEach(team => {
      const { missing } = validateFinalSquad(team, players);
      penalties[team.id] = computePenalties(team, { missing }, penaltyCfg).total;
    });
    setScores(computeAllScores(teams, players, penalties));
    setComputed(true);
  };

  // Collect all players with a record bonus across all teams
  const bonusPlayers = Object.values(teams).flatMap(team =>
    (team.players || [])
      .map(({ playerId }) => {
        const p = players[playerId];
        if (!p || !p.recordHolderBonusPoints || p.recordHolderBonusPoints <= 0) return null;
        return { player: p, team };
      })
      .filter(Boolean)
  );

  const allCaptainsSelected = Object.values(teams).every(t => t.captain && t.viceCaptain);
  const winner = scores[0];
  const RANK_COLORS = ["#FFD700", "#C0C0C0", "#CD7F32"];

  return (
    <div className="page results-page">
      <div className="hex-bg" />

      <div className="results-header">
        <h1 className="section-title">AUCTION RESULTS</h1>
        {!allCaptainsSelected && (
          <div style={{ background:"rgba(255,152,0,0.1)", border:"1px solid rgba(255,152,0,0.3)",
            borderRadius:10, padding:"0.75rem 1.2rem", color:"#FF9800", fontSize:"0.85rem", margin:"1rem 0" }}>
            ⚠️ Results are preliminary — not all teams have selected Captain &amp; Vice-Captain.
          </div>
        )}
      </div>

      {!computed ? (
        <div style={{ textAlign:"center", padding:"3rem" }}>
          <p style={{ color:"var(--white-dim)", marginBottom:"1.5rem", fontSize:"0.9rem" }}>
            Click to compute final scores with purse bonuses and penalties.
          </p>
          <button className="reveal-btn" onClick={handleCompute}>🏆 COMPUTE FINAL SCORES</button>
        </div>
      ) : (
        <>
          {winner && (
            <p className="winner-announcement">
              <strong style={{ color:"var(--gold)" }}>{winner.team.name}</strong> leads with {winner.totalScore} pts
            </p>
          )}

          <div style={{ display:"flex", justifyContent:"flex-end", gap:"0.75rem", marginBottom:"1rem", flexWrap:"wrap" }}>
            {isAdmin && !bonusRevealed && (
              <button
                onClick={() => setBonusRevealed(true)}
                style={{
                  padding: "0.6rem 1.4rem",
                  background: "linear-gradient(135deg, #9c27b0, #ce93d8)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "0.88rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  boxShadow: "0 0 16px rgba(206,147,216,0.3)",
                  animation: "pulse-gold 1.8s ease infinite",
                }}
              >
                🎯 Reveal Bonus
              </button>
            )}
            {bonusRevealed && (
              <span style={{ fontSize:"0.8rem", color:"#ce93d8", display:"flex", alignItems:"center", gap:"0.4rem" }}>
                🎯 Bonus Revealed
              </span>
            )}
            <ExportButton scores={scores} teams={teams} allPlayers={players} bidHistory={bidHistory} roomName={roomConfig?.name} />
          </div>

          {/* Leaderboard */}
          <div className="leaderboard">
            {scores.map((entry, index) => (
              <div key={entry.team.id} className={`lb-row ${index===0?"lb-first":index===1?"lb-second":index===2?"lb-third":""}`}>
                <div className="lb-rank font-mono" style={{ color: RANK_COLORS[index] || "#aaa" }}>#{index+1}</div>
                <div className="lb-info">
                  <div className="lb-team-name">{entry.team.shortName}</div>
                  <div className="lb-team-full">{entry.team.name}</div>
                </div>

                <div className="lb-score-breakdown">
                  <div className="score-pill">
                    <span className="sp-label">IPL</span>
                    <span className="sp-val">{entry.iplPoints}</span>
                  </div>
                  <span className="plus-sign">+</span>
                  {/* Record bonus — hidden until revealed */}
                  <div className="score-pill bonus">
                    <span className="sp-label">Record</span>
                    <span className="sp-val" style={{ color: bonusRevealed ? "#ce93d8" : "rgba(206,147,216,0.35)", letterSpacing: bonusRevealed ? "normal" : "0.2em" }}>
                      {bonusRevealed ? entry.recordBonus : "???"}
                    </span>
                  </div>
                  <span className="plus-sign">+</span>
                  <div className="score-pill">
                    <span className="sp-label">Purse</span>
                    <span className="sp-val" style={{color:"#4caf50"}}>{entry.purseBonus}</span>
                  </div>
                  {entry.penaltyPoints > 0 && <>
                    <span className="plus-sign" style={{color:"#ff4d4d"}}>−</span>
                    <div className="score-pill">
                      <span className="sp-label">Penalty</span>
                      <span className="sp-val" style={{color:"#ff4d4d"}}>{entry.penaltyPoints}</span>
                    </div>
                  </>}
                  <span className="equals-sign">=</span>
                  <div className="total-score">
                    {bonusRevealed ? entry.totalScore : (entry.totalScore - entry.recordBonus)}
                    {!bonusRevealed && <span style={{ fontSize:"0.85rem", color:"rgba(206,147,216,0.5)", marginLeft:"0.3rem" }}>+?</span>}
                  </div>
                </div>

                <div className="lb-leadership">
                  {entry.team.captain    && <span className="leader-chip captain-chip">C — {players[entry.team.captain]?.name}</span>}
                  {entry.team.viceCaptain && <span className="leader-chip vc-chip">VC — {players[entry.team.viceCaptain]?.name}</span>}
                </div>

                <div style={{ fontSize:"0.75rem", color:"rgba(255,255,255,0.35)", marginTop:"0.4rem", width:"100%" }}>
                  Purse left: {formatBid(entry.team.purseLeft || 0)} → +{entry.purseBonus}pts bonus
                </div>
              </div>
            ))}
          </div>

          {/* ── Bonus Reveal Section ── */}
          <div className="bonus-section">
            <div className="bonus-header">
              <h2 className="section-title" style={{ fontSize:"1.1rem" }}>🎯 RECORD HOLDER BONUSES</h2>
            </div>

            {!bonusRevealed ? (
              <div className="bonus-locked-panel">
                <div style={{ fontSize:"2.5rem", marginBottom:"1rem" }}>🔒</div>
                <p style={{ color:"var(--white-dim)", marginBottom:"1.5rem", fontSize:"0.9rem" }}>
                  {isAdmin
                    ? "Click \"Reveal Bonus\" above to unveil all record bonus reasons."
                    : "The admin will reveal bonus reasons at the end."}
                </p>
                {bonusPlayers.length > 0 && (
                  <p style={{ color:"rgba(206,147,216,0.6)", fontSize:"0.8rem" }}>
                    {bonusPlayers.length} player{bonusPlayers.length !== 1 ? "s" : ""} with bonuses — details hidden
                  </p>
                )}
              </div>
            ) : bonusPlayers.length === 0 ? (
              <div style={{ textAlign:"center", padding:"2rem", color:"var(--white-dim)", fontSize:"0.9rem" }}>
                No record holder bonuses were awarded this auction.
              </div>
            ) : (
              <div className="bonus-cards">
                {bonusPlayers.map(({ player, team }) => (
                  <div key={`${team.id}-${player.id}`} className="bonus-card">
                    <div className="bc-top">
                      <div className="bc-icon">🏆</div>
                      <div className="bc-meta">
                        <div className="bc-criteria">
                          {player.recordHolderBonusNote || "Record Holder Bonus"}
                        </div>
                        <div className="bc-desc" style={{ display:"flex", alignItems:"center", gap:"0.4rem", marginTop:"0.25rem" }}>
                          <div style={{ width:8, height:8, borderRadius:"50%", background:team.primaryColor, flexShrink:0 }} />
                          <span>{team.name}</span>
                        </div>
                      </div>
                      <div className="bc-points">+{player.recordHolderBonusPoints} pts</div>
                    </div>
                    <div className="bc-player">
                      {player.imageUrl && (
                        <img src={player.imageUrl} alt={player.name} className="bc-avatar" onError={e=>e.target.style.display="none"} />
                      )}
                      <div>
                        <div className="bc-player-name">{player.name}</div>
                        <div className="bc-player-team">{player.type}{player.isOverseas ? " · 🌍 Overseas" : ""}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
