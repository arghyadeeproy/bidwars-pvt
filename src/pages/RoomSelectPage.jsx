import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getRoomsOnce } from "../firebase/firestore";
import "./RoomSelectPage.css";

export default function RoomSelectPage() {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRoomsOnce().then((r) => { setRooms(r); setLoading(false); });
  }, []);

  return (
    <div className="rs-page">
      <div className="rs-hex-bg" />
      <div className="rs-content">
        <div className="rs-header">
          <div className="rs-badge">SREY 2K26</div>
          <h1 className="rs-title">BID <span className="rs-accent">WARS</span></h1>
          <p className="rs-sub">Select your auction room to join</p>
        </div>

        {loading ? (
          <p className="rs-loading">Loading rooms…</p>
        ) : rooms.length === 0 ? (
          <p className="rs-empty">No active rooms. Please contact the organiser.</p>
        ) : (
          <div className="rs-rooms">
            {rooms.map((room) => (
              <div key={room.id} className="rs-room-card">
                <div className="rs-room-icon">🏟️</div>
                <div className="rs-room-info">
                  <div className="rs-room-name">{room.name}</div>
                  <div className="rs-room-meta">Max {room.maxTeams} teams · ₹{room.defaultPurse} Cr purse</div>
                </div>
                <button
                  className="rs-join-btn"
                  onClick={() => navigate(`/room/${room.id}/login`)}
                >
                  Enter →
                </button>
              </div>
            ))}
          </div>
        )}

        <a href="/admin/login" className="rs-admin-link">Admin? Login here</a>
      </div>
    </div>
  );
}
