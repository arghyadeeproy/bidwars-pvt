import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { signOut } from "../firebase/auth";

export default function Navbar() {
  const navigate          = useNavigate();
  const location          = useLocation();
  const { role, loading } = useAuth();

  const isActive = (path) => location.pathname === path;

  const handleLogout = async () => {
    await signOut();
    navigate(role === "admin" ? "/admin/login" : "/login");
  };

  if (loading) return null;

  return (
    <nav style={{
      display:"flex", alignItems:"center", justifyContent:"space-between",
      padding:"0.7rem 1.5rem",
      background:"rgba(10,10,20,0.98)",
      borderBottom:"1px solid rgba(255,215,0,0.1)",
      position:"sticky", top:0, zIndex:100,
    }}>
      <div style={{ display:"flex", alignItems:"center", gap:"0.5rem" }}>
        <span style={{ fontSize:"1.2rem" }}>🏏</span>
        <span style={{ fontWeight:900, letterSpacing:"0.1em", color:"#FFD700", fontSize:"0.95rem" }}>BID WARS</span>
      </div>

      <div style={{ display:"flex", gap:"0.3rem", alignItems:"center" }}>
        <NavLink active={isActive("/auction")} onClick={() => navigate("/auction")}>Auction</NavLink>
        <NavLink active={isActive("/teams")}   onClick={() => navigate("/teams")}>Teams</NavLink>
        <NavLink active={isActive("/results")} onClick={() => navigate("/results")}>Results</NavLink>

        {role === "admin" && (
          <NavLink active={isActive("/admin")} onClick={() => navigate("/admin")}>Admin Panel</NavLink>
        )}

        {role && (
          <button onClick={handleLogout} style={{
            background:"rgba(255,77,77,0.1)", border:"1px solid rgba(255,77,77,0.25)",
            borderRadius:8, color:"#ff6b6b", padding:"0.35rem 0.8rem",
            cursor:"pointer", fontSize:"0.78rem", fontWeight:600, marginLeft:"0.3rem",
          }}>
            Sign Out
          </button>
        )}
      </div>
    </nav>
  );
}

function NavLink({ children, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      background: active ? "rgba(255,215,0,0.12)" : "transparent",
      border: "none",
      borderBottom: active ? "2px solid #FFD700" : "2px solid transparent",
      color: active ? "#FFD700" : "rgba(255,255,255,0.55)",
      padding:"0.45rem 0.9rem",
      cursor:"pointer",
      fontWeight: active ? 700 : 500,
      fontSize:"0.82rem",
      borderRadius:"6px 6px 0 0",
      transition:"all 0.2s",
    }}>
      {children}
    </button>
  );
}
