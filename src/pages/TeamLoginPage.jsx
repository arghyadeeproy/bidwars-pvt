import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getTeamsOnce } from "../firebase/firestore";
import { useAuth } from "../context/AuthContext";
import { ROOM_ID } from "../context/AuctionContext";
import "./TeamLoginPage.css";

export default function TeamLoginPage() {
  const navigate          = useNavigate();
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [error, setError]         = useState("");
  const [loading, setLoading]     = useState(false);

  const { loginAsTeam }   = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const teams = await getTeamsOnce(ROOM_ID);
      const team = Object.values(teams).find(
        (t) => t.loginEmail === email && t.loginPassword === password
      );

      if (team) {
        loginAsTeam(team.id, ROOM_ID);
        navigate("/team");
      } else {
        setError("Invalid email or password. Contact your organiser.");
      }
    } catch {
      setError("An error occurred. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tl-page">
      <div className="tl-hex-bg" />
      <div className="tl-card">
        <div className="tl-logo">
          <span className="tl-icon">🏏</span>
          <h1 className="tl-title">BID WARS</h1>
          <p className="tl-room">Team Dashboard Login</p>
        </div>
        <form className="tl-form" onSubmit={handleLogin}>
          <div className="tl-field">
            <label className="tl-label">Team Email</label>
            <input className="tl-input" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="yourteam@bidwars.com" required autoFocus />
          </div>
          <div className="tl-field">
            <label className="tl-label">Password</label>
            <input className="tl-input" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" required />
          </div>
          {error && <div className="tl-error">{error}</div>}
          <button className="tl-btn" type="submit" disabled={loading}>
            {loading ? "Signing in…" : "🔐 Enter Auction"}
          </button>
        </form>
        <a href="/" className="tl-back">← Back to Home</a>
      </div>
    </div>
  );
}
