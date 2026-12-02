import { useEffect, useState } from "react";
import { MailCheck } from "lucide-react-native";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { refreshEmailVerified, resendVerificationEmail } from "../../backend/signup.js";
import { palette } from "@/components/internlink-ui";
import { currentUser } from "@/lib/internship-service";

/**
 * Whether the signed-in user's email is verified. Starts from the cached value and
 * re-checks with Firebase on mount, since users verify by tapping a link elsewhere.
 */
export function useEmailVerified() {
  const [verified, setVerified] = useState(() => currentUser()?.emailVerified ?? true);
  useEffect(() => {
    let active = true;
    refreshEmailVerified()
      .then((value) => { if (active && currentUser()) setVerified(value); })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return [verified, setVerified] as const;
}

/** Banner asking the user to verify their email, with resend and re-check actions. */
export function VerifyEmailBanner({
  verified,
  onVerified,
  reason = "Verify your email to post internships.",
}: {
  verified: boolean;
  onVerified: () => void;
  reason?: string;
}) {
  const [busy, setBusy] = useState<"resend" | "check" | null>(null);
  const [message, setMessage] = useState("");
  if (verified) return null;
  const email = currentUser()?.email ?? "your email address";

  async function resend() {
    setBusy("resend");
    setMessage("");
    try {
      await resendVerificationEmail();
      setMessage(`Verification email sent to ${email}. Check your inbox and spam folder.`);
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      setMessage(code === "auth/too-many-requests"
        ? "An email was sent recently. Please wait a few minutes before trying again."
        : "Unable to send the email. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  async function check() {
    setBusy("check");
    setMessage("");
    try {
      if (await refreshEmailVerified()) onVerified();
      else setMessage("Not verified yet. Open the link in the email we sent, then tap this again.");
    } catch {
      setMessage("Unable to check right now. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <View accessibilityRole="alert" style={{ backgroundColor: "#FFF4DB", borderRadius: 12, padding: 14, gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <MailCheck size={18} color="#A15C07" />
        <Text style={{ color: "#7A4505", fontWeight: "800", flex: 1 }}>{reason}</Text>
      </View>
      <Text style={{ color: "#7A4505", fontSize: 12, lineHeight: 18 }}>We sent a verification link to {email}.</Text>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <TouchableOpacity accessibilityRole="button" disabled={Boolean(busy)} onPress={resend} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: "#A15C07" }}>
          {busy === "resend" ? <ActivityIndicator size="small" color="#A15C07" /> : <Text style={{ color: "#A15C07", fontWeight: "800", fontSize: 12 }}>Resend email</Text>}
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" disabled={Boolean(busy)} onPress={check} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: "#A15C07" }}>
          {busy === "check" ? <ActivityIndicator size="small" color={palette.white} /> : <Text style={{ color: palette.white, fontWeight: "800", fontSize: 12 }}>{"I've verified"}</Text>}
        </TouchableOpacity>
      </View>
      {message ? <Text style={{ color: "#7A4505", fontSize: 12 }}>{message}</Text> : null}
    </View>
  );
}
