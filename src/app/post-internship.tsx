import { useRef, useState } from "react";
import { router } from "expo-router";
import { INTERNSHIP_CATEGORIES } from "@/constants/categories";
import { Text, TouchableOpacity, View } from "react-native";
import { postInternship } from "../../backend/internship-posting.js";
import { Field, Heading, Page, PrimaryButton, palette } from "@/components/internlink-ui";
import { useEmailVerified, VerifyEmailBanner } from "@/components/verify-email-banner";
import { currentUser } from "@/lib/internship-service";

export default function PostInternshipScreen() {
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [duration, setDuration] = useState("");
  const [allowance, setAllowance] = useState("");
  const [category, setCategory] = useState<string>(INTERNSHIP_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [benefits, setBenefits] = useState("");
  const [requiresResume, setRequiresResume] = useState(true);
  // Shown to students on the posting so they can follow up; defaults to the account email.
  const [contactEmail, setContactEmail] = useState(() => currentUser()?.email ?? "");
  const [emailVerified, setEmailVerified] = useEmailVerified();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const publishing = useRef(false);

  async function publish() {
    // A ref blocks a second tap immediately; `busy` only disables the button after a re-render.
    if (publishing.current) return;
    publishing.current = true;
    try {
      setBusy(true); setMessage("");
      await postInternship({
        title, company, location, duration, allowance, description, category,
        requirements: requirements.split("\n").map((item) => item.trim()).filter(Boolean),
        benefits: benefits.split("\n").map((item) => item.trim()).filter(Boolean),
        requiresResume,
        contactEmail,
      });
      router.dismissTo("/employer-dashboard" as any);
    } catch (error: any) { setMessage(error?.message || "Unable to publish this internship."); }
    finally {
      publishing.current = false;
      setBusy(false);
    }
  }

  return <Page>
    <Heading title="Post Internship" subtitle="Share an opportunity with students." back onBack={() => router.back()} />
    <VerifyEmailBanner verified={emailVerified} onVerified={() => setEmailVerified(true)} />
    <Text style={{ color: palette.ink, fontSize: 16, fontWeight: "800" }}>Job Posting Details</Text>
    <Field label="Internship Title" value={title} onChangeText={setTitle} placeholder="e.g. Software Engineering Intern" />
    <Field label="Company" value={company} onChangeText={setCompany} placeholder="Company name" />
    <Field label="Contact Email (shown to applicants)" value={contactEmail} onChangeText={setContactEmail} placeholder="hiring@company.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
    <Field label="Location" value={location} onChangeText={setLocation} placeholder="City • On-site / Hybrid / Remote" />
    <Field label="Duration" value={duration} onChangeText={setDuration} placeholder="e.g. 3 months" />
    <Field label="Allowance" value={allowance} onChangeText={setAllowance} placeholder="e.g. ₱8,000 / month" />
    <View style={{ gap: 7 }}>
      <Text style={{ color: palette.ink, fontSize: 13, fontWeight: "700" }}>Category</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
        {INTERNSHIP_CATEGORIES.map((option) => {
          const selected = category === option;
          return (
            <TouchableOpacity
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => setCategory(option)}
              style={{ paddingHorizontal: 13, paddingVertical: 8, borderRadius: 20, backgroundColor: selected ? palette.navy : palette.pale }}
            >
              <Text style={{ color: selected ? palette.white : palette.navy, fontSize: 12, fontWeight: "700" }}>{option}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
    <Field label="Description" value={description} onChangeText={setDescription} placeholder="Describe the internship role..." multiline />
    <Field label="Requirements (one per line)" value={requirements} onChangeText={setRequirements} placeholder={"Currently enrolled student\nBasic knowledge of the field"} multiline />
    <Field label="Benefits (one per line)" value={benefits} onChangeText={setBenefits} placeholder={"Mentorship\nHands-on experience"} multiline />
    <View style={{ backgroundColor: palette.pale, borderRadius: 12, padding: 13, gap: 10 }}>
      <Text style={{ color: palette.ink, fontWeight: "800" }}>Application Requirements</Text>
      <Text style={{ color: palette.muted, fontSize: 12 }}>Does this posting require a CV / Resume?</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[true, false].map((value) => <TouchableOpacity key={String(value)} onPress={() => setRequiresResume(value)} style={{ flex: 1, padding: 10, borderRadius: 8, backgroundColor: requiresResume === value ? palette.navy : palette.white }}>
          <Text style={{ color: requiresResume === value ? palette.white : palette.navy, textAlign: "center", fontWeight: "700", fontSize: 12 }}>{value ? "Required" : "Not required"}</Text>
        </TouchableOpacity>)}
      </View>
    </View>
    {message ? <Text style={{ color: palette.red, fontSize: 12 }}>{message}</Text> : null}
    <PrimaryButton title={busy ? "Publishing..." : "Publish Internship"} onPress={publish} disabled={busy || !emailVerified} />
  </Page>;
}
