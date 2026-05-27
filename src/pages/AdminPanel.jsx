import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "../firebase/auth";
import {
  getMasterPlayersOnce, addPlayer, updatePlayer, deletePlayer, seedMasterPlayers, deleteAllPlayers,
  getTeamsOnce, createTeam, deleteTeam, updateTeam,
  updateAuctionState, getAuctionStateOnce, getBidHistoryOnce, resetAuction,
} from "../firebase/firestore";
import { computeAllScores } from "../utils/scoreEngine";
import { validateFinalSquad } from "../utils/squadValidator";
import { computePenalties } from "../utils/penaltyEngine";
import { PLAYER_TYPES } from "../utils/squadValidator";
import { PLAYERS } from "../constants/players";
import { eraseAndSeedAll } from "../utils/seeder";
import { ROOM_ID } from "../context/AuctionContext";
import { useAuth } from "../context/AuthContext";
import ExportButton from "../components/ExportButton";
import "./AdminPanel.css";

const TABS = [
  { id: "players",  icon: "🏏", label: "Players" },
  { id: "teams",    icon: "👥", label: "Teams" },
  { id: "controls", icon: "⚙️", label: "Auction" },
  { id: "penalties",icon: "⚠️", label: "Penalties" },
  { id: "results",  icon: "📊", label: "Results" },
  { id: "danger",   icon: "☢️", label: "Danger Zone" },
];

function F({ label, children }) { return <div className="ap-field"><label className="ap-label">{label}</label>{children}</div>; }
function I(p) { return <input className="ap-input" {...p} />; }
function S({ children, ...p }) { return <select className="ap-select" {...p}>{children}</select>; }
function B({ v = "primary", children, ...p }) { return <button className={`ap-btn ap-btn-${v}`} {...p}>{children}</button>; }

/* ── PLAYERS ── */
function PlayersTab() {
  const E = { name: "", type: "Batter", nationality: "India", isOverseas: false, basePrice: 0.5, iplPerformancePoints: 0, recordHolderBonusPoints: 0, recordHolderBonusNote: "", imageUrl: "", auctionPriority: 99 };
  const [pl, setPl] = useState({});
  const [f, setF] = useState(E);
  const [eid, setEid] = useState(null);
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const load = () => getMasterPlayersOnce().then(setPl);
  useEffect(() => { load(); }, []);
  const save = async () => {
    if (!f.name) return setMsg("Name required.");
    const data = { ...f, isOverseas: f.nationality !== "India" };
    if (eid) { await updatePlayer(eid, data); setMsg("Updated."); }
    else { await addPlayer(data); setMsg("Added."); }
    setF(E); setEid(null); load();
  };
  const list = Object.values(pl).filter(p => p.name?.toLowerCase().includes(q.toLowerCase()));
  const totalCount = Object.keys(pl).length;
  return (
    <div className="ap-tab-content">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h2 className="ap-section-title" style={{ margin: 0 }}>Master Player Pool</h2>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {totalCount === 0 ? (
            <B v="secondary" onClick={async () => { setMsg("Seeding..."); await seedMasterPlayers(PLAYERS); setMsg("Seeded 100+ demo players!"); load(); }}>
              🌱 Seed Demo Players
            </B>
          ) : (
            <B v="danger" onClick={async () => { if (confirm("⚠️ WARNING: Are you sure you want to DELETE ALL PLAYERS from the master database? This cannot be undone.")) { setMsg("Deleting all..."); await deleteAllPlayers(); setMsg("All players deleted."); load(); } }}>
              🗑️ Delete All Players
            </B>
          )}
        </div>
      </div>
      <div className="ap-card">
        <h3 className="ap-card-title">{eid ? "Edit" : "Add"} Player</h3>
        <div className="ap-grid-3">
          <F label="Name"><I value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="Player Name" /></F>
          <F label="Type"><S value={f.type} onChange={e => setF({ ...f, type: e.target.value })}>{PLAYER_TYPES.map(t => <option key={t}>{t}</option>)}</S></F>
          <F label="Nationality"><I value={f.nationality} onChange={e => setF({ ...f, nationality: e.target.value, isOverseas: e.target.value !== "India" })} placeholder="India" /></F>
          <F label="Base (Cr)"><I type="number" step="0.05" value={f.basePrice} onChange={e => setF({ ...f, basePrice: +e.target.value })} /></F>
          <F label="IPL Pts"><I type="number" value={f.iplPerformancePoints} onChange={e => setF({ ...f, iplPerformancePoints: +e.target.value })} /></F>
          <F label="Rec. Bonus"><I type="number" value={f.recordHolderBonusPoints} onChange={e => setF({ ...f, recordHolderBonusPoints: +e.target.value })} /></F>
          <F label="Auction Priority" title="Lower number = comes earlier in auction (1 = first)"><I type="number" min={1} max={999} value={f.auctionPriority ?? 99} onChange={e => setF({ ...f, auctionPriority: +e.target.value })} title="Lower = earlier in auction" /></F>
          <F label="Image URL"><I value={f.imageUrl} onChange={e => setF({ ...f, imageUrl: e.target.value })} placeholder="https://..." /></F>
          {f.recordHolderBonusPoints > 0 && (
            <F label="Bonus Reason / Note" style={{ gridColumn: "span 2" }}>
              <I value={f.recordHolderBonusNote || ""} onChange={e => setF({ ...f, recordHolderBonusNote: e.target.value })} placeholder="Explain why the bonus is given..." />
            </F>
          )}
        </div>
        {msg && <p className="ap-msg">{msg}</p>}
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <B onClick={save}>{eid ? "💾 Update" : "+ Add"}</B>
          {eid && <B v="secondary" onClick={() => { setF(E); setEid(null); }}>Cancel</B>}
        </div>
      </div>
      <div className="ap-search-row">
        <I value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 Search…" style={{ maxWidth: 280 }} />
        <span className="ap-count">{list.length} players</span>
      </div>
      <div className="ap-table-wrap">
        <table className="ap-table">
          <thead><tr><th>Name</th><th>Type</th><th>Nat.</th><th>Base</th><th>IPL</th><th>Rec</th><th>Priority</th><th></th></tr></thead>
          <tbody>{list.map(p => (
            <tr key={p.id}>
              <td>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  {p.imageUrl && <img src={p.imageUrl} alt="" style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }} onError={e => e.target.style.display = "none"} />}
                  <div>
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    {p.recordHolderBonusPoints > 0 && p.recordHolderBonusNote && (
                      <div style={{ fontSize: "0.72rem", color: "#ce93d8", marginTop: "0.15rem" }}>
                        🎯 {p.recordHolderBonusNote}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td><span className="ap-type-badge">{p.type}</span></td>
              <td>{p.isOverseas ? "🌍" : "🇮🇳"}</td>
              <td>₹{p.basePrice}Cr</td>
              <td>{p.iplPerformancePoints}</td>
              <td>{p.recordHolderBonusPoints}</td>
              <td style={{ color: "#FFD700", fontWeight: 600 }}>{p.auctionPriority ?? 99}</td>
              <td style={{ display: "flex", gap: "0.3rem" }}>
                <B v="secondary" onClick={() => { setF(p); setEid(p.id); }}>Edit</B>
                <B v="danger" onClick={async () => { if (confirm("Delete?")) await deletePlayer(p.id).then(load); }}>Del</B>
              </td>
            </tr>
          ))}</tbody>
        </table>
        {!list.length && <p className="ap-empty">No players.</p>}
      </div>
    </div>
  );
}

/* ── TEAMS ── */
function TeamsTab() {
  const E = { name: "", shortName: "", loginEmail: "", loginPassword: "", primaryColor: "#004BA0" };
  const [teams, setTeams] = useState({});
  const [f, setF] = useState(E);
  const [eid, setEid] = useState(null);
  const [msg, setMsg] = useState("");
  const load = () => getTeamsOnce(ROOM_ID).then(setTeams);
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!f.name || !f.loginEmail || !f.loginPassword) return setMsg("Name, email and password required.");
    try {
      if (eid) {
        await updateTeam(ROOM_ID, eid, f);
        setMsg("Team updated successfully.");
      } else {
        const tid = `t_${Date.now()}`;
        await createTeam(ROOM_ID, tid, { ...f, id: tid, defaultPurse: 70, purseLeft: 70, players: [], captain: null, viceCaptain: null });
        setMsg("Team created successfully.");
      }
      setF(E); setEid(null); load();
    } catch (err) {
      setMsg("Error: " + err.message);
    }
  };

  return (
    <div className="ap-tab-content">
      <h2 className="ap-section-title">Teams</h2>
      <div className="ap-card">
        <h3 className="ap-card-title">{eid ? "Edit Team" : "Add Team"}</h3>
        <div className="ap-grid-3">
          <F label="Team Name"><I value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></F>
          <F label="Short (≤5)"><I value={f.shortName} maxLength={5} onChange={e => setF({ ...f, shortName: e.target.value.toUpperCase() })} /></F>
          <F label="Login Email"><I type="email" value={f.loginEmail} onChange={e => setF({ ...f, loginEmail: e.target.value })} /></F>
          <F label="Password"><I value={f.loginPassword} onChange={e => setF({ ...f, loginPassword: e.target.value })} /></F>
          <F label="Color"><I type="color" value={f.primaryColor} onChange={e => setF({ ...f, primaryColor: e.target.value })} style={{ width: 48, height: 36, padding: 2 }} /></F>
        </div>
        {msg && <p className="ap-msg">{msg}</p>}
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <B onClick={save}>{eid ? "💾 Update Team" : "+ Add Team"}</B>
          {eid && <B v="secondary" onClick={() => { setF(E); setEid(null); }}>Cancel</B>}
        </div>
      </div>
      <div className="ap-rooms-list">
        {Object.values(teams).map(t => (
          <div key={t.id} className="ap-room-card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <div style={{ width: 14, height: 14, borderRadius: "50%", background: t.primaryColor }} />
              <div>
                <div className="ap-room-name">{t.name} <span style={{ color: "#888" }}>({t.shortName})</span></div>
                <div className="ap-room-meta">
                  Email: <strong>{t.loginEmail}</strong> · Pwd: <code>{t.loginPassword}</code> · ₹{t.purseLeft ?? t.defaultPurse}Cr · {(t.players || []).length} players
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.3rem" }}>
              <B v="secondary" onClick={() => { setF(t); setEid(t.id); }}>Edit</B>
              <B v="danger" onClick={async () => { if (confirm("Delete?")) await deleteTeam(ROOM_ID, t.id).then(load); }}>Del</B>
            </div>
          </div>
        ))}
        {!Object.keys(teams).length && <p className="ap-empty">No teams yet.</p>}
      </div>
    </div>
  );
}

/* ── CONTROLS ── */
function ControlsTab() {
  const [as, setAs] = useState(null);
  const [pl, setPl] = useState({});
  const [msg, setMsg] = useState("");
  const load = async () => {
    const [s, p] = await Promise.all([getAuctionStateOnce(ROOM_ID), getMasterPlayersOnce()]);
    setAs(s); setPl(p);
  };
  useEffect(() => { load(); }, []);
  const wr = async (u) => { await updateAuctionState(ROOM_ID, u); load(); };
  const start = async () => {
    // Sort players by auctionPriority (lower = first), then alphabetically
    const sorted = Object.values(pl).sort((a, b) => {
      const pa = a.auctionPriority ?? 99;
      const pb = b.auctionPriority ?? 99;
      if (pa !== pb) return pa - pb;
      return (a.name || "").localeCompare(b.name || "");
    });
    const q = sorted.map(p => p.id);
    const first = pl[q[0]];
    await wr({ isStarted: true, isPaused: false, isFinished: false, phase: "main", playerQueue: q, currentPlayerIndex: 0, currentBid: first?.basePrice || 0.5, currentBiddingTeamId: null, unsoldPool: [], unsoldPhaseActive: false });
    setMsg(`Started! ${q.length} players in queue (sorted by priority).`);
  };
  const ph = as?.phase || "pre";
  return (
    <div className="ap-tab-content">
      <h2 className="ap-section-title">Auction Controls</h2>
      <div className="ap-status-bar">
        <span>Phase: <strong style={{ color: "#FFD700", textTransform: "uppercase" }}>{ph}</strong></span>
        <span>#{as?.currentPlayerIndex ?? 0}/{(as?.playerQueue || []).length}</span>
        <span>Bid: ₹{as?.currentBid ?? 0}Cr</span>
        <span>{as?.isPaused ? "⏸ Paused" : as?.isStarted ? "▶ Running" : "⏹ Stopped"}</span>
        <B v="secondary" onClick={load}>🔄</B>
      </div>
      {msg && <p className="ap-msg">{msg}</p>}
      <div className="ap-controls-grid">
        {ph === "pre" && <B onClick={start}>▶ Start Auction</B>}
        {ph === "main" && !as?.isPaused && <B v="secondary" onClick={() => wr({ isPaused: true })}>⏸ Pause</B>}
        {ph === "main" && as?.isPaused && <B onClick={() => wr({ isPaused: false })}>▶ Resume</B>}
        {ph === "main" && <B v="secondary" onClick={() => wr({
          unsoldPool: [...(as?.unsoldPool || []), (as?.playerQueue || [])[as?.currentPlayerIndex]].filter(Boolean),
          currentPlayerIndex: (as?.currentPlayerIndex || 0) + 1,
        })}>⏭ Skip</B>}
        {ph === "unsold" && <B v="secondary" onClick={async () => {
          const nextIdx = (as?.unsoldCurrentIndex || 0) + 1;
          const isFinished = nextIdx >= (as?.unsoldPool || []).length;
          const nextId = isFinished ? null : as?.unsoldPool[nextIdx];
          const nextPlayer = nextId ? pl[nextId] : null;
          await wr({
            unsoldCurrentIndex: nextIdx,
            unsoldCurrentBid: nextPlayer?.basePrice || 0.5,
            phase: isFinished ? "complete" : "unsold",
            isFinished,
          });
        }}>⏭ Skip Unsold</B>}
        {ph === "unsold_check" && <B onClick={() => wr({ phase: "unsold", unsoldPhaseActive: true, unsoldCurrentIndex: 0 })}>🔄 Unsold Round</B>}
        {["main", "unsold", "unsold_check"].includes(ph) && <B v="danger" onClick={() => wr({ phase: "complete", isFinished: true, unsoldPhaseActive: false })}>🏁 End</B>}
      </div>

      <div style={{ marginTop: "2rem", padding: "1.5rem", background: "rgba(0, 230, 118, 0.1)", border: "1px solid rgba(0, 230, 118, 0.3)", borderRadius: "12px", textAlign: "center" }}>
        <h3 style={{ color: "#00e676", marginBottom: "0.5rem" }}>Live Bidding Zone</h3>
        <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.7)", marginBottom: "1rem" }}>
          Go here to see the live player, use the + / - bid buttons, and officially sell players to teams.
        </p>
        <button
          onClick={() => window.open("/auction", "_blank")}
          style={{ padding: "0.8rem 1.5rem", background: "#00e676", color: "#000", fontWeight: "bold", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "1rem" }}
        >
          Enter Live Bidding Zone →
        </button>
      </div>

      {/* Unsold Players Pool Section */}
      {(as?.unsoldPool || []).length > 0 && (
        <div className="ap-card" style={{ marginTop: "1.5rem" }}>
          <h3 className="ap-card-title">Unsold Players Pool ({as.unsoldPool.length})</h3>
          <div className="ap-table-wrap">
            <table className="ap-table">
              <thead>
                <tr>
                  <th>Player Name</th>
                  <th>Role</th>
                  <th>Base Price</th>
                </tr>
              </thead>
              <tbody>
                {as.unsoldPool.map(pid => {
                  const p = pl[pid];
                  if (!p) return null;
                  return (
                    <tr key={pid}>
                      <td>{p.name}</td>
                      <td><span className="ap-type-badge">{p.type}</span></td>
                      <td>₹{p.basePrice}Cr</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}


      <div className="ap-card" style={{ marginTop: "1.5rem", border: "1px solid rgba(255, 77, 77, 0.3)", background: "rgba(255, 77, 77, 0.05)" }}>
        <h3 className="ap-card-title" style={{ color: "#ff4d4d" }}>Reset Current Auction</h3>
        <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.7)", marginBottom: "1rem" }}>
          This will wipe all bought players, reset all team purses back to 70 Cr, clear the bid history, and return the auction to the <strong>PRE-START (Setup)</strong> phase. You can then click "Start Auction" to load all your newly added players.
        </p>
        <B v="danger" onClick={async () => {
          if (confirm("⚠️ WARNING: Are you sure you want to RESET the auction? This will clear all purchases, purses, and bid history. This cannot be undone!")) {
            setMsg("Resetting...");
            await resetAuction(ROOM_ID);
            setMsg("Auction has been successfully reset. Ready to start!");
            load();
          }
        }}>
          🔄 Reset Auction State
        </B>
      </div>
    </div>
  );
}

/* ── PENALTIES ── */
function PenaltiesTab() {
  const [cfg, setCfg] = useState({ excessOverseas: 10, excessPlayers: 10, missingWicketKeeper: 50, missingBowlingOptions: 50, missingBattingOptions: 50 });
  const [msg, setMsg] = useState("");
  const save = async () => {
    await updateAuctionState(ROOM_ID, { penaltyConfig: cfg }); setMsg("Saved.");
  };
  return (
    <div className="ap-tab-content">
      <h2 className="ap-section-title">Penalty Config</h2>
      <div className="ap-card">
        <div className="ap-grid-2">
          {[["excessOverseas", "Excess Overseas (pts)"], ["excessPlayers", "Excess Players (pts)"],
          ["missingWicketKeeper", "Missing WK (pts)"], ["missingBowlingOptions", "Missing Bowling (pts)"],
          ["missingBattingOptions", "Missing Batting (pts)"]].map(([k, l]) => (
            <F key={k} label={l}><I type="number" value={cfg[k]} onChange={e => setCfg({ ...cfg, [k]: +e.target.value })} min={0} /></F>
          ))}
        </div>
        {msg && <p className="ap-msg">{msg}</p>}
        <B onClick={save}>💾 Save</B>
      </div>
    </div>
  );
}

/* ── RESULTS ── */
function ResultsTab() {
  const [scores, setScores] = useState([]);
  const [teams, setTeams]   = useState({});
  const [players, setPlayers] = useState({});
  const [bids, setBids]     = useState([]);
  const [loading, setLoading] = useState(false);
  const compute = async () => {
    setLoading(true);
    const [t, p, b] = await Promise.all([getTeamsOnce(ROOM_ID), getMasterPlayersOnce(), getBidHistoryOnce(ROOM_ID)]);
    setTeams(t); setPlayers(p); setBids(b);
    const pen = {};
    Object.values(t).forEach(team => {
      const { missing } = validateFinalSquad(team, p);
      pen[team.id] = computePenalties(team, { missing }, {}).total;
    });
    setScores(computeAllScores(t, p, pen)); setLoading(false);
  };
  const RC = ["#FFD700", "#C0C0C0", "#CD7F32"];
  return (
    <div className="ap-tab-content">
      <h2 className="ap-section-title">Results</h2>
      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
        <B onClick={compute} disabled={loading}>{loading ? "Computing…" : "🏆 Compute"}</B>
        {scores.length > 0 && <ExportButton scores={scores} teams={teams} allPlayers={players} bidHistory={bids} roomName={ROOM_ID} />}
      </div>
      <div className="ap-results-list">
        {scores.map((s, i) => (
          <div key={s.team.id} className="ap-result-row">
            <span className="ap-rank" style={{ color: RC[i] || "#fff" }}>#{i + 1}</span>
            <div style={{ flex: 1 }}>
              <div className="ap-result-name">{s.team.name}</div>
              <div className="ap-result-breakdown">IPL:{s.iplPoints} + Rec:{s.recordBonus} + Purse:{s.purseBonus} − Pen:{s.penaltyPoints}</div>
            </div>
            <div className="ap-result-total">{s.totalScore}pts</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── DANGER ZONE ── */
function DangerTab() {
  const [logs, setLogs] = useState([]);
  const [running, setRunning] = useState(false);

  const handleSeed = async () => {
    if (!confirm("⚠️ WARNING: This will DELETE ALL DATA in the Firebase Database and replace it with dummy data. Are you absolutely sure?")) return;
    setRunning(true);
    setLogs(["Starting wipe and seed process..."]);
    try {
      await eraseAndSeedAll((msg) => setLogs(prev => [...prev, msg]));
    } catch (err) {
      setLogs(prev => [...prev, `❌ ERROR: ${err.message}`]);
    }
    setRunning(false);
  };

  return (
    <div className="ap-tab-content">
      <h2 className="ap-section-title" style={{ color: "#ff4d4d" }}>Danger Zone</h2>
      <div className="ap-card" style={{ border: "1px solid rgba(255, 77, 77, 0.4)", background: "rgba(255, 77, 77, 0.05)" }}>
        <h3 className="ap-card-title" style={{ color: "#ff4d4d" }}>Full Database Reset</h3>
        <p style={{ color: "rgba(255,255,255,0.7)", marginBottom: "1rem", fontSize: "0.9rem" }}>
          This will wipe the entire database and re-seed it with dummy data for testing.
        </p>
        <B v="danger" onClick={handleSeed} disabled={running}>
          {running ? "Running..." : "☢️ Erase and Seed Database"}
        </B>

        {logs.length > 0 && (
          <div style={{ marginTop: "1rem", padding: "1rem", background: "#000", border: "1px solid #333", borderRadius: "8px", fontFamily: "monospace", fontSize: "0.8rem", color: "#00ff00", height: "150px", overflowY: "auto" }}>
            {logs.map((log, i) => <div key={i}>{log}</div>)}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── MAIN ── */
export default function AdminPanel() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("players");
  const { logout } = useAuth();

  const handleLogout = async () => { await logout(); navigate("/admin/login"); };

  return (
    <div className="ap-page">
      <div className="ap-sidebar">
        <div className="ap-sidebar-logo"><span>🏏</span><span>BID WARS</span><span className="ap-admin-badge">ADMIN</span></div>
        <nav className="ap-nav">
          {TABS.map(t => <button key={t.id} className={`ap-nav-item${tab === t.id ? " active" : ""}`} onClick={() => setTab(t.id)}><span>{t.icon}</span><span>{t.label}</span></button>)}
        </nav>
        <div className="ap-active-room"><span>Room:</span><strong>{ROOM_ID}</strong></div>
        <button className="ap-signout" onClick={handleLogout}>🚪 Sign Out</button>
      </div>
      <main className="ap-main">
        {tab === "players"  && <PlayersTab />}
        {tab === "teams"    && <TeamsTab />}
        {tab === "controls" && <ControlsTab />}
        {tab === "penalties"&& <PenaltiesTab />}
        {tab === "results"  && <ResultsTab />}
        {tab === "danger"   && <DangerTab />}
      </main>
    </div>
  );
}
