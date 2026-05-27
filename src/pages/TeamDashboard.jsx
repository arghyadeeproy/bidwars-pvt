import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { signOut } from "../firebase/auth";
import { ROOM_ID } from "../context/AuctionContext";
import {
  subscribeAuctionState, subscribeTeams,
  subscribeBidHistory, subscribeRoomConfig, getMasterPlayersOnce,
  updateTeam,
} from "../firebase/firestore";
import { getSquadStatus } from "../utils/squadValidator";
import { formatBid } from "../utils/bidEngine";
import SquadStatus from "../components/SquadStatus";
import BidHistoryPanel from "../components/BidHistoryPanel";
import "./TeamDashboard.css";

function roleBadge(type) {
  const map = {
    "Batter":"#2196F3","Wicket Keeper":"#9C27B0","All Rounder":"#FF9800",
    "Specialist Bowler":"#F44336","Spin Bowler":"#E91E63",
    "Fast Bowler":"#FF5722","Medium Pacer":"#795548",
  };
  return map[type] || "#555";
}

export default function TeamDashboard() {
  const { profile }     = useAuth();
  const navigate        = useNavigate();
  const myTeamId        = profile?.teamId;

  const [auctionState, setAuctionState] = useState(null);
  const [teams, setTeams]               = useState({});
  const [players, setPlayers]           = useState({});
  const [bidHistory, setBidHistory]     = useState([]);
  const [roomConfig, setRoomConfig]     = useState(null);
  const [tab, setTab]                   = useState("live");

  useEffect(() => {
    const u1 = subscribeAuctionState(ROOM_ID, setAuctionState);
    const u2 = subscribeTeams(ROOM_ID, setTeams);
    const u3 = subscribeBidHistory(ROOM_ID, setBidHistory);
    const u4 = subscribeRoomConfig(ROOM_ID, setRoomConfig);
    getMasterPlayersOnce().then(setPlayers);
    return () => { u1(); u2(); u3(); u4(); };
  }, []);

  const myTeam        = teams[myTeamId];
  const squadStatus   = myTeam ? getSquadStatus(myTeam, players) : null;
  const curPlayerId   = auctionState?.playerQueue?.[auctionState?.currentPlayerIndex];
  const curPlayer     = players[curPlayerId];
  const phase         = auctionState?.phase || "pre";
  const biddingTeam   = auctionState?.currentBiddingTeamId ? teams[auctionState.currentBiddingTeamId] : null;
  const isMyTeamBidding = auctionState?.currentBiddingTeamId === myTeamId;

  const isUnsoldPhase = phase === "unsold";
  const curUnsoldPlayerId = isUnsoldPhase ? (auctionState?.unsoldPool?.[auctionState?.unsoldCurrentIndex]) : null;
  const curUnsoldPlayer = players[curUnsoldPlayerId];
  const currentUnsoldBid = auctionState?.unsoldCurrentBid || 0;

  const handleLogout = async () => { await signOut(); navigate("/"); };

  const handleSetCaptain = async (playerId) => {
    if (!myTeamId) return;
    const vc = myTeam.viceCaptain === playerId ? null : myTeam.viceCaptain;
    await updateTeam(ROOM_ID, myTeamId, { captain: playerId, viceCaptain: vc });
  };

  const handleSetViceCaptain = async (playerId) => {
    if (!myTeamId) return;
    const c = myTeam.captain === playerId ? null : myTeam.captain;
    await updateTeam(ROOM_ID, myTeamId, { viceCaptain: playerId, captain: c });
  };

  return (
    <div className="td-page">
      <div className="td-topbar">
        <div className="td-topbar-left">
          <span className="td-logo">🏏 BID WARS</span>
          <span className="td-room-pill">{roomConfig?.name || "Active Session"}</span>
        </div>
        <div className="td-topbar-right">
          {myTeam && (
            <div className="td-team-pill" style={{ borderColor: myTeam.primaryColor }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: myTeam.primaryColor }} />
              {myTeam.name}
            </div>
          )}
          <span className="td-purse">₹{myTeam?.purseLeft?.toFixed(2) ?? "--"} Cr</span>
          <button className="td-logout" onClick={handleLogout}>Exit</button>
        </div>
      </div>

      {/* Live Bid Banner */}
      {phase === "main" && curPlayer && (
        <div className={`td-live-banner ${isMyTeamBidding ? "my-team" : ""}`}>
          <div className="td-live-dot" />
          <span className="td-live-label">NOW BIDDING</span>
          <span className="td-live-player">{curPlayer.name}</span>
          <span className="td-live-type">{curPlayer.type}</span>
          <span className="td-live-bid">{formatBid(auctionState.currentBid)}</span>
          {biddingTeam && (
            <span className="td-bidding-team" style={{ color: biddingTeam.primaryColor }}>
              → {biddingTeam.shortName || biddingTeam.name}
            </span>
          )}
          {isMyTeamBidding && <span className="td-my-bid-tag">YOU ARE WINNING!</span>}
        </div>
      )}
      {phase === "unsold" && curUnsoldPlayer && (
        <div className="td-live-banner unsold-live-banner" style={{ background: "rgba(255, 112, 67, 0.08)", borderBottom: "1px solid rgba(255, 112, 67, 0.25)" }}>
          <div className="td-live-dot" style={{ background: "#ff7043", animation: "blink 1s ease-in-out infinite" }} />
          <span className="td-live-label" style={{ color: "#ff7043" }}>UNSOLD RE-AUCTION</span>
          <span className="td-live-player">{curUnsoldPlayer.name}</span>
          <span className="td-live-type">{curUnsoldPlayer.type}</span>
          <span className="td-live-bid" style={{ color: "#ff7043" }}>{formatBid(currentUnsoldBid)}</span>
        </div>
      )}
      {phase === "pre"      && <div className="td-phase-bar pre">⏳ Auction has not started yet</div>}
      {phase === "complete" && <div className="td-phase-bar done">🏁 Auction Complete</div>}
      {auctionState?.isPaused && <div className="td-phase-bar paused">⏸ Auction Paused</div>}

      <div className="td-tabs">
        {["live","squad","history","standings"].map(t=>(
          <button key={t} className={`td-tab${tab===t?" active":""}`} onClick={()=>setTab(t)}>
            {t==="live"?"🔴 Live":t==="squad"?"👥 My Squad":t==="history"?"📜 Bids":"📊 Standings"}
          </button>
        ))}
      </div>

      <div className="td-content">

        {/* LIVE TAB */}
        {tab === "live" && (
          <div className="td-live-grid">
            {((curPlayer && phase === "main") || (curUnsoldPlayer && phase === "unsold")) ? (
              <div className="td-player-card" style={isUnsoldPhase ? { borderColor: "rgba(255, 112, 67, 0.25)" } : {}}>
                {((isUnsoldPhase ? curUnsoldPlayer : curPlayer).imageUrl) && (
                  <img src={isUnsoldPhase ? curUnsoldPlayer.imageUrl : curPlayer.imageUrl} alt={isUnsoldPhase ? curUnsoldPlayer.name : curPlayer.name} className="td-player-img"
                    style={isUnsoldPhase ? { borderColor: "rgba(255, 112, 67, 0.4)" } : {}}
                    onError={e=>e.target.style.display="none"} />
                )}
                <div className="td-player-name">{isUnsoldPhase ? curUnsoldPlayer.name : curPlayer.name}</div>
                <div className="td-player-tags">
                  <span className="td-badge" style={{ background: roleBadge(isUnsoldPhase ? curUnsoldPlayer.type : curPlayer.type) }}>{isUnsoldPhase ? curUnsoldPlayer.type : curPlayer.type}</span>
                  {(isUnsoldPhase ? curUnsoldPlayer : curPlayer).isOverseas && <span className="td-badge overseas">🌍 Overseas</span>}
                </div>
                <div className="td-player-stats">
                  <div className="td-stat"><span>Base</span><strong>{formatBid(isUnsoldPhase ? curUnsoldPlayer.basePrice : curPlayer.basePrice)}</strong></div>
                </div>
                <div className="td-current-bid" style={isUnsoldPhase ? { color: "#ff7043" } : {}}>{formatBid(isUnsoldPhase ? currentUnsoldBid : (auctionState?.currentBid || 0))}</div>
                <div className="td-bid-label">Current Bid</div>
              </div>
            ) : (
              <div className="td-no-player">
                <span style={{fontSize:"3rem"}}>🏏</span>
                <p>{phase==="pre"?"Waiting for auction to start…":phase==="complete"?"Auction ended!":"No active player"}</p>
              </div>
            )}

            <div className="td-right-panels">
              {myTeam && <SquadStatus status={squadStatus} />}
              <div className="td-mini-teams">
                <div className="td-mini-title">Team Purses</div>
                {Object.values(teams).sort((a,b)=>b.purseLeft-a.purseLeft).map(t=>(
                  <div key={t.id} className={`td-mini-team${t.id===myTeamId?" mine":""}`}>
                    <div style={{width:8,height:8,borderRadius:"50%",background:t.primaryColor,flexShrink:0}}/>
                    <span className="td-mini-name">{t.shortName||t.name}</span>
                    <span className="td-mini-purse">₹{t.purseLeft?.toFixed(1)}Cr</span>
                    <span className="td-mini-count">{(t.players||[]).length}p</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SQUAD TAB */}
        {tab === "squad" && myTeam && (
          <div className="td-squad-view">
            <div className="td-squad-header">
              <h2>{myTeam.name}</h2>
              <span className="td-purse-big">₹{myTeam.purseLeft?.toFixed(2)} Cr remaining</span>
            </div>
            <SquadStatus status={squadStatus} />
            <div className="td-squad-list">
              {(myTeam.players||[]).length === 0 && <p className="td-empty">No players bought yet</p>}
              {(myTeam.players||[]).map(({playerId,soldPrice})=>{
                const p = players[playerId];
                if (!p) return null;
                const isCap = myTeam.captain === playerId;
                const isVC  = myTeam.viceCaptain === playerId;
                return (
                  <div key={playerId} className={`td-squad-row${isCap?" captain":isVC?" vc":""}`}>
                    {p.imageUrl && <img src={p.imageUrl} alt={p.name} className="td-sq-avatar" onError={e=>e.target.style.display="none"}/>}
                    <div className="td-sq-info">
                      <div className="td-sq-name">
                        {p.name}
                        {isCap && <span className="td-cap-badge">C</span>}
                        {isVC  && <span className="td-vc-badge">VC</span>}
                      </div>
                      <span className="td-badge" style={{background:roleBadge(p.type),fontSize:"0.65rem"}}>{p.type}</span>
                      {p.isOverseas && <span className="td-badge overseas" style={{fontSize:"0.65rem"}}>🌍</span>}
                    </div>
                    <div className="td-sq-price">{formatBid(soldPrice)}</div>
                    <div className="td-sq-pts">{p.iplPerformancePoints}pts</div>
                    <div className="td-sq-actions">
                      <button 
                        className={`td-role-btn${isCap ? " active-c" : ""}`}
                        onClick={() => handleSetCaptain(playerId)}
                        title="Set as Captain"
                      >
                        C
                      </button>
                      <button 
                        className={`td-role-btn${isVC ? " active-vc" : ""}`}
                        onClick={() => handleSetViceCaptain(playerId)}
                        title="Set as Vice-Captain"
                      >
                        VC
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* HISTORY TAB */}
        {tab === "history" && (
          <div>
            <h2 className="td-tab-title">Bid History</h2>
            <BidHistoryPanel history={bidHistory} maxVisible={50} />
          </div>
        )}

        {/* STANDINGS TAB */}
        {tab === "standings" && (
          <div>
            <h2 className="td-tab-title">Live Standings</h2>
            <div className="td-standings">
              {Object.values(teams)
                .sort((a,b)=>(b.players||[]).length-(a.players||[]).length)
                .map((t,i)=>(
                <div key={t.id} className={`td-standing-row${t.id===myTeamId?" mine":""}`}>
                  <span className="td-st-rank">#{i+1}</span>
                  <div style={{width:12,height:12,borderRadius:"50%",background:t.primaryColor}}/>
                  <span className="td-st-name">{t.name}</span>
                  <span className="td-st-players">{(t.players||[]).length} players</span>
                  <span className="td-st-purse">₹{t.purseLeft?.toFixed(1)}Cr</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
