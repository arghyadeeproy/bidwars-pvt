import {
  collection, doc, setDoc, updateDoc, deleteDoc, addDoc,
  getDoc, getDocs, onSnapshot, serverTimestamp, query, orderBy, limit,
} from "firebase/firestore";
import { db } from "./config";

// ── Helpers ───────────────────────────────────────────────────────────────────
const roomRef  = (roomId) => doc(db, "rooms", roomId);
const teamRef  = (roomId, teamId) => doc(db, "rooms", roomId, "teams", teamId);
const stateRef = (roomId) => doc(db, "rooms", roomId, "auctionState", "current");
const configRef= (roomId) => doc(db, "rooms", roomId, "config", "settings");
const bidsCol  = (roomId) => collection(db, "rooms", roomId, "bids");
const teamsCol = (roomId) => collection(db, "rooms", roomId, "teams");
const playersCol = () => collection(db, "masterPlayers");
const playerRef  = (id) => doc(db, "masterPlayers", id);

// ════════════════════════════════════════════════════════════════════════════
// ROOMS
// ════════════════════════════════════════════════════════════════════════════
export async function createRoom(roomId, config) {
  // Create parent doc so it appears in collection queries
  await setDoc(roomRef(roomId), {
    id: roomId,
    createdAt: serverTimestamp(),
  });
  
  await setDoc(configRef(roomId), {
    ...config,
    status: "setup",
    createdAt: serverTimestamp(),
  });
  // Init blank auction state
  await setDoc(stateRef(roomId), {
    phase: "pre",
    currentPlayerIndex: 0,
    currentBid: 0,
    currentBiddingTeamId: null,
    isStarted: false,
    isPaused: false,
    isFinished: false,
    unsoldPhaseActive: false,
    unsoldCurrentIndex: 0,
    playerQueue: [],
    unsoldPool: [],
    soldPlayers: {},
    timerSeconds: 30,
    isTimerRunning: false,
    updatedAt: serverTimestamp(),
  });
}

export async function updateRoomConfig(roomId, updates) {
  await updateDoc(configRef(roomId), { ...updates, updatedAt: serverTimestamp() });
}

export async function deleteRoom(roomId) {
  await deleteDoc(configRef(roomId));
  await deleteDoc(stateRef(roomId));
}

export function subscribeRooms(callback) {
  // Rooms is a meta-collection; we query all config docs
  return onSnapshot(collection(db, "rooms"), async (snap) => {
    const rooms = await Promise.all(
      snap.docs.map(async (roomDoc) => {
        const cfgSnap = await getDoc(configRef(roomDoc.id));
        return cfgSnap.exists()
          ? { id: roomDoc.id, ...cfgSnap.data() }
          : null;
      })
    );
    callback(rooms.filter(Boolean));
  });
}

export async function getRoomsOnce() {
  const snap = await getDocs(collection(db, "rooms"));
  const rooms = await Promise.all(
    snap.docs.map(async (d) => {
      const cfg = await getDoc(configRef(d.id));
      return cfg.exists() ? { id: d.id, ...cfg.data() } : null;
    })
  );
  return rooms.filter(Boolean);
}

export function subscribeRoomConfig(roomId, callback) {
  return onSnapshot(configRef(roomId), (snap) => {
    if (snap.exists()) callback({ id: roomId, ...snap.data() });
  });
}

// ════════════════════════════════════════════════════════════════════════════
// MASTER PLAYERS
// ════════════════════════════════════════════════════════════════════════════
export async function addPlayer(playerData) {
  const ref = await addDoc(playersCol(), {
    ...playerData,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updatePlayer(playerId, updates) {
  await updateDoc(playerRef(playerId), { ...updates, updatedAt: serverTimestamp() });
}

export async function deletePlayer(playerId) {
  await deleteDoc(playerRef(playerId));
}

export async function deleteAllPlayers() {
  const snap = await getDocs(playersCol());
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
}

export function subscribeMasterPlayers(callback) {
  return onSnapshot(playersCol(), (snap) => {
    const players = {};
    snap.docs.forEach((d) => { players[d.id] = { id: d.id, ...d.data() }; });
    callback(players);
  });
}

export async function getMasterPlayersOnce() {
  const snap = await getDocs(playersCol());
  const players = {};
  snap.docs.forEach((d) => { players[d.id] = { id: d.id, ...d.data() }; });
  return players;
}

export async function seedMasterPlayers(playersArray) {
  await Promise.all(
    playersArray.map((p) =>
      setDoc(doc(db, "masterPlayers", p.id), {
        ...p,
        createdAt: serverTimestamp(),
      })
    )
  );
}

// ════════════════════════════════════════════════════════════════════════════
// AUCTION STATE
// ════════════════════════════════════════════════════════════════════════════
export async function updateAuctionState(roomId, updates) {
  await updateDoc(stateRef(roomId), { ...updates, updatedAt: serverTimestamp() });
}

export async function setAuctionState(roomId, state) {
  await setDoc(stateRef(roomId), { ...state, updatedAt: serverTimestamp() });
}

export function subscribeAuctionState(roomId, callback) {
  return onSnapshot(stateRef(roomId), (snap) => {
    if (snap.exists()) callback({ id: snap.id, ...snap.data() });
  });
}

export async function getAuctionStateOnce(roomId) {
  const snap = await getDoc(stateRef(roomId));
  return snap.exists() ? snap.data() : null;
}

// ════════════════════════════════════════════════════════════════════════════
// TEAMS (per room)
// ════════════════════════════════════════════════════════════════════════════
export async function createTeam(roomId, teamId, teamData) {
  await setDoc(teamRef(roomId, teamId), {
    ...teamData,
    players: [],
    purseLeft: teamData.defaultPurse || 70,
    captain: null,
    viceCaptain: null,
    penalties: [],
    createdAt: serverTimestamp(),
  });
}

export async function updateTeam(roomId, teamId, updates) {
  await updateDoc(teamRef(roomId, teamId), { ...updates, updatedAt: serverTimestamp() });
}

export async function deleteTeam(roomId, teamId) {
  await deleteDoc(teamRef(roomId, teamId));
}

export function subscribeTeams(roomId, callback) {
  return onSnapshot(teamsCol(roomId), (snap) => {
    const teams = {};
    snap.docs.forEach((d) => { teams[d.id] = { id: d.id, ...d.data() }; });
    callback(teams);
  });
}

export async function getTeamsOnce(roomId) {
  const snap = await getDocs(teamsCol(roomId));
  const teams = {};
  snap.docs.forEach((d) => { teams[d.id] = { id: d.id, ...d.data() }; });
  return teams;
}

// ════════════════════════════════════════════════════════════════════════════
// BID HISTORY
// ════════════════════════════════════════════════════════════════════════════
export async function logBidEvent(roomId, entry) {
  await addDoc(bidsCol(roomId), {
    ...entry,
    timestamp: serverTimestamp(),
  });
}

export function subscribeBidHistory(roomId, callback, maxEntries = 50) {
  const q = query(bidsCol(roomId), orderBy("timestamp", "desc"), limit(maxEntries));
  return onSnapshot(q, (snap) => {
    const bids = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(bids.reverse());
  });
}

export async function getBidHistoryOnce(roomId) {
  const q = query(bidsCol(roomId), orderBy("timestamp", "asc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function resetAuction(roomId) {
  // 1. Get all teams in this room and clear their players/purses
  const teamsSnap = await getDocs(teamsCol(roomId));
  await Promise.all(
    teamsSnap.docs.map((d) =>
      updateDoc(d.ref, {
        players: [],
        purseLeft: d.data().defaultPurse || 70,
        captain: null,
        viceCaptain: null,
        updatedAt: serverTimestamp(),
      })
    )
  );

  // 2. Reset the auction state doc
  await setDoc(stateRef(roomId), {
    phase: "pre",
    currentPlayerIndex: 0,
    currentBid: 0,
    currentBiddingTeamId: null,
    isStarted: false,
    isPaused: false,
    isFinished: false,
    unsoldPhaseActive: false,
    unsoldCurrentIndex: 0,
    playerQueue: [],
    unsoldPool: [],
    soldPlayers: {},
    timerSeconds: 30,
    isTimerRunning: false,
    updatedAt: serverTimestamp(),
  });

  // 3. Clear the bid history collection for this room
  const bidsSnap = await getDocs(bidsCol(roomId));
  await Promise.all(bidsSnap.docs.map((d) => deleteDoc(d.ref)));
}
