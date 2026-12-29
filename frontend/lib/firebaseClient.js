"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

export function getFirebaseAuth() {
  if (!isFirebaseConfigured || typeof window === "undefined") {
    return null;
  }
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return getAuth(app);
}

function createGoogleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

export async function signInWithFirebaseGoogle() {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase is not configured yet.");
  }
  const result = await signInWithPopup(auth, createGoogleProvider());
  return {
    user: result.user,
    isNewUser: Boolean(getAdditionalUserInfo(result)?.isNewUser),
  };
}

export async function signUpWithFirebaseEmail(name, email, password) {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase is not configured yet.");
  }
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = (name || "").trim();
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  return {
    user: cred.user,
    displayName: cleanName || cred.user.email?.split("@")[0] || "Patient User",
    isNewUser: true,
  };
}

export async function signInWithFirebaseEmail(email, password) {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase is not configured yet.");
  }
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return {
    user: cred.user,
    isNewUser: false,
  };
}

export async function signInWithFirebaseGoogleRedirect() {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase is not configured yet.");
  }
  await signInWithRedirect(auth, createGoogleProvider());
}

export async function checkFirebaseRedirectResult() {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  const result = await getRedirectResult(auth);
  if (!result?.user) return null;
  return {
    user: result.user,
    isNewUser: Boolean(getAdditionalUserInfo(result)?.isNewUser),
  };
}

export function createPhoneRecaptcha(containerId = "firebase-recaptcha-container") {
  const auth = getFirebaseAuth();
  if (!auth || typeof window === "undefined") return null;
  if (window._aushadhSetuRecaptchaVerifier) {
    try {
      window._aushadhSetuRecaptchaVerifier.clear();
    } catch {
      // Ignore cleanup issues
    }
  }
  const verifier = new RecaptchaVerifier(auth, containerId, {
    size: "invisible",
  });
  window._aushadhSetuRecaptchaVerifier = verifier;
  return verifier;
}

export async function sendFirebasePhoneOtp(phone10Digits, containerId = "firebase-recaptcha-container") {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase is not configured yet.");
  }
  const verifier = createPhoneRecaptcha(containerId);
  const fullNumber = phone10Digits.startsWith("+") ? phone10Digits : `+91${phone10Digits}`;
  return signInWithPhoneNumber(auth, fullNumber, verifier);
}

export async function signOutFirebase() {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export function subscribeFirebaseAuth(callback) {
  const auth = getFirebaseAuth();
  if (!auth) return () => {};
  return onAuthStateChanged(auth, callback);
}
