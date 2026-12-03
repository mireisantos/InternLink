import { useEffect, useRef, useState, type ComponentRef } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Send, Trash2 } from "lucide-react-native";
import { ActivityIndicator, AppState, KeyboardAvoidingView, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { confirmDeleteConversation } from "@/components/inbox";
import { CompanyAvatar, Heading, Page, palette } from "@/components/internlink-ui";
import { currentUser } from "@/lib/internship-service";
import {
  conversationTitle,
  formatMessageTime,
  markConversationRead,
  MAX_MESSAGE_LENGTH,
  messagingErrorMessage,
  sendMessage,
  subscribeConversation,
  subscribeMessages,
  visibleMessages,
  type ChatMessage,
  type Conversation,
} from "@/lib/messaging";

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const conversationId = String(id || "");
  const [userId] = useState(() => currentUser()?.uid ?? null);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">(conversationId ? "loading" : "missing");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    if (!conversationId || !userId) return;
    const onError = (failure: Error) => {
      // A missing conversation also makes the messages listener fail; keep "isn't available" then.
      setStatus((current) => (current === "missing" ? current : "error"));
      setError(messagingErrorMessage(failure, "Unable to load this conversation. Check your connection and try again."));
    };
    const stopConversation = subscribeConversation(conversationId, (item) => {
      setConversation(item);
      setStatus(item ? "ready" : "missing");
    }, onError);
    const stopMessages = subscribeMessages(conversationId, setMessages, onError);
    return () => {
      stopConversation();
      stopMessages();
    };
  }, [conversationId, userId]);

  // While this chat is on screen (and the app is in the foreground), mark it as opened:
  // that clears the red dot. New messages arriving while it's open are marked too.
  const unreadForMe = Boolean(userId && conversation?.unreadBy.includes(userId));
  useEffect(() => {
    if (!unreadForMe) return;
    const markRead = () => {
      if (AppState.currentState === "active") markConversationRead(conversationId).catch(() => {});
    };
    markRead();
    const subscription = AppState.addEventListener("change", (state) => { if (state === "active") markRead(); });
    return () => subscription.remove();
  }, [unreadForMe, conversationId]);

  async function removeConversation() {
    setError("");
    try {
      if (await confirmDeleteConversation(conversationId)) router.back();
    } catch (failure) {
      setError(messagingErrorMessage(failure, "Unable to delete the conversation. Check your connection and try again."));
    }
  }

  async function send() {
    const text = draft.trim();
    // A ref blocks a quick second tap before `sending`/`draft` update, which would send the message twice.
    if (!text || sendingRef.current || !conversation) return;
    sendingRef.current = true;
    setSending(true);
    setError("");
    setDraft("");
    try {
      await sendMessage(conversation, text);
    } catch (failure) {
      setDraft(text); // keep what they typed so they can try again
      setError(messagingErrorMessage(failure, "Your message wasn't sent. Check your connection and try again."));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  const title = conversation ? conversationTitle(conversation, userId) : "Conversation";
  // If the user deleted this chat earlier, only show what was sent after that.
  const shown = visibleMessages(messages, conversation, userId);

  return (
    // Android apps are edge-to-edge, so the window doesn't resize for the keyboard;
    // "padding" on both platforms keeps the message box above it (Expo keyboard guide).
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Page scroll={false} contentStyle={{ flex: 1, paddingBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Heading title={title} subtitle={conversation?.jobTitle || undefined} back onBack={() => router.back()} />
          </View>
          {status === "ready" ? (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Delete conversation" hitSlop={10} onPress={removeConversation}>
              <Trash2 size={20} color={palette.red} />
            </TouchableOpacity>
          ) : null}
        </View>

        {status !== "ready" ? (
          <Text style={{ color: palette.muted }}>
            {!userId ? "Sign in to view this conversation."
              : status === "loading" ? "Loading conversation..."
              : status === "missing" ? "This conversation isn't available."
              : error}
          </Text>
        ) : (
          <>
            <ScrollView
              ref={listRef}
              style={{ flex: 1 }}
              contentContainerStyle={{ gap: 10, paddingVertical: 6 }}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
              // The keyboard shrinks the list; keep the newest message in view.
              onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
            >
              {shown.length === 0 ? (
                <View style={{ alignItems: "center", gap: 8, paddingVertical: 30 }}>
                  <CompanyAvatar name={title} size={56} />
                  <Text style={{ color: palette.ink, fontWeight: "800" }}>{title}</Text>
                  <Text style={{ color: palette.muted, fontSize: 12, textAlign: "center" }}>No messages yet. Say hello to start the conversation.</Text>
                </View>
              ) : null}
              {shown.map((item) => {
                const mine = item.senderId === userId;
                return (
                  <View key={item.id} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "82%", gap: 3 }}>
                    <View style={{ backgroundColor: mine ? palette.navy : palette.pale, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 13 }}>
                      <Text style={{ color: mine ? palette.white : palette.ink, fontSize: 13, lineHeight: 19 }}>{item.text}</Text>
                    </View>
                    <Text style={{ color: palette.muted, fontSize: 10, alignSelf: mine ? "flex-end" : "flex-start" }}>{formatMessageTime(item.sentAt)}</Text>
                  </View>
                );
              })}
            </ScrollView>

            {error ? <Text style={{ color: palette.red, fontSize: 12 }}>{error}</Text> : null}
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center", borderWidth: 1, borderColor: palette.border, borderRadius: 12, paddingLeft: 12, paddingRight: 6 }}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                accessibilityLabel="Message"
                placeholder="Write a message..."
                placeholderTextColor={palette.muted}
                multiline
                maxLength={MAX_MESSAGE_LENGTH}
                style={{ flex: 1, minHeight: 44, maxHeight: 120, paddingVertical: 10, color: palette.ink }}
              />
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Send message"
                accessibilityState={{ disabled: !draft.trim() || sending }}
                disabled={!draft.trim() || sending}
                onPress={send}
                style={{ padding: 8, opacity: !draft.trim() || sending ? 0.4 : 1 }}
              >
                {sending ? <ActivityIndicator size="small" color={palette.navy} /> : <Send size={19} color={palette.navy} />}
              </TouchableOpacity>
            </View>
          </>
        )}
      </Page>
    </KeyboardAvoidingView>
  );
}
