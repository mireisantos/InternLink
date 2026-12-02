import Constants, { ExecutionEnvironment } from "expo-constants";
import { GoogleAuthProvider, signInWithCredential } from "firebase/auth";
import { auth, firebaseReady } from "../../backend/firebaseConfig.js";
import { GoogleSignInUnavailableError } from "./google-auth-messages";

/**
 * iOS/Android: native Google sign-in, then sign in to Firebase with Google's ID token.
 *
 * Needs a development build (not Expo Go), Google enabled in Firebase Authentication,
 * and EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env. See README → "Google sign-in".
 */
export async function signInWithGoogle(): Promise<"signed-in" | "cancelled"> {
  if (!firebaseReady) throw new GoogleSignInUnavailableError("Login is currently unavailable. Please check your Firebase settings.");
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    throw new GoogleSignInUnavailableError("Google sign-in doesn't work in Expo Go. It works in the installed app (a development or store build). Use email and password here.");
  }
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) {
    throw new GoogleSignInUnavailableError("Google sign-in isn't configured for this build yet. Use email and password for now.");
  }

  // Loaded only here, so Expo Go (which lacks this native module) never evaluates it.
  const { GoogleSignin, isSuccessResponse } = await import("@react-native-google-signin/google-signin");
  GoogleSignin.configure({
    webClientId,
    ...(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ? { iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID } : {}),
  });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) return "cancelled";
  const idToken = response.data.idToken;
  if (!idToken) throw new Error("Google didn't return an ID token.");
  await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
  return "signed-in";
}
