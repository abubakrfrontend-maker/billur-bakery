// Firebase web config. These values are NOT secret: Firebase gives them to every browser on purpose,
// the protection is in firestore.rules.
//
// Set `firebaseConfig` to null to go back to the design-phase mode (all data in this browser, no server).
import type { FirebaseOptions } from "firebase/app";

export const PROJECT: FirebaseOptions = {
  apiKey: "AIzaSyBhqa77i_53kUoBeY9_v7tUoXqL6SaZq0M",
  authDomain: "uj-vision-kiyimdokon.firebaseapp.com",
  projectId: "uj-vision-kiyimdokon",
  storageBucket: "uj-vision-kiyimdokon.firebasestorage.app",
  messagingSenderId: "874718278871",
  appId: "1:874718278871:web:31cfb3bf1870355339ac92",
};

export const firebaseConfig: FirebaseOptions | null = PROJECT;
