// src/store/authStore.js
import { create } from "zustand";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";

const useAuthStore = create((set) => ({
  user: null,
  role: null,
  loading: true,
  error: null,
  passwordChanged: null,

  /**
   * Sign in with email + password.
   * On success, fetches the Firestore user doc to populate role & passwordChanged.
   */
  login: async (identifier, password) => {
    if (!isFirebaseConfigured) {
      set({ error: "Firebase is not configured. Add your .env credentials." });
      return;
    }
    set({ loading: true, error: null });
    try {
      let loginEmail = identifier.trim();
      
      // If it doesn't look like an email, try looking up by username
      if (!loginEmail.includes("@")) {
        const q = query(collection(db, "users"), where("username", "==", loginEmail));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
          throw new Error("Invalid username or password.");
        }
        loginEmail = querySnapshot.docs[0].data().email;
      }

      const credential = await signInWithEmailAndPassword(auth, loginEmail, password);
      const userDoc = await getDoc(doc(db, "users", credential.user.uid));
      if (!userDoc.exists()) {
        throw new Error("User profile not found. Contact admin.");
      }
      const data = userDoc.data();
      if (!data.active) {
        await signOut(auth);
        throw new Error("Account deactivated. Contact admin.");
      }
      set({
        user: { uid: credential.user.uid, email: credential.user.email, ...data },
        role: data.role,
        passwordChanged: data.passwordChanged,
        loading: false,
        error: null,
      });
      return data;
    } catch (err) {
      let message = "Login failed. Please try again.";
      if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        message = "Invalid email or password.";
      } else if (err.message) {
        message = err.message;
      }
      set({ user: null, role: null, loading: false, error: message });
      throw new Error(message, { cause: err });
    }
  },

  /**
   * Sign out and reset store.
   */
  logout: async () => {
    if (!isFirebaseConfigured) return;
    set({ loading: true });
    try {
      await signOut(auth);
    } finally {
      set({ user: null, role: null, passwordChanged: null, loading: false, error: null });
    }
  },

  /**
   * Initialize the auth listener. Called once at app mount.
   */
  initAuth: () => {
    if (!isFirebaseConfigured) {
      set({ loading: false });
      return () => {}; // noop unsubscribe
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            set({
              user: { uid: firebaseUser.uid, email: firebaseUser.email, ...data },
              role: data.role,
              passwordChanged: data.passwordChanged,
              loading: false,
              error: null,
            });
          } else {
            set({ user: null, role: null, loading: false });
          }
        } catch {
          set({ user: null, role: null, loading: false });
        }
      } else {
        set({ user: null, role: null, passwordChanged: null, loading: false });
      }
    });
    return unsubscribe;
  },

  clearError: () => set({ error: null }),
}));

export default useAuthStore;
