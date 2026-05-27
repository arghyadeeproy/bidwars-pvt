import { useNavigate } from "react-router-dom";
import { useAuction, ACTIONS } from "../context/AuctionContext";
import { PLAYERS } from "../constants/players";
import { TEAMS, AUCTION_CONFIG } from "../constants/teams";
import "./LandingPage.css";

export default function LandingPage() {
  const navigate = useNavigate();
  const { dispatch } = useAuction();

  const handleStart = () => {
    dispatch({ type: ACTIONS.START_AUCTION });
    navigate("/auction");
  };

  return (
    <div className="landing">
      <div className="hex-bg" />

      {/* Hero */}
      <div className="landing-hero">
        <div className="landing-badge">
          <span>SREY 2K26 PRESENTS</span>
        </div>
        <h1 className="landing-title">
          BID<br /><span className="title-accent">WARS</span>
        </h1>
        <p className="landing-tagline">
          Outbid. Outmaneuver. Outperform.
        </p>

        <div className="landing-stats-row">
          <div className="stat-pill">
            <span className="stat-num">{PLAYERS.length}</span>
            <span className="stat-lbl">Players</span>
          </div>
          <div className="stat-pill">
            <span className="stat-num">{TEAMS.length}</span>
            <span className="stat-lbl">Teams</span>
          </div>
          <div className="stat-pill">
            <span className="stat-num">₹{AUCTION_CONFIG.TOTAL_PURSE}L</span>
            <span className="stat-lbl">Per Purse</span>
          </div>
          <div className="stat-pill">
            <span className="stat-num">{AUCTION_CONFIG.MIN_PLAYERS}–{AUCTION_CONFIG.MAX_PLAYERS}</span>
            <span className="stat-lbl">Squad Size</span>
          </div>
        </div>

        <div className="landing-cta-row">
          <button className="landing-cta-btn landing-cta-primary" onClick={() => navigate("/admin/login")}>
            <span className="cta-icon">⚡</span> Admin Login
          </button>
          <button className="landing-cta-btn landing-cta-secondary" onClick={() => navigate("/login")}>
            <span className="cta-icon">🏏</span> Join as Team
          </button>
        </div>

        <p className="landing-hint" style={{ marginTop: "1rem" }}>
          Min {AUCTION_CONFIG.MIN_PLAYERS} · Max {AUCTION_CONFIG.MAX_PLAYERS} players per team · ₹{AUCTION_CONFIG.TOTAL_PURSE}L total purse
        </p>
      </div>

      {/* Rules */}
      <div className="landing-rules">
        <div className="rule-card">
          <div className="rule-title">AUCTION</div>
          <p>Bid for players one by one. Raise or lower your bid before selling. Unsold players move on.</p>
        </div>
        <div className="rule-card">
          <div className="rule-title">CAPTAIN BOOST</div>
          <p>Your captain earns 2× merit points. Vice-captain earns 1.5×. Choose wisely.</p>
        </div>
        <div className="rule-card">
          <div className="rule-title">BONUS REVEAL</div>
          <p>Hidden bonus players unlock at results based on real IPL records. Surprise your opponents!</p>
        </div>
      </div>
    </div>
  );
}
