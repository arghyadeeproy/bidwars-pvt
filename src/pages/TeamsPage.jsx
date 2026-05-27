import { useState, useEffect, useRef } from "react";
import { useAuction, ACTIONS } from "../context/AuctionContext";
import { formatBid } from "../utils/bidEngine";
import { getSquadStatus } from "../utils/squadValidator";
import SquadStatus from "../components/SquadStatus";
import "./TeamsPage.css";

function roleBadgeClass(type) {
  const m = { "Batter":"badge-batsman","Wicket Keeper":"badge-wicket-keeper",
    "All Rounder":"badge-all-rounder","Specialist Bowler":"badge-bowler",
    "Spin Bowler":"badge-bowler","Fast Bowler":"badge-bowler","Medium Pacer":"badge-bowler" };
  return m[type] || "";
}

export default function TeamsPage() {
  const { state, dispatch } = useAuction();
  const { teams, players }  = state;
  const [contextMenu, setContextMenu] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setContextMenu(null); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleRelease = () => {
    if (!contextMenu) return;
    dispatch({ type:ACTIONS.RELEASE_PLAYER, payload:{ playerId:contextMenu.playerId } });
    setContextMenu(null);
  };

  return (
    <div className="page teams-page">
      <div className="hex-bg" />
      <div className="teams-header">
        <h1 className="section-title">TEAM DETAILS</h1>
        <p className="section-subtitle">Squads · Purse · Leadership · Right-click a player to release</p>
      </div>

      <div className="teams-grid">
        {Object.values(teams).map(team => {
          const squadStatus = getSquadStatus(team, players);
          const purseUsed   = (state.roomConfig?.defaultPurse || 70) - team.purseLeft;
          const pursePercent= Math.min(100, (purseUsed / (state.roomConfig?.defaultPurse || 70)) * 100);

          return (
            <div className="team-card" key={team.id}>
              <div className="tc-header">
                <div className="tc-header-info">
                  <div style={{ display:"flex", alignItems:"center", gap:"0.5rem" }}>
                    {team.primaryColor && <div style={{ width:12, height:12, borderRadius:"50%", background:team.primaryColor }} />}
                    <h2 className="tc-name">{team.shortName}</h2>
                  </div>
                  <p className="tc-full-name">{team.name}</p>
                </div>
                <div className="tc-badge-wrap">
                  {squadStatus.isFull && <span className="tc-status full">FULL SQUAD</span>}
                  {!squadStatus.isFull && <span className="tc-status need">{11 - squadStatus.total} NEEDED</span>}
                </div>
              </div>

              <div className="divider" />

              <div className="purse-section">
                <div className="purse-row">
                  <span className="purse-label">Purse Left</span>
                  <span className="purse-value">{formatBid(team.purseLeft)}</span>
                </div>
                <div className="purse-track">
                  <div className="purse-fill" style={{ width:`${pursePercent}%`, background:pursePercent>80?"var(--red)":"var(--gold)" }} />
                </div>
                <div className="purse-sub">
                  <span>{formatBid(purseUsed)} spent</span>
                  <span>{squadStatus.total}/11 players</span>
                </div>
              </div>

              <SquadStatus status={squadStatus} />

              <div className="squad-section">
                {(team.players||[]).length === 0 ? (
                  <p className="empty-squad">No players bought yet</p>
                ) : (
                  (team.players||[]).map(({ playerId, soldPrice }) => {
                    const p = players[playerId]; if (!p) return null;
                    const isCaptain = team.captain === playerId;
                    const isVC      = team.viceCaptain === playerId;
                    return (
                      <div key={playerId}
                        className={`squad-row${isCaptain?" is-captain":""}${isVC?" is-vc":""}`}
                        onContextMenu={e=>{ e.preventDefault(); setContextMenu({ x:e.clientX, y:e.clientY, playerId, teamId:team.id }); }}
                        title="Right-click to release">
                        {p.imageUrl && <img src={p.imageUrl} alt={p.name} className="squad-avatar" onError={e=>e.target.style.display="none"} />}
                        <div className="squad-player-info">
                          <div className="squad-player-name">
                            {p.name}
                            {isCaptain && <span className="captain-crown">C</span>}
                            {isVC      && <span className="vc-crown">VC</span>}
                          </div>
                          <div className="squad-player-sub">
                            <span className={`badge ${roleBadgeClass(p.type)}`} style={{ fontSize:"0.62rem" }}>{p.type}</span>
                            {p.isOverseas && <span style={{ fontSize:"0.65rem" }}>🌍</span>}
                            <span style={{ fontSize:"0.72rem", color:"var(--white-dim)" }}>{p.iplPerformancePoints}pts</span>
                          </div>
                        </div>
                        <div className="squad-price">{formatBid(soldPrice)}</div>
                        <div className="squad-actions">
                          <button className={`role-btn${isCaptain?" active-captain":""}`}
                            onClick={()=>dispatch({ type:ACTIONS.SET_CAPTAIN, payload:{ teamId:team.id, playerId } })}>C</button>
                          <button className={`role-btn${isVC?" active-vc":""}`}
                            onClick={()=>dispatch({ type:ACTIONS.SET_VICE_CAPTAIN, payload:{ teamId:team.id, playerId } })}>VC</button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {contextMenu && (
        <div ref={menuRef} className="player-context-menu" style={{ top:contextMenu.y, left:contextMenu.x }}>
          <div className="context-menu-header">{players[contextMenu.playerId]?.name}</div>
          <button className="context-menu-item release" onClick={handleRelease}>🔓 Release to Auction</button>
          <button className="context-menu-item cancel"  onClick={()=>setContextMenu(null)}>✕ Cancel</button>
        </div>
      )}
    </div>
  );
}
