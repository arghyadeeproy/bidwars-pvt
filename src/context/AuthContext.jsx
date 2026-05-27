import { createContext, useContext, useState } from "react";

const ADMIN_KEY = "bw_admin_session";
const TEAM_KEY = "bw_team_session";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [role, setRole] = useState(() => {
    if (sessionStorage.getItem(ADMIN_KEY)) return "admin";
    if (sessionStorage.getItem(TEAM_KEY)) return "team";
    return null;
  });

  const [profile, setProfile] = useState(() => {
    const teamData = sessionStorage.getItem(TEAM_KEY);
    return teamData ? JSON.parse(teamData) : null;
  });

  const user = role ? { role } : null;

  const loginAsAdmin = () => {
    sessionStorage.setItem(ADMIN_KEY, "true");
    sessionStorage.removeItem(TEAM_KEY);
    setRole("admin");
    setProfile(null);
  };

  const loginAsTeam = (teamId, roomId) => {
    const data = { teamId, roomId, role: "team" };
    sessionStorage.setItem(TEAM_KEY, JSON.stringify(data));
    sessionStorage.removeItem(ADMIN_KEY);
    setRole("team");
    setProfile(data);
  };

  const logout = () => {
    sessionStorage.removeItem(ADMIN_KEY);
    sessionStorage.removeItem(TEAM_KEY);
    setRole(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, role, profile, loading: false, loginAsAdmin, loginAsTeam, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
