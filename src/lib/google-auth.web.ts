import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, firebaseReady } from "../../backend/firebaseConfig.js";
import { GoogleSignInUnavailableError } from "./google-auth-messages";

/** Web: Firebase's Google popup. Works once Google is enabled in Firebase Authentication. */
export async function signInWithGoogle(): Promise<"signed-in" | "cancelled"> {
  if (!firebaseReady) throw new GoogleSignInUnavailableError("Login is currently unavailable. Please check your Firebase settings.");
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
    return "signed-in";
  } catch (error) {
    const code = (error as { code?: string } | null)?.code;
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return "cancelled";
    throw error;
  }
}
