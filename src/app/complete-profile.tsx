import { useState } from "react";
import { useLocalSearchParams, type Href } from "expo-router";
import { signOut } from "firebase/auth";
import { BriefcaseBusiness, GraduationCap } from "lucide-react-native";
import { ActivityIndicator, Linking, Pressable, Text, TouchableOpacity, View } from "react-native";
import { auth } from "../../backend/firebaseConfig.js";
import { completeProfileForCurrentUser } from "../../backend/signup.js";
import { Field, Heading, Page, PrimaryButton, palette } from "@/components/internlink-ui";
import { currentUser } from "@/lib/internship-service";
import { resetTo } from "@/lib/session";
import { signupErrorMessage } from "@/lib/signup-validation";
import { privacyUrl, termsReady, termsUrl, validUrl } from "@/lib/terms";

type Role = "student" | "employer";

/** Tap handler that opens a Terms/Privacy link, or nothing if it isn't configured. */
function openDocument(url: string | undefined) {
  return validUrl(url) ? () => { Linking.openURL(url).catch(() => {}); } : undefined;
}

/**
 * Shown when someone is signed in but has no InternLink profile yet: a first-time
 * Google sign-in, or an email signup whose profile step didn't finish.
 */
export default function CompleteProfileScreen() {
  // Signup passes the account type the person already picked there.
  const { role: initialRole } = useLocalSearchParams<{ role?: string }>();
  const [fullName, setFullName] = useState(() => currentUser()?.displayName ?? "");
  const [role, setRole] = useState<Role>(initialRole === "employer" ? "employer" : "student");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const email = currentUser()?.email ?? "";

  async function submit() {
    if (busy) return;
    if (!fullName.trim()) { setMessage("Enter your full name."); return; }
    if (!termsReady) { setMessage("Registration isn't open yet. Please check back soon."); return; }
    if (!termsAccepted) { setMessage("Please read and accept the terms to continue."); return; }
    setBusy(true);
    setMessage("");
    try {
      await completeProfileForCurrentUser({ fullName, role, termsAccepted });
      resetTo((role === "employer" ? "/employer-dashboard" : "/home") as Href);
    } catch (error) {
      setMessage(signupErrorMessage(error));
      setBusy(false);
    }
  }

  async function cancel() {
    await signOut(auth).catch(() => {});
    resetTo("/" as Href);
  }

  return <Page>
    <Heading title="Finish setting up" subtitle={email ? `Signed in as ${email}` : "Tell us a little about yourself."} />

    <Field label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Your full name" autoCapitalize="words" />

    <View style={{ gap: 8 }}>
      <Text style={{ color: palette.ink, fontSize: 13, fontWeight: "700" }}>I am...</Text>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {([
          { value: "student", label: "A student", icon: GraduationCap },
          { value: "employer", label: "An employer", icon: BriefcaseBusiness },
        ] as const).map((option) => {
          const selected = role === option.value;
          const Icon = option.icon;
          return (
            <TouchableOpacity
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => setRole(option.value)}
              style={{ flex: 1, alignItems: "center", gap: 8, padding: 14, borderRadius: 12, borderWidth: 1.5, borderColor: selected ? palette.navy : palette.border, backgroundColor: selected ? palette.pale : palette.white }}
            >
              <Icon size={26} color={palette.navy} />
              <Text style={{ color: palette.navy, fontWeight: "800" }}>{option.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={{ color: palette.muted, fontSize: 11 }}>{"You can't change this later."}</Text>
    </View>

    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="I agree to the Terms and Privacy Policy"
        accessibilityState={{ checked: termsAccepted, disabled: !termsReady }}
        disabled={!termsReady}
        hitSlop={10}
        onPress={() => setTermsAccepted(!termsAccepted)}
        style={{ width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: palette.navy, backgroundColor: termsAccepted ? palette.navy : palette.white, alignItems: "center", justifyContent: "center" }}
      >
        {termsAccepted ? <Text style={{ color: palette.white, fontSize: 12, fontWeight: "900" }}>✓</Text> : null}
      </Pressable>
      <Text style={{ color: palette.ink, fontSize: 12, flex: 1 }}>
        I agree to the{" "}
        <Text style={{ color: palette.navy, fontWeight: "800" }} onPress={openDocument(termsUrl)}>Terms</Text>
        {" "}and{" "}
        <Text style={{ color: palette.navy, fontWeight: "800" }} onPress={openDocument(privacyUrl)}>Privacy Policy</Text>
      </Text>
    </View>

    {message ? <Text accessibilityRole="alert" style={{ color: palette.red, fontSize: 12 }}>{message}</Text> : null}
    {busy ? <ActivityIndicator color={palette.navy} /> : <PrimaryButton title="Continue" onPress={submit} />}
    <TouchableOpacity accessibilityRole="button" onPress={cancel} style={{ alignSelf: "center", padding: 8 }}>
      <Text style={{ color: palette.muted, fontWeight: "700" }}>Cancel and sign out</Text>
    </TouchableOpacity>
  </Page>;
}
