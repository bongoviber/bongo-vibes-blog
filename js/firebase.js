// 1. Paste your Firebase web-app config below.
// 2. Replace ADMIN_UID with the UID of your admin account from Firebase Authentication.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";






      
export const firebaseConfig = {
  apiKey: "AIzaSyBZ2eL9aapP0xaMB84OGLzfg7g5Kd2n1Qk",
  authDomain: "bongo-vibes-blog.firebaseapp.com",
  projectId: "bongo-vibes-blog",
  storageBucket: "bongo-vibes-blog.firebasestorage.app",
  messagingSenderId: "416480285453",
  appId: "1:416480285453:web:46ea406cb35256aa4b1644"
};

// This UID is not a password. Authorization is enforced by Firebase Authentication and Firestore rules.
export const ADMIN_UID = "rjvTKRDCOZdEW5ks2p4aDrtJVzn1";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
