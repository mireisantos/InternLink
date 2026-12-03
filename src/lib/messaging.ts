// Messaging between a student and the employer of an internship they applied to.
//
// Each conversation belongs to one application and uses that application's ID as
// its document ID, so there is at most one conversation per application and only
// that application's student and employer can be in it (see firestore.rules).
// Field names follow the earlier backend/messages.js draft on the dex/code branch.
import {
  arrayRemove,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../../backend/firebaseConfig.js";
import { currentUser, toMillis, type Application } from "./internship-service";

export const MAX_MESSAGE_LENGTH = 2000;

export type Conversation = {
  id: string;
  applicationId: string;
  participants: string[];
  studentId: string;
  employerId: string;
  studentName: string;
  employerName: string;
  jobTitle: string;
  lastMessage: string;
  lastSenderId: string;
  updatedAt: number; // milliseconds, 0 if not yet known
  /** Participants who haven't opened the latest message yet. */
  unreadBy: string[];
  /** When each participant last deleted the chat for themselves (milliseconds). */
  clearedAt: Record<string, number>;
};

export type ChatMessage = {
  id: string;
  senderId: string;
  text: string;
  sentAt: number; // milliseconds
};

function toConversation(id: string, data: Record<string, any>): Conversation {
  return {
    id,
    applicationId: String(data.applicationId ?? id),
    participants: Array.isArray(data.participants) ? data.participants : [],
    studentId: String(data.studentId ?? ""),
    employerId: String(data.employerId ?? ""),
    studentName: String(data.studentName ?? ""),
    employerName: String(data.employerName ?? ""),
    jobTitle: String(data.jobTitle ?? ""),
    lastMessage: String(data.lastMessage ?? ""),
    lastSenderId: String(data.lastSenderId ?? ""),
    updatedAt: toMillis(data.updatedAt),
    unreadBy: Array.isArray(data.unreadBy) ? data.unreadBy.filter((uid: unknown) => typeof uid === "string") : [],
    clearedAt: Object.fromEntries(
      Object.entries(data.clearedAt && typeof data.clearedAt === "object" ? data.clearedAt : {})
        .map(([uid, value]) => [uid, toMillis(value)]),
    ),
  };
}

/**
 * Whether the conversation shows in this user's inbox: it has at least one message,
 * and a message arrived after they last deleted it for themselves.
 */
export function isVisibleTo(conversation: Conversation, userId: string | null | undefined) {
  if (!userId || !conversation.lastMessage) return false;
  return conversation.updatedAt > (conversation.clearedAt[userId] ?? 0);
}

/** Whether this user has a new message in the conversation they haven't opened. */
export function isUnreadFor(conversation: Conversation, userId: string | null | undefined) {
  return Boolean(userId) && conversation.unreadBy.includes(String(userId)) && isVisibleTo(conversation, userId);
}

/** Messages this user should see: those sent after they last deleted the chat for themselves. */
export function visibleMessages(messages: ChatMessage[], conversation: Conversation | null, userId: string | null | undefined) {
  const clearedAt = (userId && conversation?.clearedAt[userId]) || 0;
  return clearedAt ? messages.filter((message) => message.sentAt > clearedAt) : messages;
}

/** Name of the other person in the conversation, from the viewer's side. */
export function conversationTitle(conversation: Pick<Conversation, "studentId" | "studentName" | "employerName">, viewerId: string | null | undefined) {
  return viewerId === conversation.studentId
    ? conversation.employerName || "Employer"
    : conversation.studentName || "Applicant";
}

/** Live list of the user's conversations, most recent first. */
export function subscribeConversations(userId: string, onData: (items: Conversation[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, "conversations"), where("participants", "array-contains", userId)),
    (snapshot) => {
      const items = snapshot.docs.map((item) => toConversation(item.id, item.data({ serverTimestamps: "estimate" })));
      onData(items.sort((a, b) => b.updatedAt - a.updatedAt));
    },
    onError,
  );
}

/** Live conversation details; `null` when it doesn't exist. */
export function subscribeConversation(id: string, onData: (item: Conversation | null) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(
    doc(db, "conversations", id),
    (snapshot) => onData(snapshot.exists() ? toConversation(snapshot.id, snapshot.data({ serverTimestamps: "estimate" })) : null),
    onError,
  );
}

/** Live messages in a conversation, oldest first. Messages being sent show up immediately. */
export function subscribeMessages(conversationId: string, onData: (items: ChatMessage[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, "conversations", conversationId, "messages"), orderBy("sentAt", "asc")),
    (snapshot) => onData(snapshot.docs.map((item) => {
      const data = item.data({ serverTimestamps: "estimate" });
      return { id: item.id, senderId: String(data.senderId ?? ""), text: String(data.text ?? ""), sentAt: toMillis(data.sentAt) || Date.now() };
    })),
    onError,
  );
}

/** Opens the conversation for an application, creating it the first time. Returns its ID. */
export async function getOrCreateConversation(application: Application): Promise<string> {
  const user = currentUser();
  if (!user) throw new Error("Please sign in to send messages.");
  if (!application.studentId || !application.employerId) throw new Error("This application can't be messaged.");
  if (user.uid !== application.studentId && user.uid !== application.employerId) {
    throw new Error("You can only message people about your own applications.");
  }

  const ref = doc(db, "conversations", application.id);
  await runTransaction(db, async (transaction) => {
    const existing = await transaction.get(ref);
    if (existing.exists()) return;
    transaction.set(ref, {
      applicationId: application.id,
      participants: [application.studentId, application.employerId],
      studentId: application.studentId,
      employerId: application.employerId,
      studentName: application.fullLegalName ?? "",
      employerName: application.company ?? "",
      jobTitle: application.jobTitle ?? "",
      lastMessage: "",
      lastSenderId: "",
      unreadBy: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  return application.id;
}

/**
 * Sends a message and updates the conversation preview in one atomic write. The other
 * participant is marked as having an unread message (the red dot on their Messages icon).
 */
export async function sendMessage(conversation: Pick<Conversation, "id" | "participants">, text: string) {
  const user = currentUser();
  if (!user) throw new Error("Please sign in to send messages.");
  const trimmed = text.trim();
  if (!trimmed) return;
  if (trimmed.length > MAX_MESSAGE_LENGTH) throw new Error("Messages can be up to 2,000 characters.");

  const conversationRef = doc(db, "conversations", conversation.id);
  const messageRef = doc(collection(conversationRef, "messages"));
  const batch = writeBatch(db);
  batch.set(messageRef, { senderId: user.uid, text: trimmed, sentAt: serverTimestamp() });
  batch.update(conversationRef, {
    lastMessage: trimmed.slice(0, 200),
    lastSenderId: user.uid,
    updatedAt: serverTimestamp(),
    unreadBy: conversation.participants.filter((uid) => uid !== user.uid),
  });
  await batch.commit();
}

/** Marks the conversation as opened by the signed-in user (clears their red dot). */
export async function markConversationRead(conversationId: string) {
  const user = currentUser();
  if (!user) return;
  await updateDoc(doc(db, "conversations", conversationId), { unreadBy: arrayRemove(user.uid) });
}

/**
 * Deletes the conversation for the signed-in user only: it leaves their inbox and
 * its history is hidden from them. The other person keeps their copy. If a new
 * message arrives later, the conversation comes back with just the new messages.
 */
export async function deleteConversationForMe(conversationId: string) {
  const user = currentUser();
  if (!user) throw new Error("Please sign in again.");
  await updateDoc(doc(db, "conversations", conversationId), {
    [`clearedAt.${user.uid}`]: serverTimestamp(),
    unreadBy: arrayRemove(user.uid),
  });
}

/**
 * User-facing text for a messaging failure. "permission-denied" almost always means the
 * conversations rules in firestore.rules haven't been published to Firebase yet.
 */
export function messagingErrorMessage(error: unknown, fallback: string) {
  const code = (error as { code?: string } | null)?.code;
  if (code === "permission-denied") {
    return __DEV__
      ? "Messaging is blocked by Firestore: publish the latest firestore.rules in the Firebase console (Firestore Database → Rules)."
      : "Messaging isn't available right now. Please try again later.";
  }
  return fallback;
}

/** "10:24 AM" for today, otherwise "Nov 27". */
export function formatMessageTime(millis: number) {
  if (!millis) return "";
  const date = new Date(millis);
  const now = new Date();
  return date.toDateString() === now.toDateString()
    ? date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : date.toLocaleDateString([], { month: "short", day: "numeric" });
}
