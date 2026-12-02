import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Mail } from "lucide-react-native";
import { Linking, Text, TouchableOpacity, View } from "react-native";
import { CompanyAvatar, Heading, Page, PrimaryButton, StatusBadge, palette } from "@/components/internlink-ui";
import { fetchInternship, fetchStudentApplications, type Application } from "@/lib/internship-service";
import { getOrCreateConversation, messagingErrorMessage } from "@/lib/messaging";
import type { Internship } from "@/lib/sample-internships";

/**
 * Requirements/benefits as a list of strings. The app always saves lists, but a
 * posting edited in the Firebase console may hold plain text (or other values),
 * which must not crash the screen.
 */
function asTextList(value: unknown): string[] {
  const items = Array.isArray(value) ? value : typeof value === "string" ? value.split("\n") : [];
  return items
    .map((item) => (typeof item === "string" || typeof item === "number" ? String(item).trim() : ""))
    .filter(Boolean);
}

export default function InternshipDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [job, setJob] = useState<Internship | null>(null);
  const [error, setError] = useState("");
  // The student's own application to this internship, if they've applied.
  const [application, setApplication] = useState<Application | null>(null);
  const [contactError, setContactError] = useState("");
  const [openingChat, setOpeningChat] = useState(false);
  useEffect(() => {
    if (!id) return;
    fetchInternship(String(id))
      .then((item) => { if (item) setJob(item); else setError("This internship is no longer available."); })
      .catch(() => setError("Unable to load this internship."));
    fetchStudentApplications()
      .then((items) => setApplication(items.find((item) => item.jobId === String(id)) ?? null))
      .catch(() => {});
  }, [id]);
  const isSample = String(id || "").startsWith("sample-");

  async function messageEmployer() {
    if (!application || openingChat) return;
    setOpeningChat(true);
    setContactError("");
    try {
      const conversationId = await getOrCreateConversation(application);
      router.push({ pathname: "/conversation", params: { id: conversationId } } as any);
    } catch (failure) {
      setContactError(messagingErrorMessage(failure, "Unable to open the conversation. Check your connection and try again."));
    } finally {
      setOpeningChat(false);
    }
  }

  if (!job) return <Page><Heading title="Internship Details" back onBack={() => router.back()} /><Text style={{ color: palette.muted }}>{error || (id ? "Loading internship..." : "This internship is no longer available.")}</Text></Page>;

  return (
    <Page>
      <Heading title="Internship Details" back onBack={() => router.back()} />
      <View style={{ backgroundColor: palette.pale, borderRadius: 14, padding: 16, flexDirection: "row", gap: 12, alignItems: "center" }}>
        <CompanyAvatar name={job.company} size={48} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: palette.ink, fontWeight: "800", fontSize: 16 }}>{job.title}</Text>
          <Text style={{ color: palette.muted, fontSize: 12 }}>{job.company}</Text>
          <Text style={{ color: palette.muted, fontSize: 11 }}>⌖ {job.location}</Text>
          <Text style={{ color: palette.navy, fontSize: 11, fontWeight: "700" }}>{[job.allowance, job.duration].filter(Boolean).join(" • ")}</Text>
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ color: palette.ink, fontWeight: "800", fontSize: 16 }}>About the Role</Text>
        <Text style={{ color: palette.muted, fontSize: 13, lineHeight: 20 }}>{job.description}</Text>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ color: palette.ink, fontWeight: "800", fontSize: 16 }}>Requirements</Text>
        {asTextList(job.requirements).map((item, index) => <Text key={index} style={{ color: palette.muted, fontSize: 13, lineHeight: 19 }}>• {item}</Text>)}
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ color: palette.ink, fontWeight: "800", fontSize: 16 }}>{"What you'll gain"}</Text>
        {asTextList(job.benefits).map((item, index) => <View key={index} style={{ backgroundColor: palette.pale, padding: 11, borderRadius: 8 }}><Text style={{ color: palette.navy, fontSize: 12, fontWeight: "700" }}>{item}</Text></View>)}
      </View>
      {job.contactEmail || application ? (
        <View style={{ gap: 8 }}>
          <Text style={{ color: palette.ink, fontWeight: "800", fontSize: 16 }}>Contact the employer</Text>
          {job.contactEmail ? (
            <TouchableOpacity
              accessibilityRole="link"
              accessibilityLabel={`Email ${job.contactEmail}`}
              onPress={() => {
                Linking.openURL(`mailto:${job.contactEmail}?subject=${encodeURIComponent(`About: ${job.title}`)}`)
                  .catch(() => setContactError(`Email ${job.contactEmail} from your mail app.`));
              }}
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Mail size={17} color={palette.navy} />
              <Text style={{ color: palette.navy, fontWeight: "700", textDecorationLine: "underline" }}>{job.contactEmail}</Text>
            </TouchableOpacity>
          ) : null}
          {application ? (
            <PrimaryButton title={openingChat ? "Opening..." : "Message employer"} onPress={messageEmployer} disabled={openingChat} secondary />
          ) : (
            <Text style={{ color: palette.muted, fontSize: 12 }}>After you apply, you can also message the employer in the app.</Text>
          )}
          {contactError ? <Text style={{ color: palette.red, fontSize: 12 }}>{contactError}</Text> : null}
        </View>
      ) : null}
      {isSample ? <Text style={{ color: palette.muted, fontSize: 11 }}>This is a sample Figma listing. Applying is available on live employer postings.</Text> :
        application ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ color: palette.ink, fontWeight: "700" }}>You applied</Text>
            <StatusBadge status={application.status} audience="student" />
          </View>
        ) :
        job.isActive === false ? <Text style={{ color: palette.muted, fontSize: 12 }}>This internship is no longer accepting applications.</Text> :
        <PrimaryButton title="Apply Now" onPress={() => router.push({ pathname: "/apply", params: { id: job.id } } as any)} />}
    </Page>
  );
}
