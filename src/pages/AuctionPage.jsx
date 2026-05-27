import { useState } from "react";
import { useAuction, ACTIONS } from "../context/AuctionContext";
import { formatBid, getNextBid, getPrevBid } from "../utils/bidEngine";
import BidHistoryPanel from "../components/BidHistoryPanel";
import ValidationAlert from "../components/ValidationAlert";
import SquadStatus from "../components/SquadStatus";
import { getSquadStatus } from "../utils/squadValidator";
import "./AuctionPage.css";

function roleBadgeClass(type) {
  const m = { "Batter":"badge-batsman","Wicket Keeper":"badge-wicket-keeper",
    "All Rounder":"badge-all-rounder","Specialist Bowler":"badge-bowler",
    "Spin Bowler":"badge-bowler","Fast Bowler":"badge-bowler","Medium Pacer":"badge-bowler" };
  return m[type] || "";
}

// ── Unsold Phase ──────────────────────────────────────────────────────────────
function UnsoldPhase() {
  const { state, dispatch } = useAuction();
  const { unsoldPool, unsoldCurrentIndex, unsoldCurrentBid, teams, players } = state;
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [soldAnim, setSoldAnim]         = useState(false);

  const currentPlayer = players[unsoldPool[unsoldCurrentIndex]];
  const isFinished    = unsoldCurrentIndex >= unsoldPool.length;

  if (isFinished || !currentPlayer) {
    return (
      <div className="page auction-page">
        <div className="auction-done">
          <div className="auction-done-icon">🏁</div>
          <h2 className="section-title">ALL DONE!</h2>
          <p style={{ color:"var(--white-dim)",marginTop:"0.5rem" }}>Unsold round complete. Head to Results!</p>
        </div>
      </div>
    );
  }

  const handleSell = () => {
    if (!selectedTeam) return;
    setSoldAnim(true);
    setTimeout(() => {
      dispatch({ type: ACTIONS.SELL_UNSOLD_TO_TEAM, payload: { teamId: selectedTeam } });
      setSelectedTeam(null); setSoldAnim(false);
    }, 1200);
  };

  return (
    <div className="page auction-page">
      <div className="hex-bg" />
      <div className="unsold-phase-banner">
        <span className="unsold-phase-label">🔄 UNSOLD RE-AUCTION</span>
        <span className="unsold-phase-count font-mono">{unsoldCurrentIndex+1}/{unsoldPool.length}</span>
      </div>
      <div className="auction-layout">
        <div className={`player-spotlight${soldAnim?" sold-anim":""}`}>
          {soldAnim && <div className="sold-overlay">SOLD! ✓</div>}
          <div className="unsold-badge-chip">UNSOLD POOL</div>
          <div className="player-number font-mono">#{unsoldCurrentIndex+1}</div>
          {currentPlayer.imageUrl && (
            <div className="player-img-wrap">
              <img src={currentPlayer.imageUrl} alt={currentPlayer.name} className="player-img" onError={e=>e.target.style.display="none"} />
              <div className="player-glow" />
            </div>
          )}
          <div className="player-info">
            <h2 className="player-name">{currentPlayer.name}</h2>
            <div className="player-tags">
              <span className={`badge ${roleBadgeClass(currentPlayer.type)}`}>{currentPlayer.type}</span>
              {currentPlayer.isOverseas && <span className="badge">🌍 Overseas</span>}
            </div>
            <div className="player-meta-row">
              <div className="meta-block"><span className="meta-label">Base</span><span className="meta-value">{formatBid(currentPlayer.basePrice)}</span></div>
            </div>
          </div>
          <div className="bid-panel">
            <div className="bid-label font-mono">CURRENT BID</div>
            <div className="bid-amount">
              <span className="bid-number font-display">{formatBid(unsoldCurrentBid)}</span>
            </div>
            <div className="bid-controls">
              <button className="bid-btn bid-minus" onClick={()=>dispatch({type:ACTIONS.SET_UNSOLD_BID,payload:getPrevBid(unsoldCurrentBid,currentPlayer.basePrice)})}>−</button>
              <button className="bid-btn bid-plus"  onClick={()=>dispatch({type:ACTIONS.SET_UNSOLD_BID,payload:getNextBid(unsoldCurrentBid)})}>+</button>
            </div>
          </div>
        </div>
        <div className="auction-right">
          <div className="panel-section">
            <h3 className="panel-heading font-display">SELECT TEAM</h3>
            <div className="team-grid">
              {Object.values(teams).map(team=>{
                const noBudget=team.purseLeft<unsoldCurrentBid;
                const full=(team.players||[]).length>=11;
                const disabled=noBudget||full;
                return (
                  <button key={team.id} className={`team-btn${selectedTeam===team.id?" selected":""}${disabled?" team-disabled":""}`}
                    onClick={()=>!disabled&&setSelectedTeam(team.id)}>
                    <span className="team-short">{team.shortName||team.name}</span>
                    <span className="team-purse font-mono">{formatBid(team.purseLeft)}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="panel-section">
            <div className="action-buttons">
              <button className="ipl-sold-btn" onClick={handleSell} disabled={!selectedTeam||soldAnim}>SOLD {selectedTeam&&<span className="sold-team-badge">{teams[selectedTeam]?.shortName}</span>}</button>
              <button className="ipl-unsold-btn" onClick={()=>dispatch({type:ACTIONS.SKIP_UNSOLD})}>SKIP</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Complete Screen ───────────────────────────────────────────────────────────
function AuctionCompleteScreen() {
  const { state, dispatch } = useAuction();
  const unsoldCount = state.unsoldPool.length;
  return (
    <div className="page auction-page">
      <div className="auction-done">
        <div className="auction-done-icon">🏏</div>
        <h2 className="section-title">MAIN AUCTION COMPLETE</h2>
        <p style={{color:"var(--white-dim)",marginTop:"0.5rem"}}>
          {Object.keys(state.soldPlayers).length} sold · {unsoldCount} unsold
        </p>
        <div className="divider" />
        {unsoldCount>0 ? (
          <>
            <p style={{fontSize:"0.9rem",color:"var(--white-dim)",marginBottom:"1.5rem"}}>
              <strong style={{color:"#ff7043"}}>{unsoldCount} unsold players</strong> — start the unsold round?
            </p>
            <button className="start-unsold-btn" onClick={()=>dispatch({type:ACTIONS.START_UNSOLD_PHASE})}>
              🔄 BEGIN UNSOLD AUCTION
            </button>
          </>
        ) : (
          <p style={{fontSize:"0.9rem",color:"var(--white-dim)"}}>All players sold! Check Results.</p>
        )}
      </div>
    </div>
  );
}

// ── Main Auction Page ─────────────────────────────────────────────────────────
export default function AuctionPage() {
  const { state, dispatch, clearValidationError } = useAuction();
  const {
    playerQueue, currentPlayerIndex, currentBid,
    isFinished, auctionFinished, unsoldPhaseActive,
    soldPlayers, teams, players, bidHistory,
    validationError, isPaused, timerSeconds, isTimerRunning,
    currentBiddingTeamId, phase,
  } = state;

  const [selectedTeam, setSelectedTeam] = useState(null);
  const [soldAnim, setSoldAnim]         = useState(false);
  const [unsoldAnim, setUnsoldAnim]     = useState(false);

  if (unsoldPhaseActive) return <UnsoldPhase />;
  if (auctionFinished || isFinished || phase === "unsold_check") return <AuctionCompleteScreen />;

  const currentPlayer = players[playerQueue[currentPlayerIndex]];
  if (!currentPlayer) {
    return (
      <div className="page auction-page">
        <div className="auction-done">
          <p style={{color:"var(--white-dim)"}}>
            {playerQueue.length === 0 ? "No players loaded. Add players in Admin → Players." : "No player in queue."}
          </p>
        </div>
      </div>
    );
  }

  const handleSell = () => {
    if (!selectedTeam) return;
    setSoldAnim(true);
    setTimeout(() => {
      dispatch({ type:ACTIONS.SOLD_TO_TEAM, payload:{ teamId:selectedTeam } });
      setSelectedTeam(null); setSoldAnim(false);
    }, 1200);
  };

  const handleUnsold = () => {
    setUnsoldAnim(true);
    setTimeout(() => {
      dispatch({ type:ACTIONS.MARK_UNSOLD });
      setSelectedTeam(null); setUnsoldAnim(false);
    }, 800);
  };

  const squadStatusMap = {};
  Object.values(teams).forEach(t => { squadStatusMap[t.id] = getSquadStatus(t, players); });

  return (
    <div className="page auction-page">
      <div className="hex-bg" />
      {validationError && <ValidationAlert violations={validationError} onClose={clearValidationError} />}

      {isPaused && (
        <div style={{textAlign:"center",padding:"0.5rem",background:"rgba(33,150,243,0.12)",color:"#2196F3",fontWeight:700,fontSize:"0.85rem"}}>
          ⏸ AUCTION PAUSED
        </div>
      )}

      {/* Progress */}
      <div className="progress-bar-wrap">
        <div className="progress-bar-track">
          <div className="progress-bar-fill" style={{width:`${(currentPlayerIndex/playerQueue.length)*100}%`}} />
        </div>
        <span className="progress-label font-mono">{currentPlayerIndex}/{playerQueue.length} PLAYERS</span>
      </div>

      <div className="auction-layout">
        {/* Player Card */}
        <div className={`player-spotlight${soldAnim?" sold-anim":""}${unsoldAnim?" unsold-anim":""}`}>
          {soldAnim   && <div className="sold-overlay">SOLD! ✓</div>}
          {unsoldAnim && <div className="unsold-overlay">UNSOLD</div>}

          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div className="player-number font-mono">#{currentPlayerIndex+1}</div>
          </div>

          {currentPlayer.imageUrl && (
            <div className="player-img-wrap">
              <img src={currentPlayer.imageUrl} alt={currentPlayer.name} className="player-img" onError={e=>e.target.style.display="none"} />
              <div className="player-glow" />
            </div>
          )}

          <div className="player-info">
            <h2 className="player-name">{currentPlayer.name}</h2>
            <div className="player-tags">
              <span className={`badge ${roleBadgeClass(currentPlayer.type)}`}>{currentPlayer.type}</span>
              {currentPlayer.isOverseas && <span className="badge" style={{background:"rgba(255,255,255,0.06)",color:"var(--white-dim)",border:"1px solid #333"}}>🌍 Overseas</span>}
            </div>
            <div className="player-meta-row">
              <div className="meta-block"><span className="meta-label">Base</span><span className="meta-value">{formatBid(currentPlayer.basePrice)}</span></div>
            </div>
          </div>

          {/* Bid Panel */}
          <div className="bid-panel">
            <div className="bid-label font-mono">CURRENT BID</div>
            <div className="bid-amount">
              <span className="bid-number font-display">{formatBid(currentBid)}</span>
            </div>
            {currentBiddingTeamId && (
              <div style={{textAlign:"center",fontSize:"0.8rem",color:"#FFD700",marginBottom:"0.4rem"}}>
                ⬆ {teams[currentBiddingTeamId]?.name || currentBiddingTeamId}
              </div>
            )}
            <div className="bid-controls">
              <button className="bid-btn bid-minus" onClick={()=>dispatch({type:ACTIONS.BID_DOWN})} disabled={currentBid<=currentPlayer.basePrice}>
                − {formatBid(currentBid - getPrevBid(currentBid, currentPlayer.basePrice))}
              </button>
              <button className="bid-btn bid-plus" onClick={()=>dispatch({type:ACTIONS.BID_UP})}>
                + {formatBid(getNextBid(currentBid) - currentBid)}
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel */}
        <div className="auction-right">
          {/* Team Selector with bidding highlight */}
          <div className="panel-section">
            <h3 className="panel-heading font-display">SELECT BIDDING TEAM</h3>
            <div className="team-grid">
              {Object.values(teams).map(team=>{
                const full      = (team.players||[]).length >= 11;
                const noBudget  = team.purseLeft < currentBid;
                const disabled  = full || noBudget;
                const isBidding = currentBiddingTeamId === team.id;
                return (
                  <button key={team.id}
                    className={`team-btn${selectedTeam===team.id?" selected":""}${disabled?" team-disabled":""}${isBidding?" team-bidding":""}`}
                    onClick={()=>{
                      if (disabled) return;
                      setSelectedTeam(team.id);
                      dispatch({type:ACTIONS.SET_BIDDING_TEAM, payload:team.id});
                    }}
                    title={full?"Squad full":noBudget?"Insufficient budget":team.name}>
                    <span className="team-short">{team.shortName||team.name}</span>
                    <span className="team-purse font-mono">{formatBid(team.purseLeft)}</span>
                    {full && <span className="team-badge-full">FULL</span>}
                    {isBidding && <span style={{fontSize:"0.6rem",color:"#FFD700"}}>BIDDING</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hammer Actions */}
          <div className="panel-section">
            <h3 className="panel-heading font-display">HAMMER ACTION</h3>
            <div className="action-buttons">
              <button className="ipl-sold-btn" onClick={handleSell} disabled={!selectedTeam||soldAnim}>
                SOLD {selectedTeam && <span className="sold-team-badge">{teams[selectedTeam]?.shortName}</span>}
              </button>
              <button className="ipl-unsold-btn" onClick={handleUnsold} disabled={soldAnim||unsoldAnim}>UNSOLD</button>
            </div>
            <div style={{marginTop:"0.5rem"}}>
              <button className="ipl-unsold-btn" style={{fontSize:"0.75rem",padding:"0.4rem 0.8rem"}}
                onClick={()=>dispatch({type:ACTIONS.SKIP_PLAYER})}>⏭ Skip</button>
            </div>
          </div>

          {/* Squad status of selected team */}
          {selectedTeam && squadStatusMap[selectedTeam] && (
            <div className="panel-section">
              <SquadStatus status={squadStatusMap[selectedTeam]} />
            </div>
          )}

          {/* Bid History */}
          <div className="panel-section">
            <h3 className="panel-heading font-display">BID LOG</h3>
            <BidHistoryPanel history={bidHistory} maxVisible={8} />
          </div>

          {/* Up Next */}
          <div className="panel-section">
            <h3 className="panel-heading font-display">UP NEXT</h3>
            <div className="queue-list">
              {playerQueue.slice(currentPlayerIndex+1, currentPlayerIndex+4).map((pid,i)=>{
                const p = players[pid]; if (!p) return null;
                return (
                  <div key={pid} className="queue-item">
                    <span className="queue-num font-mono">{currentPlayerIndex+2+i}</span>
                    <span className="queue-name">{p.name}</span>
                    <span className={`badge ${roleBadgeClass(p.type)}`} style={{fontSize:"0.65rem"}}>{p.type}</span>
                  </div>
                );
              })}
              {currentPlayerIndex+1>=playerQueue.length && <p style={{color:"var(--white-dim)",fontSize:"0.85rem"}}>Last player in queue</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
