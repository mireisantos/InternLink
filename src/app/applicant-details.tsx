import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { doc, updateDoc } from "firebase/firestore";
import { Check } from "lucide-react-native";
import { ActivityIndicator, Linking, Text, TouchableOpacity, View } from "react-native";
import { db } from "../../backend/firebaseConfig.js";
import { Heading, Page, PrimaryButton, StatusBadge, palette } from "@/components/internlink-ui";
import { normalizeStatus, REVIEW_STATUSES, statusColors, statusLabel, type ApplicationStatus } from "@/lib/application-status";
import { fetchApplication, type Application } from "@/lib/internship-service";
import { getOrCreateConversation, messagingErrorMessage } from "@/lib/messaging";

export default function ApplicantDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Omit<Application, "id"> | null>(null);
  const [message, setMessage] = useState("Loading applicant...");
  const [updating, setUpdating] = useState<ApplicationStatus | null>(null);
  const [openingChat, setOpeningChat] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchApplication(String(id)).then((application) => {
      if (application) { setItem(application); setMessage(""); }
      else setMessage("Applicant not found.");
    }).catch(() => setMessage("Unable to load applicant."));
  }, [id]);

  const current = normalizeStatus(item?.status);

  async function updateStatus(next: ApplicationStatus) {
    if (!id || updating || next === current) return;
    setUpdating(next);
    setMessage("");
    try {
      await updateDoc(doc(db, "applications", String(id)), { status: next });
      setItem((existing) => existing ? { ...existing, status: next } : existing);
    } catch {
      setMessage("Unable to update the status. Check your connection and try again.");
    } finally {
      setUpdating(null);
    }
  }

  async function messageApplicant() {
    if (!id || !item || openingChat) return;
    setOpeningChat(true);
    setMessage("");
    try {
      const conversationId = await getOrCreateConversation({ id: String(id), ...item });
      router.push({ pathname: "/conversation", params: { id: conversationId } } as any);
    } catch (failure) {
      setMessage(messagingErrorMessage(failure, "Unable to open the conversation. Check your connection and try again."));
    } finally {
      setOpeningChat(false);
    }
  }

  const resumeUrl = String(item?.resumeUrl || "");
  const canOpenResume = /^https:\/\//i.test(resumeUrl);

  return <Page>
    <Heading title="Applicant Details" back onBack={() => router.back()} />
    {item ? <View style={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ color: palette.ink, fontSize: 18, fontWeight: "800" }}>{item.fullLegalName}</Text>
        {item.jobTitle ? <Text style={{ color: palette.navy, fontWeight: "700" }}>Applied for {item.jobTitle}</Text> : null}
        <Text style={{ color: palette.muted }}>{item.contactEmail}</Text>
        <Text style={{ color: palette.muted }}>{item.phoneNumber}</Text>
        <Text style={{ color: palette.muted }}>{[item.school, item.course].filter(Boolean).join(" • ")}</Text>
        {resumeUrl ? (
          canOpenResume ? (
            <TouchableOpacity
              accessibilityRole="link"
              onPress={() => { Linking.openURL(resumeUrl).catch(() => setMessage("This resume link could not be opened.")); }}
            >
              <Text style={{ color: palette.navy, fontWeight: "700", textDecorationLine: "underline" }}>Open resume</Text>
            </TouchableOpacity>
          ) : <Text style={{ color: palette.muted }}>Resume: {resumeUrl}</Text>
        ) : null}
      </View>

      {/* Same as "Message employer" on the student side: opens (or starts) the chat for this application. */}
      <PrimaryButton title={openingChat ? "Opening..." : "Message applicant"} onPress={messageApplicant} disabled={openingChat} secondary />

      <View style={{ gap: 8 }}>
        <Text style={{ color: palette.ink, fontWeight: "800" }}>Current status</Text>
        <StatusBadge status={current} />
      </View>

      <View style={{ gap: 10 }}>
        <Text style={{ color: palette.ink, fontWeight: "800" }}>Update application status</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {REVIEW_STATUSES.map((option) => {
            const selected = current === option;
            const busy = updating === option;
            const colors = statusColors(option);
            return (
              <TouchableOpacity
                key={option}
                accessibilityRole="button"
                accessibilityLabel={`Mark as ${statusLabel(option)}`}
                accessibilityState={{ selected, busy, disabled: Boolean(updating) }}
                disabled={Boolean(updating)}
                onPress={() => updateStatus(option)}
                style={{
                  flexBasis: "47%",
                  flexGrow: 1,
                  minHeight: 46,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  paddingHorizontal: 12,
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: colors.strong,
                  backgroundColor: selected ? colors.strong : colors.soft,
                  opacity: updating && !busy ? 0.6 : 1,
                }}
              >
                {busy ? <ActivityIndicator size="small" color={selected ? palette.white : colors.strong} /> : null}
                {selected && !busy ? <Check size={16} color={palette.white} /> : null}
                <Text style={{ color: selected ? palette.white : colors.strong, fontSize: 13, fontWeight: "800" }}>{statusLabel(option)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={{ color: palette.muted, fontSize: 11 }}>The applicant sees the new status on their Applications page.</Text>
      </View>
    </View> : <Text style={{ color: palette.muted }}>{message}</Text>}
    {message && item ? <Text style={{ color: palette.red, fontSize: 12 }}>{message}</Text> : null}
  </Page>;
}
