import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider }    from "./context/AuthContext";
import { AuctionProvider } from "./context/AuctionContext";
import ProtectedRoute      from "./components/ProtectedRoute";
import Navbar              from "./components/Navbar";

// Pages
import LandingPage    from "./pages/LandingPage";
import AuctionPage    from "./pages/AuctionPage";
import TeamsPage      from "./pages/TeamsPage";
import ResultsPage    from "./pages/ResultsPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import AdminPanel     from "./pages/AdminPanel";
import TeamLoginPage  from "./pages/TeamLoginPage";
import TeamDashboard  from "./pages/TeamDashboard";

import "./styles/global.css";

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />

      {/* Team Login */}
      <Route path="/login" element={<TeamLoginPage />} />

      {/* Admin */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={
        <ProtectedRoute roles="admin" redirectTo="/admin/login">
          <AdminPanel />
        </ProtectedRoute>
      } />

      {/* Team Dashboard */}
      <Route path="/team" element={
        <ProtectedRoute roles={["admin", "team"]} redirectTo="/login">
          <TeamDashboard />
        </ProtectedRoute>
      } />

      {/* Auction (admin only) */}
      <Route path="/auction" element={
        <ProtectedRoute roles="admin" redirectTo="/admin/login">
          <Navbar />
          <AuctionPage />
        </ProtectedRoute>
      } />

      {/* Teams view */}
      <Route path="/teams" element={
        <ProtectedRoute roles={["admin", "team"]} redirectTo="/login">
          <Navbar />
          <TeamsPage />
        </ProtectedRoute>
      } />

      {/* Results */}
      <Route path="/results" element={
        <ProtectedRoute roles={["admin", "team"]} redirectTo="/login">
          <Navbar />
          <ResultsPage />
        </ProtectedRoute>
      } />

      {/* Legacy room-scoped routes → redirect to flat equivalents */}
      <Route path="/rooms"                     element={<Navigate to="/" replace />} />
      <Route path="/room/:roomId/login"        element={<Navigate to="/login" replace />} />
      <Route path="/room/:roomId/auction"      element={<Navigate to="/auction" replace />} />
      <Route path="/room/:roomId/teams"        element={<Navigate to="/teams" replace />} />
      <Route path="/room/:roomId/results"      element={<Navigate to="/results" replace />} />
      <Route path="/room/:roomId/team"         element={<Navigate to="/team" replace />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuctionProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuctionProvider>
    </AuthProvider>
  );
}
