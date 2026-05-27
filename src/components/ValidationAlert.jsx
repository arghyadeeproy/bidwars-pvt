export default function ValidationAlert({ violations, onClose }) {
  if (!violations || violations.length === 0) return null;
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 9999,
      background: "rgba(0,0,0,0.75)", display: "flex",
      alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        background: "#1a0a0a", border: "2px solid #ff4d4d",
        borderRadius: 12, padding: "2rem", maxWidth: 400, width: "90%",
      }}>
        <h3 style={{ color: "#ff4d4d", margin: "0 0 1rem", fontSize: "1.1rem" }}>
          ⛔ Bid Blocked
        </h3>
        <ul style={{ margin: "0 0 1.5rem", paddingLeft: "1.2rem" }}>
          {violations.map((v, i) => (
            <li key={i} style={{ color: "#fff", fontSize: "0.9rem", marginBottom: "0.4rem" }}>{v}</li>
          ))}
        </ul>
        <button onClick={onClose} style={{
          background: "#ff4d4d", color: "#fff", border: "none",
          borderRadius: 8, padding: "0.6rem 1.5rem", cursor: "pointer",
          fontWeight: 700, fontSize: "0.9rem",
        }}>
          OK, Got It
        </button>
      </div>
    </div>
  );
}
