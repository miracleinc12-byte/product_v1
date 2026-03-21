// Firebase configuration for the web app
const firebaseConfig = {
  apiKey: "AIzaSyDK3SG9ixSpUPrO1yIRxkz0vXWMOK3Ro4g",
  authDomain: "product-345fd.firebaseapp.com",
  projectId: "product-345fd",
  storageBucket: "product-345fd.firebasestorage.app",
  messagingSenderId: "53907132444",
  appId: "1:53907132444:web:59c282d658642009d3cfd9",
  measurementId: "G-THJNSHMGX3"
};

// Initialize Firebase (Compat mode for simple CDN usage)
if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
}

const db = (typeof firebase !== 'undefined') ? firebase.firestore() : null;

export { db, firebaseConfig };
