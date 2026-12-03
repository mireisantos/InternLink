import { useEffect, useState } from "react";
import { currentUser } from "@/lib/internship-service";
import { isUnreadFor, subscribeConversations } from "@/lib/messaging";

/**
 * Live number of conversations with a message the signed-in user hasn't opened yet.
 * Drives the red dot on the Messages tab (students) and dashboard icon (employers).
 */
export function useUnreadMessageCount() {
  const [userId] = useState(() => currentUser()?.uid ?? null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!userId) return;
    return subscribeConversations(
      userId,
      (items) => setCount(items.filter((item) => isUnreadFor(item, userId)).length),
      () => setCount(0), // e.g. rules not published yet: show no dot rather than an error
    );
  }, [userId]);

  return count;
}
