import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { statusColors, statusLabel } from "@/lib/application-status";

export const palette = {
  navy: "#082B5F",
  navyDark: "#06224D",
  ink: "#172B4D",
  muted: "#7889A3",
  border: "#D8E2F0",
  pale: "#E8F0FA",
  white: "#FFFFFF",
  green: "#198B62",
  amber: "#E59A00",
  red: "#CC4949",
  background: "#F8FAFD",
};

// Space kept between the focused input and the top of the keyboard.
const KEYBOARD_GAP = 24;

// Lets a Field tell its own Page when it gains or loses focus. Only the Page that
// holds the focused field reacts to the keyboard; screens underneath in the stack
// (or other tabs) stay mounted and must not scroll.
const PageFocusContext = createContext<{ onFieldFocus: () => void; onFieldBlur: () => void }>({
  onFieldFocus: () => {},
  onFieldBlur: () => {},
});

export function Page({
  children,
  scroll = true,
  contentStyle,
  backgroundColor = palette.white,
}: {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: ViewStyle;
  backgroundColor?: string;
}) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const keyboardTop = useRef<number | null>(null);
  const keyboardSize = useRef(0);
  const ownsFocus = useRef(false); // a Field on this page is focused
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Android apps are edge-to-edge, so the window no longer shrinks for the keyboard
  // (see docs.expo.dev/guides/keyboard-handling). Instead, add room for the keyboard
  // below the content and scroll the focused input up until it sits above it.
  const revealFocusedInput = useCallback(() => {
    const top = keyboardTop.current;
    const input = TextInput.State.currentlyFocusedInput();
    if (top === null || !input || !scrollRef.current) return;
    input.measureInWindow((_x, y, _width, height) => {
      const hiddenBy = y + height + KEYBOARD_GAP - top;
      if (hiddenBy > 0) {
        scrollRef.current?.scrollTo({ y: scrollY.current + hiddenBy, animated: true });
      }
    });
  }, []);

  useEffect(() => {
    if (!scroll) return;
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showListener = Keyboard.addListener(showEvent, (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      keyboardSize.current = event.endCoordinates.height;
      if (ownsFocus.current) setKeyboardHeight(event.endCoordinates.height);
    });
    const hideListener = Keyboard.addListener(hideEvent, () => {
      keyboardTop.current = null;
      keyboardSize.current = 0;
      setKeyboardHeight(0);
    });
    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, [scroll]);

  // Once the extra space for the keyboard has been laid out, bring the focused input into view.
  useEffect(() => {
    if (keyboardHeight > 0) revealFocusedInput();
  }, [keyboardHeight, revealFocusedInput]);

  const focusHandlers = useMemo(() => ({
    onFieldFocus: () => {
      ownsFocus.current = true;
      // Keyboard already open (moving between fields): make room and reveal right away.
      if (keyboardSize.current > 0) {
        setKeyboardHeight(keyboardSize.current);
        revealFocusedInput();
      }
    },
    onFieldBlur: () => { ownsFocus.current = false; },
  }), [revealFocusedInput]);

  return (
    <SafeAreaView style={[styles.page, { backgroundColor }]}>
      {scroll ? (
        <PageFocusContext.Provider value={focusHandlers}>
          <ScrollView
            ref={scrollRef}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(event) => { scrollY.current = event.nativeEvent.contentOffset.y; }}
            contentContainerStyle={[
              styles.content,
              contentStyle,
              keyboardHeight > 0 ? { paddingBottom: keyboardHeight + KEYBOARD_GAP } : null,
            ]}
          >
            {children}
          </ScrollView>
        </PageFocusContext.Provider>
      ) : (
        <View style={[styles.content, { flex: 1 }, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Heading({
  title,
  subtitle,
  back,
  onBack,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  onBack?: () => void;
}) {
  return (
    <View style={styles.heading}>
      {back ? (
        <TouchableOpacity onPress={onBack} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.headingTitle}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.primaryButton,
        secondary && styles.secondaryButton,
        disabled && { opacity: 0.55 },
      ]}
    >
      <Text style={[styles.primaryButtonText, secondary && styles.secondaryButtonText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

export function Field({
  label,
  style,
  multiline,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { label: string }) {
  const page = useContext(PageFocusContext);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? label}
        multiline={multiline}
        placeholderTextColor={palette.muted}
        onFocus={(event) => {
          onFocus?.(event);
          page.onFieldFocus();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          page.onFieldBlur();
        }}
        style={[styles.input, multiline && styles.multiline, style]}
      />
    </View>
  );
}

/** Colour-coded application status label. */
export function StatusBadge({ status, audience = "employer" }: { status: unknown; audience?: "employer" | "student" }) {
  const colors = statusColors(status);
  return (
    <View style={[styles.badge, { backgroundColor: colors.soft }]}>
      <Text style={[styles.badgeText, { color: colors.strong }]}>{statusLabel(status, audience)}</Text>
    </View>
  );
}

export function CompanyAvatar({ name, size = 42 }: { name?: string | null; size?: number }) {
  // Firestore data can be missing fields (e.g. a posting added by hand in the console);
  // a missing name must not crash the screen.
  const initial = (String(name ?? "").trim()[0] || "I").toUpperCase();
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={{ color: palette.white, fontSize: size * 0.45, fontWeight: "800" }}>
        {initial}
      </Text>
    </View>
  );
}

export function JobCard({
  title,
  company,
  location,
  allowance,
  onPress,
  right,
}: {
  title: string;
  company: string;
  location: string;
  allowance?: string;
  onPress: () => void;
  right?: ReactNode;
}) {
  return (
    <View style={styles.jobCard}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <CompanyAvatar name={company} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.jobTitle}>{title}</Text>
          <Text style={styles.company}>{company}</Text>
          <Text style={styles.meta}>{location}</Text>
          {allowance ? <Text style={styles.allowance}>{allowance}</Text> : null}
        </View>
      </TouchableOpacity>
      {right}
    </View>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.white },
  content: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 36, gap: 16 },
  heading: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 4 },
  headingTitle: { color: palette.ink, fontSize: 23, fontWeight: "800" },
  subtitle: { color: palette.muted, fontSize: 13, marginTop: 4, lineHeight: 19 },
  backButton: { width: 34, height: 34, justifyContent: "center" },
  backText: { color: palette.navy, fontSize: 34, lineHeight: 36 },
  primaryButton: {
    minHeight: 50, borderRadius: 10, backgroundColor: palette.navy,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 18,
  },
  primaryButtonText: { color: palette.white, fontSize: 15, fontWeight: "800" },
  secondaryButton: { backgroundColor: palette.pale, borderWidth: 1, borderColor: palette.border },
  secondaryButtonText: { color: palette.navy },
  field: { gap: 7 },
  label: { color: palette.ink, fontSize: 13, fontWeight: "700" },
  input: {
    minHeight: 46, borderWidth: 1, borderColor: palette.border, borderRadius: 9,
    paddingHorizontal: 13, paddingVertical: 11, color: palette.ink, fontSize: 14,
    backgroundColor: palette.white,
  },
  multiline: { minHeight: 104, textAlignVertical: "top" },
  avatar: { backgroundColor: palette.navy, alignItems: "center", justifyContent: "center" },
  jobCard: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 13,
    borderWidth: 1, borderColor: palette.border, borderRadius: 14, backgroundColor: palette.white,
  },
  jobTitle: { color: palette.ink, fontSize: 14, fontWeight: "800" },
  company: { color: palette.ink, fontSize: 12, fontWeight: "600" },
  meta: { color: palette.muted, fontSize: 11 },
  allowance: { color: palette.navy, fontSize: 11, fontWeight: "700" },
  badge: { alignSelf: "flex-start", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { fontSize: 11, fontWeight: "800" },
  empty: { alignItems: "center", paddingHorizontal: 22, paddingVertical: 34, gap: 9 },
  emptyTitle: { color: palette.ink, fontSize: 17, fontWeight: "800", textAlign: "center" },
  emptyDescription: { color: palette.muted, fontSize: 13, textAlign: "center", lineHeight: 19 },
});
