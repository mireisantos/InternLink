/** Thrown when Google sign-in can't run in this build; the message explains why. */
export class GoogleSignInUnavailableError extends Error {}

/** User-facing text for a failed Google sign-in. */
export function googleSignInErrorMessage(error: unknown) {
  if (error instanceof GoogleSignInUnavailableError) return error.message;
  const code = String((error as { code?: string | number } | null)?.code ?? "");
  switch (code) {
    case "auth/operation-not-allowed":
      return "Google sign-in isn't enabled for this app yet. (Firebase console → Authentication → Sign-in method → Google.)";
    case "auth/account-exists-with-different-credential":
      return "An account with this email already exists. Log in with your email and password instead.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.";
    case "auth/unauthorized-domain":
      return "This website isn't allowed to use Google sign-in yet. Add it under Firebase → Authentication → Settings → Authorized domains.";
    case "auth/network-request-failed":
      return "Network error. Please check your internet connection.";
    case "DEVELOPER_ERROR":
    case "10":
      return "Google sign-in isn't set up for this build of the app (check the Google client IDs and SHA-1 fingerprint).";
    case "PLAY_SERVICES_NOT_AVAILABLE":
      return "Google Play services is needed for Google sign-in on this device.";
    default:
      return "Unable to sign in with Google. Please try again.";
  }
}
