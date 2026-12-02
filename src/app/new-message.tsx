import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Search } from "lucide-react-native";
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from "react-native";
import { CompanyAvatar, EmptyState, Heading, Page, StatusBadge, palette } from "@/components/internlink-ui";
import {
  fetchCurrentProfile,
  fetchEmployerApplications,
  fetchStudentApplications,
  type Application,
} from "@/lib/internship-service";
import { getOrCreateConversation, messagingErrorMessage } from "@/lib/messaging";

type Role = "student" | "employer";

/** People you can message: the employers you applied to, or (for employers) your applicants. */
export default function NewMessageScreen() {
  const [role, setRole] = useState<Role | null>(null);
  const [contacts, setContacts] = useState<Application[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [search, setSearch] = useState("");
  const [opening, setOpening] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetchCurrentProfile()
      .then(async (profile) => {
        const nextRole: Role = profile?.role === "employer" ? "employer" : "student";
        const items = nextRole === "employer" ? await fetchEmployerApplications() : await fetchStudentApplications();
        if (!active) return;
        setRole(nextRole);
        setContacts(items);
        setStatus("ready");
      })
      .catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, []);

  const titleFor = (item: Application) => role === "employer" ? item.fullLegalName || "Applicant" : item.company || "Employer";
  const term = search.trim().toLowerCase();
  const visible = term
    ? contacts.filter((item) => `${titleFor(item)} ${item.jobTitle ?? ""}`.toLowerCase().includes(term))
    : contacts;

  async function open(item: Application) {
    if (opening) return;
    setOpening(item.id);
    setMessage("");
    try {
      const id = await getOrCreateConversation(item);
      // Replace this screen so "back" from the chat returns to the inbox.
      router.replace({ pathname: "/conversation", params: { id } } as any);
    } catch (error) {
      setMessage(messagingErrorMessage(error, "Unable to start this conversation. Check your connection and try again."));
      setOpening(null);
    }
  }

  return <Page>
    <Heading
      title="New Message"
      subtitle={role === "employer" ? "Message one of your applicants." : "Message an employer you applied to."}
      back
      onBack={() => router.back()}
    />

    <View style={{ height: 46, borderWidth: 1, borderColor: palette.border, borderRadius: 11, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Search size={18} color={palette.muted} />
      <TextInput
        value={search}
        onChangeText={setSearch}
        accessibilityLabel="Search people"
        placeholder={role === "employer" ? "Search applicants or roles..." : "Search companies or roles..."}
        placeholderTextColor={palette.muted}
        autoCapitalize="none"
        style={{ flex: 1, color: palette.ink, fontSize: 13 }}
      />
    </View>

    {status === "loading" ? <Text style={{ color: palette.muted }}>Loading contacts...</Text> : null}
    {status === "error" ? <Text style={{ color: palette.muted }}>Sign in to start a conversation.</Text> : null}
    {message ? <Text style={{ color: palette.red, fontSize: 12 }}>{message}</Text> : null}

    {visible.map((item) => (
      <TouchableOpacity
        key={item.id}
        accessibilityRole="button"
        accessibilityLabel={`Message ${titleFor(item)} about ${item.jobTitle || "this application"}`}
        disabled={Boolean(opening)}
        onPress={() => open(item)}
        style={{ flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: palette.border, borderRadius: 14, padding: 12, opacity: opening && opening !== item.id ? 0.6 : 1 }}
      >
        <CompanyAvatar name={titleFor(item)} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={1} style={{ color: palette.ink, fontWeight: "800" }}>{titleFor(item)}</Text>
          {item.jobTitle ? <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 12 }}>{item.jobTitle}</Text> : null}
          <StatusBadge status={item.status} audience={role ?? "student"} />
        </View>
        {opening === item.id ? <ActivityIndicator color={palette.navy} /> : null}
      </TouchableOpacity>
    ))}

    {status === "ready" && visible.length === 0 ? (
      term ? (
        <EmptyState title="No matches" description="Try a different name or role." />
      ) : (
        <EmptyState
          title="No one to message yet"
          description={role === "employer"
            ? "When students apply to your internships, you can message them here."
            : "Apply to an internship to message its employer."}
        />
      )
    ) : null}
  </Page>;
}
