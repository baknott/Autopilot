import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getFirestore, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import type { CloudAdapter, CloudUser } from '../types';

// La configuration web de Firebase n'est PAS secrète : la protection des données repose sur les
// règles de sécurité Firestore (voir firestore.rules), pas sur le fait de cacher ces valeurs.
const firebaseConfig = {
  apiKey: 'AIzaSyDP_w3baaDBeaxzgjFc6S1G9ZUHhUlI8GY',
  authDomain: 'autopilot-51774.firebaseapp.com',
  projectId: 'autopilot-51774',
  storageBucket: 'autopilot-51774.firebasestorage.app',
  messagingSenderId: '274741973402',
  appId: '1:274741973402:web:a5ca05ca7b826f6f73ea23',
};

/** Adaptateur Firebase : connexion Google + document Firestore « users/{uid} ». */
export function createFirebaseAdapter(): CloudAdapter {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app), db = getFirestore(app);
  const user = (u: { uid: string; email: string | null; displayName: string | null } | null): CloudUser | null =>
    u ? { uid: u.uid, email: u.email, name: u.displayName } : null;
  return {
    onAuth: cb => onAuthStateChanged(auth, u => cb(user(u))),
    signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => signOut(auth),
    // lit le document, laisse fn() calculer la nouvelle version, puis l'écrit (transaction : pas d'écrasement)
    update: (uid, fn, by) => runTransaction(db, async tx => {
      const ref = doc(db, 'users', uid), snap = await tx.get(ref);
      const next = fn(snap.exists() ? (snap.data().data as string) : null);
      if (typeof next === 'string') tx.set(ref, { v: 2, data: next, by, updatedAt: serverTimestamp() });
    }),
    subscribe: (uid, cb, onErr) => onSnapshot(doc(db, 'users', uid), snap => {
      if (snap.metadata.hasPendingWrites) return;
      const d = snap.exists() ? snap.data() : null;
      cb(d ? (d.data as string) : null, d ? (d.by as string) : null);
    }, onErr),
  };
}
