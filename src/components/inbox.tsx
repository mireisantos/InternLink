import { useEffect, useState } from "react";
import { router } from "expo-router";
import { PencilLine } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";
import { CompanyAvatar, EmptyState, Heading, Page, palette } from "@/components/internlink-ui";
import { confirmAction } from "@/lib/confirm";
import { currentUser } from "@/lib/internship-service";
import {
  conversationTitle,
  deleteConversationForMe,
  formatMessageTime,
  isUnreadFor,
  isVisibleTo,
  messagingErrorMessage,
  subscribeConversations,
  type Conversation,
} from "@/lib/messaging";

const UNREAD_DOT = "#E5484D";
const UNREAD_BACKGROUND = "#EAF1FD";
const UNREAD_BORDER = "#B9CDEB";

/** Asks for confirmation, then deletes the conversation for the signed-in user only. */
export async function confirmDeleteConversation(conversationId: string) {
  const confirmed = await confirmAction({
    title: "Delete conversation?",
    message: "It will be removed from your messages. The other person keeps their copy, and new messages will appear here again.",
    confirmLabel: "Delete",
    destructive: true,
  });
  if (confirmed) await deleteConversationForMe(conversationId);
  return confirmed;
}

/**
 * The list of conversations, read live from Firestore. Used by the student
 * Messages tab and by the employer inbox (opened from the dashboard).
 */
export function Inbox({ showBack = false }: { showBack?: boolean }) {
  const [userId] = useState(() => currentUser()?.uid ?? null);
  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; items: Conversation[]; error?: string }>({ status: "loading", items: [] });
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (!userId) return;
    return subscribeConversations(
      userId,
      // Only list conversations with messages the user hasn't deleted for themselves.
      // (Conversations are created when someone opens a chat, before anything is sent.)
      (items) => setState({ status: "ready", items: items.filter((item) => isVisibleTo(item, userId)) }),
      (error) => setState((current) => ({
        ...current,
        status: "error",
        error: messagingErrorMessage(error, "Unable to load your messages. Check your connection and try again."),
      })),
    );
  }, [userId]);

  const newMessage = () => router.push("/new-message" as any);

  async function remove(conversationId: string) {
    setActionError("");
    try {
      await confirmDeleteConversation(conversationId);
    } catch (error) {
      setActionError(messagingErrorMessage(error, "Unable to delete the conversation. Check your connection and try again."));
    }
  }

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
      {actionError ? <Text style={{ color: palette.red, fontSize: 12 }}>{actionError}</Text> : null}

      {state.items.map((item) => {
        const title = conversationTitle(item, userId);
        const unread = isUnreadFor(item, userId);
        const preview = `${item.lastSenderId === userId ? "You: " : ""}${item.lastMessage}`;
        return (
          <TouchableOpacity
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`${title}${unread ? ", new message" : ""}. ${preview}`}
            accessibilityHint="Opens the conversation. Long press to delete it."
            accessibilityActions={[{ name: "delete", label: "Delete conversation" }]}
            onAccessibilityAction={(event) => { if (event.nativeEvent.actionName === "delete") remove(item.id); }}
            onPress={() => router.push({ pathname: "/conversation", params: { id: item.id } } as any)}
            onLongPress={() => remove(item.id)}
            delayLongPress={400}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              borderWidth: 1,
              borderRadius: 14,
              padding: 12,
              // Unopened conversations stand out; opened ones are plain.
              borderColor: unread ? UNREAD_BORDER : palette.border,
              backgroundColor: unread ? UNREAD_BACKGROUND : palette.white,
            }}
          >
            <CompanyAvatar name={title} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text numberOfLines={1} style={{ color: palette.ink, fontWeight: unread ? "900" : "700", fontSize: 14 }}>{title}</Text>
              {item.jobTitle ? <Text numberOfLines={1} style={{ color: palette.navy, fontSize: 11, fontWeight: "700" }}>{item.jobTitle}</Text> : null}
              <Text numberOfLines={1} style={{ color: unread ? palette.ink : palette.muted, fontSize: 12, fontWeight: unread ? "700" : "400" }}>{preview}</Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 6 }}>
              <Text style={{ color: unread ? palette.navy : palette.muted, fontSize: 10, fontWeight: unread ? "800" : "400" }}>{formatMessageTime(item.updatedAt)}</Text>
              {unread ? <View accessibilityElementsHidden importantForAccessibility="no" style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: UNREAD_DOT }} /> : null}
            </View>
          </TouchableOpacity>
        );
      })}

      {state.items.length > 0 ? (
        <Text style={{ color: palette.muted, fontSize: 11, textAlign: "center" }}>Tip: press and hold a conversation to delete it.</Text>
      ) : null}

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
