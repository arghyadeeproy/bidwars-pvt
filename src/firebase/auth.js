import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "./config";

// ── Sign In ───────────────────────────────────────────────────────────────────
export async function signInAdmin(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const userDoc = await getDoc(doc(db, "users", cred.user.uid));
  if (!userDoc.exists() || userDoc.data().role !== "admin") {
    await firebaseSignOut(auth);
    throw new Error("Not authorized as admin.");
  }
  return cred.user;
}

export async function signInTeam(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

// ── Sign Out ──────────────────────────────────────────────────────────────────
export async function signOut() {
  await firebaseSignOut(auth);
}

// ── Create Admin Account (run once from Admin Panel) ─────────────────────────
export async function createAdminAccount(email, password, displayName) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await setDoc(doc(db, "users", cred.user.uid), {
    email,
    displayName,
    role: "admin",
    createdAt: new Date().toISOString(),
  });
  return cred.user;
}

// ── Create Team Account (called by Admin) ─────────────────────────────────────
export async function createTeamAccount(email, password, teamId, roomId, teamName) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await setDoc(doc(db, "users", cred.user.uid), {
    email,
    displayName: teamName,
    role: "team",
    teamId,
    roomId,
    createdAt: new Date().toISOString(),
  });
  return cred.user;
}

// ── Get Current User Profile ──────────────────────────────────────────────────
export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? { uid, ...snap.data() } : null;
}

// ── Auth State Listener ───────────────────────────────────────────────────────
export function onAuthStateChanged(callback) {
  return firebaseOnAuthStateChanged(auth, callback);
}
