import { initializeApp } from "firebase/app";
import {
  browserPopupRedirectResolver,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  inMemoryPersistence,
  initializeAuth,
  linkWithPopup,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  Timestamp,
  where,
} from "firebase/firestore/lite";
import { type Draft, validDraft } from "../features/receipt";

const local = process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1";
if (local && !["localhost", "127.0.0.1"].includes(location.hostname)) {
  throw new Error("Emulators require a local page");
}
const projectId = local ? "demo-whohad" : process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const app = initializeApp({
  projectId,
  authDomain: local
    ? "demo-whohad.firebaseapp.com"
    : process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
  apiKey: local ? "demo-whohad" : process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
});
const auth = initializeAuth(app, { persistence: inMemoryPersistence });
const db = getFirestore(app);
if (local) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
const bills = collection(db, "bills");

export async function authenticate(email: string, password: string, create: boolean) {
  const login = create ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
  const { user } = await login(auth, email, password);
  return user;
}

const google = new GoogleAuthProvider().setCustomParameters({ prompt: "select_account" });

export async function googleSignIn() {
  const { user } = await signInWithPopup(auth, google, browserPopupRedirectResolver);
  return user;
}

export function redirectToGoogle() {
  return signInWithRedirect(auth, google, browserPopupRedirectResolver);
}

export async function googleReturn() {
  const result = await getRedirectResult(auth, browserPopupRedirectResolver);
  return result?.user;
}

export async function linkGoogle() {
  if (!auth.currentUser) throw new Error("Sign in before linking");
  await linkWithPopup(auth.currentUser, google, browserPopupRedirectResolver);
}

export function logout() {
  return signOut(auth);
}

export async function saveDraft(draft: Draft) {
  const ownerId = auth.currentUser?.uid;
  if (!ownerId) throw new Error("Sign in to save");
  await addDoc(bills, { ownerId, savedAt: serverTimestamp(), draft });
}

export async function loadHistory() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in to see history");
  const snapshot = await getDocs(query(bills, where("ownerId", "==", uid)));
  return snapshot.docs
    .flatMap((doc) => {
      const { ownerId, draft, savedAt } = doc.data();
      if (ownerId !== uid || !(savedAt instanceof Timestamp) || !validDraft(draft)) return [];
      return [{ id: doc.id, draft, date: savedAt.toDate() }];
    })
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}
