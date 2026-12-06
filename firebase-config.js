// ============================================================
// Firebase config for the reviews system.
//
// Replace the values below with your own Firebase Web App config
// from https://console.firebase.google.com (Project Settings →
// General → Your apps → Config).
//
// With Firestore in test mode, you can get this working in ~2 min:
//   1. firebase.google.com → Add project → name it "cloudy-site"
//   2. Build → Firestore Database → Create database → start in test mode
//   3. Project settings → Add Web app → copy the config here
//   4. (Optional) Firestore → Rules — restrict writes in production
//
// Until you paste a real config, the reviews system falls back to
// browser localStorage (reviews only visible on your own machine).
// ============================================================

export const firebaseConfig = {
  // apiKey: "AIza...",
  // authDomain: "cloudy-site.firebaseapp.com",
  // projectId: "cloudy-site",
  // storageBucket: "cloudy-site.appspot.com",
  // messagingSenderId: "...",
  // appId: "..."
};

export const firebaseReady =
  !!firebaseConfig.apiKey &&
  !!firebaseConfig.projectId;
