import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Wraps a route so only users with an accepted role can view it.
 * @param {string|string[]} roles  - "admin" | "team" | ["admin","team"]
 * @param {string} redirectTo      - path to redirect unauthorized users
 */
export default function ProtectedRoute({ children, roles, redirectTo = "/admin/login" }) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display:"flex", alignItems:"center", justifyContent:"center",
        height:"100vh", background:"#0a0a0f",
      }}>
        <div style={{ color:"#FFD700", fontFamily:"monospace", fontSize:"1.2rem" }}>Loading…</div>
      </div>
    );
  }

  if (!user) return <Navigate to={redirectTo} replace />;

  const allowed = Array.isArray(roles) ? roles : [roles];
  if (!allowed.includes(role)) return <Navigate to={redirectTo} replace />;

  return children;
}
