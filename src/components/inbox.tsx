import { useEffect, useState } from "react";
import { router } from "expo-router";
import { PencilLine } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";
import { CompanyAvatar, EmptyState, Heading, Page, palette } from "@/components/internlink-ui";
import { currentUser } from "@/lib/internship-service";
import { conversationTitle, formatMessageTime, messagingErrorMessage, subscribeConversations, type Conversation } from "@/lib/messaging";

/**
 * The list of conversations, read live from Firestore. Used by the student
 * Messages tab and by the employer inbox (opened from the dashboard).
 */
export function Inbox({ showBack = false }: { showBack?: boolean }) {
  const [userId] = useState(() => currentUser()?.uid ?? null);
  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; items: Conversation[]; error?: string }>({ status: "loading", items: [] });

  useEffect(() => {
    if (!userId) return;
    return subscribeConversations(
      userId,
      // Conversations are created when someone opens a chat, before anything is sent.
      // Only list ones with at least one message, so opening and backing out leaves no trace.
      (items) => setState({ status: "ready", items: items.filter((item) => item.lastMessage) }),
      (error) => setState((current) => ({
        ...current,
        status: "error",
        error: messagingErrorMessage(error, "Unable to load your messages. Check your connection and try again."),
      })),
    );
  }, [userId]);

  const newMessage = () => router.push("/new-message" as any);

  return (
    <Page>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Heading title="Messages" back={showBack} onBack={() => router.back()} />
        </View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="New message" hitSlop={10} onPress={newMessage}>
          <PencilLine size={21} color={palette.navy} />
        </TouchableOpacity>
      </View>

      {!userId ? <Text style={{ color: palette.muted }}>Sign in to view your messages.</Text> : null}
      {userId && state.status === "loading" ? <Text style={{ color: palette.muted }}>Loading conversations...</Text> : null}
      {state.status === "error" ? <Text style={{ color: palette.red, fontSize: 12 }}>{state.error}</Text> : null}

      {state.items.map((item) => {
        const title = conversationTitle(item, userId);
        const preview = item.lastMessage
          ? `${item.lastSenderId === userId ? "You: " : ""}${item.lastMessage}`
          : "No messages yet";
        return (
          <TouchableOpacity
            key={item.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/conversation", params: { id: item.id } } as any)}
            style={{ flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: palette.border, borderRadius: 14, padding: 12 }}
          >
            <CompanyAvatar name={title} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text numberOfLines={1} style={{ color: palette.ink, fontWeight: "800", fontSize: 14 }}>{title}</Text>
              {item.jobTitle ? <Text numberOfLines={1} style={{ color: palette.navy, fontSize: 11, fontWeight: "700" }}>{item.jobTitle}</Text> : null}
              <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 12 }}>{preview}</Text>
            </View>
            <Text style={{ color: palette.muted, fontSize: 10 }}>{formatMessageTime(item.updatedAt)}</Text>
          </TouchableOpacity>
        );
      })}

      {userId && state.status === "ready" && state.items.length === 0 ? (
        <EmptyState
          title="No messages yet"
          description="Start a conversation about one of your applications."
          action={(
            <TouchableOpacity accessibilityRole="button" onPress={newMessage}>
              <Text style={{ color: palette.navy, fontWeight: "800" }}>New message</Text>
            </TouchableOpacity>
          )}
        />
      ) : null}
    </Page>
  );
}
