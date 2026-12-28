import { initializeApp } from "firebase/app";
import {
  browserPopupRedirectResolver,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  getRedirectResult,
  GoogleAuthProvider,
  browserLocalPersistence,
  onAuthStateChanged,
  updateProfile,
  initializeAuth,
  linkWithPopup,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "firebase/auth";
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  query,
  runTransaction,
  setDoc,
  serverTimestamp,
  Timestamp,
  updateDoc,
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
const auth = initializeAuth(app, { persistence: browserLocalPersistence });
export function observeAccount(listener: (user: typeof auth.currentUser) => void) {
  return onAuthStateChanged(auth, listener);
}
export async function renameProfile(displayName: string) {
  if (!auth.currentUser) throw new Error("Sign in first");
  await updateProfile(auth.currentUser, { displayName });
}
const db = getFirestore(app);
if (local) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
const bills = collection(db, "bills");

export async function deleteAccount() {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in first");
  const existing = await getDocs(query(bills, where("ownerId", "==", user.uid), limit(1)));
  if (!existing.empty) return false;
  await deleteUser(user);
  return true;
}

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

export function newBillId() {
  return doc(bills).id;
}

export async function loadBill(id: string) {
  if (!/^[A-Za-z0-9]{20}$/.test(id)) throw new Error("Invalid bill");
  const bill = (await getDoc(doc(bills, id))).data();
  if (!bill || bill.ownerId !== auth.currentUser?.uid || !validDraft(bill.draft))
    throw new Error("Bill unavailable");
  return {
    id,
    draft: bill.draft,
    version: Number(bill.version ?? 0),
    shared: Boolean(bill.invitationId),
  };
}

export async function saveDraft(ownerId: string, id: string, version: number | null, draft: Draft) {
  const ref = doc(bills, id);
  if (auth.currentUser?.uid !== ownerId) throw new Error("Account changed");
  if (version === null) {
    await setDoc(ref, { ownerId, draft, version: 1, savedAt: serverTimestamp() });
    return 1;
  }
  return runTransaction(db, async (tx) => {
    if (auth.currentUser?.uid !== ownerId) throw new Error("Account changed");
    const current = (await tx.get(ref)).data();
    if ((current ? Number(current.version ?? 0) : null) !== version) return null;
    const next = (version ?? 0) + 1;
    tx.set(ref, { ownerId, draft, version: next, savedAt: serverTimestamp() }, { merge: true });
    return next;
  });
}

export async function deleteBill(id: string, version: number) {
  const ref = doc(bills, id);
  await runTransaction(db, async (tx) => {
    const bill = (await tx.get(ref)).data();
    if (!bill || Number(bill.version ?? 0) !== version) throw new Error("Bill changed");
    if (bill.invitationId) tx.update(invitationRef(bill.invitationId), { revoked: true });
    tx.delete(ref);
  });
}

export async function loadHistory() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in to see history");
  const snapshot = await getDocs(query(bills, where("ownerId", "==", uid)));
  return snapshot.docs
    .flatMap((doc) => {
      const { ownerId, draft, savedAt, invitationId, version = 0 } = doc.data();
      if (ownerId !== uid || !(savedAt instanceof Timestamp) || !validDraft(draft)) return [];
      return [
        {
          id: doc.id,
          draft,
          date: savedAt.toDate(),
          shared: Boolean(invitationId),
          version: Number(version),
        },
      ];
    })
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

function invitationRef(id: string) {
  if (!/^[a-zA-Z0-9]{20}$/.test(id)) throw new Error("Invalid invitation");
  return doc(db, "invitations", id);
}

export async function openInvitation(billId: string, version: number, renew = false) {
  const ref = doc(bills, billId);
  const invitation = doc(collection(db, "invitations"));
  const id = await runTransaction(db, async (transaction) => {
    const bill = (await transaction.get(ref)).data();
    if (!bill || !validDraft(bill.draft)) throw new Error("Invalid bill");
    if (Number(bill.version ?? 0) !== version) throw new Error("Bill changed");
    if (typeof bill.invitationId === "string") {
      if (!renew) return bill.invitationId;
      transaction.update(invitationRef(bill.invitationId), { revoked: true });
    }
    const { people, items, equal } = bill.draft;
    const servings: Record<string, string> = {};
    for (const item of items) {
      item.units.forEach((unit, index) => {
        if (!unit.participants.length && item.name.trim())
          servings[`s${unit.id}`] = `${item.name.trim()} ${index + 1}`;
      });
    }
    const {
      title = "",
      description = "",
      location = "",
      date = "",
      currency = "AUD",
      rate,
      receipt,
      count = "",
    } = bill.draft;
    transaction.set(invitation, {
      ownerId: bill.ownerId,
      version,
      draft: {
        title,
        description,
        location,
        date,
        currency,
        rate,
        receipt,
        count,
        people,
        equal,
        items: items.map(({ id, name, price, units }) => ({
          id,
          name,
          price,
          units: units.map(({ id, participants }) => ({ id, participants })),
        })),
      },
      people,
      servings: equal || !people.length ? {} : servings,
      claims: {},
      createdAt: serverTimestamp(),
      revoked: false,
    });
    transaction.update(ref, { invitationId: invitation.id });
    return invitation.id;
  });
  return readInvitation(id);
}

export async function readInvitation(id: string) {
  const data = (await getDoc(invitationRef(id))).data();
  if (
    !data ||
    (data.draft !== undefined && !validDraft(data.draft)) ||
    !(data.createdAt instanceof Timestamp) ||
    typeof data.revoked !== "boolean" ||
    !Array.isArray(data.people) ||
    !data.people.every((name: unknown) => typeof name === "string" && name.trim()) ||
    !data.servings ||
    !data.claims ||
    !Object.entries(data.servings).every(
      ([key, label]) => /^s\d+$/.test(key) && typeof label === "string",
    ) ||
    !Object.entries(data.claims).every(
      ([key, name]) => Object.hasOwn(data.servings, key) && data.people.includes(name),
    )
  )
    throw new Error("Invalid invitation");
  return {
    id,
    draft: data.draft as Draft | undefined,
    version: Number(data.version ?? 0),
    people: data.people as string[],
    servings: data.servings as Record<string, string>,
    claims: data.claims as Record<string, string>,
    revoked: data.revoked,
    expires: new Date(data.createdAt.toMillis() + 86400000),
  };
}

export function claimServing(id: string, key: string, name: string) {
  return updateDoc(invitationRef(id), { lastClaim: key, [`claims.${key}`]: name });
}

export function revokeInvitation(id: string) {
  return updateDoc(invitationRef(id), { revoked: true });
}
