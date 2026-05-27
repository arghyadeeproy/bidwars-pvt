import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./AdminLoginPage.css";

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "BidwarsSrey2026";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { loginAsAdmin } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    setTimeout(() => {
      if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        loginAsAdmin();
        navigate("/admin");
      } else {
        setError("Invalid username or password.");
      }
      setLoading(false);
    }, 400); // tiny delay for UX feel
  };

  return (
    <div className="al-page">
      <div className="al-hex-bg" />
      <div className="al-card">
        <div className="al-logo">
          <span className="al-logo-icon">🏏</span>
          <h1 className="al-title">BID WARS</h1>
          <p className="al-subtitle">Admin Control Panel</p>
        </div>

        <form className="al-form" onSubmit={handleLogin}>
          <div className="al-field">
            <label className="al-label">Username</label>
            <input
              className="al-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              required
              autoFocus
              autoComplete="username"
            />
          </div>
          <div className="al-field">
            <label className="al-label">Password</label>
            <input
              className="al-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>

          {error && <div className="al-error">{error}</div>}

          <button className="al-btn" type="submit" disabled={loading}>
            {loading ? "Checking…" : "🔐 Login as Admin"}
          </button>
        </form>

        <a href="/login" className="al-team-link">
          Team member? → Enter as Team
        </a>
      </div>
    </div>
  );
}
