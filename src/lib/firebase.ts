import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  onIdTokenChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import type { AppRole } from '@/types/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

function getFirebaseApp(): FirebaseApp {
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return cachedApp;
}

export function getFirebaseAuth(): Auth {
  if (cachedAuth) return cachedAuth;
  cachedAuth = getAuth(getFirebaseApp());
  return cachedAuth;
}

export interface FirebaseClaimStatus {
  hasAuthenticatedClaim: boolean;
  appRoleClaim: AppRole | null;
}

export async function inspectUserClaims(
  user: User,
  forceRefresh = false
): Promise<FirebaseClaimStatus> {
  const tokenResult = await user.getIdTokenResult(forceRefresh);
  const claims = tokenResult.claims;
  const hasAuthenticatedClaim = claims['role'] === 'authenticated';
  const rawAppRole = claims['app_role'];
  const appRoleClaim: AppRole | null =
    rawAppRole === 'admin' || rawAppRole === 'reception' || rawAppRole === 'accountant'
      ? rawAppRole
      : null;

  return { hasAuthenticatedClaim, appRoleClaim };
}

export async function getCurrentFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  if (!isFirebaseConfigured) return null;
  const user = getFirebaseAuth().currentUser;
  if (!user) return null;
  return user.getIdToken(forceRefresh);
}

export async function loginWithEmail(
  email: string,
  password: string,
  rememberMe: boolean
): Promise<User> {
  const auth = getFirebaseAuth();
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  // Refresh once immediately so newly assigned Supabase role claims are guaranteed present
  await credential.user.getIdToken(true);
  return credential.user;
}

export async function logoutFirebase(): Promise<void> {
  if (!isFirebaseConfigured) return;
  await signOut(getFirebaseAuth());
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
}

export { onIdTokenChanged };
export type { User };
