import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, setDoc, getDocs, deleteDoc, writeBatch } from "firebase/firestore";
import fs from 'fs';
import path from 'path';
import { PLAYERS } from "./players_data.js";

// ─── LOAD ENV VARIABLES ──────────────────────────────────────────────────────
const envPath = path.resolve(process.cwd(), '.env');
if (!fs.existsSync(envPath)) {
  console.error("❌ Error: .env file not found in the root directory!");
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let value = match[2] ? match[2].trim() : "";
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
    env[match[1]] = value;
  }
});

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error("❌ Error: Firebase configuration in .env is incomplete!");
  process.exit(1);
}

console.log("🔌 Connecting to Firebase project:", firebaseConfig.projectId);
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const roomId = env.VITE_ROOM_ID || "room1";

async function seed() {
  try {
    console.log("🧹 Step 1: Wiping existing players in masterPlayers...");
    const masterPlayersCol = collection(db, "masterPlayers");
    const snap = await getDocs(masterPlayersCol);
    
    console.log(`🗑️  Found ${snap.size} players in database. Deleting...`);
    const deletePromises = snap.docs.map(d => deleteDoc(d.ref));
    await Promise.all(deletePromises);
    console.log("✅ Deletion of old players completed.");

    console.log(`🌱 Step 2: Seeding ${PLAYERS.length} players from the PDF...`);
    
    // We will write players in batches of 50 (Firestore batch limit is 500, but smaller is safer)
    const batchSize = 100;
    for (let i = 0; i < PLAYERS.length; i += batchSize) {
      const batch = writeBatch(db);
      const chunk = PLAYERS.slice(i, i + batchSize);
      
      chunk.forEach(p => {
        const playerRef = doc(db, "masterPlayers", p.id);
        batch.set(playerRef, {
          ...p,
          createdAt: new Date(), // Using local Date for node script
        });
      });
      
      await batch.commit();
      console.log(`🔹 Seeded players ${i + 1} to ${Math.min(i + batchSize, PLAYERS.length)}...`);
    }
    
    console.log("✅ Seeding of all 140 players completed successfully!");

    console.log(`🔄 Step 3: Resetting room '${roomId}' auction state...`);
    
    // Reset room state so the new player queue is loaded
    const stateRef = doc(db, "rooms", roomId, "auctionState", "current");
    const playerQueue = PLAYERS.map(p => p.id);
    
    await setDoc(stateRef, {
      phase: "pre",
      currentPlayerIndex: 0,
      currentBid: PLAYERS[0].basePrice,
      currentBiddingTeamId: null,
      isStarted: false,
      isPaused: false,
      isFinished: false,
      unsoldPhaseActive: false,
      unsoldCurrentIndex: 0,
      playerQueue: playerQueue,
      unsoldPool: [],
      soldPlayers: {},
      timerSeconds: 30,
      isTimerRunning: false,
      updatedAt: new Date(),
    });
    console.log(`✅ Auction state for room '${roomId}' has been reset with the new 140 player queue!`);
    
    console.log("\n💯 SUCCESS! Your BidWars auction is now seeded with the exact jumbled order from the PDF!");
    console.log("⭐ Priorities have been set to 'New S.No' sequentially (1 to 140).");
    console.log(`🏏 Go to your Admin Panel and click 'Start Auction' or refresh the dashboard to see the players!`);
  } catch (error) {
    console.error("❌ Seeding failed with error:", error);
  }
}

seed();
