import { collection, getDocs, deleteDoc, setDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";
import { PLAYER_TYPES } from "./squadValidator";

// Helper to delete all docs in a collection
async function deleteCollection(colRef) {
  const snap = await getDocs(colRef);
  const promises = snap.docs.map(d => deleteDoc(d.ref));
  await Promise.all(promises);
}

const FIRST_NAMES = ["Virat", "Rohit", "MS", "Jasprit", "Hardik", "Rishabh", "Shubman", "KL", "Suryakumar", "Ravindra", "David", "Steve", "Kane", "Jos", "Ben", "Trent", "Kagiso", "Rashid", "Glenn", "Pat"];
const LAST_NAMES = ["Kohli", "Sharma", "Dhoni", "Bumrah", "Pandya", "Pant", "Gill", "Rahul", "Yadav", "Jadeja", "Warner", "Smith", "Williamson", "Buttler", "Stokes", "Boult", "Rabada", "Khan", "Maxwell", "Cummins"];

function generatePlayers(count) {
  const players = [];
  for (let i = 1; i <= count; i++) {
    const fn = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const ln = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const type = PLAYER_TYPES[Math.floor(Math.random() * PLAYER_TYPES.length)];
    const isOverseas = Math.random() > 0.6; // 40% overseas
    
    players.push({
      id: `p${String(i).padStart(3, '0')}`,
      name: `${fn} ${ln} ${i}`,
      type,
      nationality: isOverseas ? "Overseas" : "India",
      isOverseas,
      basePrice: [0.5, 1.0, 1.5, 2.0][Math.floor(Math.random() * 4)],
      iplPerformancePoints: Math.floor(Math.random() * 800) + 200,
      recordHolderBonusPoints: Math.random() > 0.8 ? 50 : 0,
      imageUrl: `https://i.pravatar.cc/150?u=${i}`
    });
  }
  return players;
}

export async function eraseAndSeedAll(logCallback) {
  const log = (msg) => { console.log(msg); if(logCallback) logCallback(msg); };
  
  log("1. Starting Full Database Wipe...");

  // Delete Master Players
  await deleteCollection(collection(db, "masterPlayers"));
  log("Deleted old players.");

  // Delete Rooms and Subcollections
  const roomsSnap = await getDocs(collection(db, "rooms"));
  for (const rDoc of roomsSnap.docs) {
    const roomId = rDoc.id;
    await deleteCollection(collection(db, "rooms", roomId, "teams"));
    await deleteCollection(collection(db, "rooms", roomId, "bids"));
    await deleteDoc(doc(db, "rooms", roomId, "config", "settings"));
    await deleteDoc(doc(db, "rooms", roomId, "auctionState", "current"));
    await deleteDoc(doc(db, "rooms", roomId));
  }
  log("Deleted old rooms, teams, and bids.");

  // ---------------------------------------------------------
  
  log("2. Seeding 120 Players...");
  const players = generatePlayers(120);
  const playerPromises = players.map(p => 
    setDoc(doc(db, "masterPlayers", p.id), { ...p, createdAt: serverTimestamp() })
  );
  await Promise.all(playerPromises);
  log("Successfully seeded 120 players.");

  // ---------------------------------------------------------
  
  log("3. Seeding 3 Rooms...");
  for (let r = 1; r <= 3; r++) {
    const roomId = `room${r}`;
    
    // Parent doc
    await setDoc(doc(db, "rooms", roomId), { id: roomId, createdAt: serverTimestamp() });
    
    // Config
    await setDoc(doc(db, "rooms", roomId, "config", "settings"), {
      name: `SREY Room ${r}`,
      defaultPurse: 70,
      maxTeams: 10,
      penaltyMode: "hard",
      status: "setup",
      createdAt: serverTimestamp()
    });

    const playerQueueIds = players.map(p => p.id);

    // Auction State
    await setDoc(doc(db, "rooms", roomId, "auctionState", "current"), {
      phase: "main",
      currentPlayerIndex: 0,
      currentBid: players[0].basePrice,
      currentBiddingTeamId: null,
      isStarted: true,
      isPaused: false,
      isFinished: false,
      unsoldPhaseActive: false,
      unsoldCurrentIndex: 0,
      playerQueue: playerQueueIds,
      unsoldPool: [],
      soldPlayers: {},
      timerSeconds: 30,
      isTimerRunning: false,
      updatedAt: serverTimestamp()
    });

    log(`Created ${roomId}. Seeding 10 Teams for ${roomId}...`);
    
    // 10 Teams
    const teamPromises = [];
    const colors = ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff", "#ff8800", "#8800ff", "#00ff88", "#888888"];
    for (let t = 1; t <= 10; t++) {
      const teamId = `t${t}`;
      teamPromises.push(
        setDoc(doc(db, "rooms", roomId, "teams", teamId), {
          id: teamId,
          name: `Franchise ${t} (${roomId})`,
          shortName: `T${t}R${r}`,
          loginEmail: `team${t}@${roomId}.com`,
          loginPassword: `pass${t}`,
          primaryColor: colors[t-1],
          players: [],
          purseLeft: 70,
          defaultPurse: 70,
          captain: null,
          viceCaptain: null,
          penalties: [],
          createdAt: serverTimestamp()
        })
      );
    }
    await Promise.all(teamPromises);
  }

  log("✅ Complete! 3 Rooms, 30 Teams, and 120 Players seeded.");
}
