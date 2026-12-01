import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { router } from "expo-router";
import { ClipboardList, Compass, GraduationCap, type LucideIcon } from "lucide-react-native";
import { AccessibilityInfo, FlatList, Platform, Pressable, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Page, PrimaryButton, palette } from "@/components/internlink-ui";

type Slide = { key: string; icon: LucideIcon; title: string; description: string };

const SLIDES: Slide[] = [
  {
    key: "students",
    icon: GraduationCap,
    title: "Built for students",
    description: "Discover opportunities matched to your course, skills, schedule, and goals.",
  },
  {
    key: "discover",
    icon: Compass,
    title: "Find the right fit",
    description: "Search and filter internships by field, then save the ones you like for later.",
  },
  {
    key: "track",
    icon: ClipboardList,
    title: "Apply and track",
    description: "Apply in a few taps and follow each application from submitted to offer.",
  },
];

const AUTO_ADVANCE_MS = 4000;

export default function OnboardingScreen() {
  const listRef = useRef<ComponentRef<typeof FlatList<Slide>>>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [screenReader, setScreenReader] = useState(false);

  // Auto-advancing content is hard to follow with a screen reader, so don't auto-advance then.
  // Only checked on iOS/Android: react-native-web always reports a screen reader as on.
  useEffect(() => {
    if (Platform.OS === "web") return;
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader).catch(() => {});
    const listener = AccessibilityInfo.addEventListener("screenReaderChanged", setScreenReader);
    return () => listener.remove();
  }, []);

  const goTo = useCallback((next: number) => {
    listRef.current?.scrollToOffset({ offset: next * width, animated: true });
    setIndex(next);
  }, [width]);

  // Move to the next slide every few seconds, looping back to the first. The timer
  // restarts whenever the slide changes, so a swipe gives the full delay again.
  useEffect(() => {
    if (!width || dragging || screenReader) return;
    const timer = setTimeout(() => goTo((index + 1) % SLIDES.length), AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [index, width, dragging, screenReader, goTo]);

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!width) return;
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== index && next >= 0 && next < SLIDES.length) setIndex(next);
  }

  return (
    <Page scroll={false} contentStyle={{ justifyContent: "space-between", paddingTop: 70, paddingBottom: 42 }}>
      <View style={{ alignItems: "center", gap: 10 }}>
        <GraduationCap size={44} color={palette.navy} />
        <Text style={{ color: palette.navy, fontSize: 22, fontWeight: "900" }}>InternLink</Text>
      </View>

      <View style={{ gap: 16 }}>
        <View onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))} style={{ height: 300 }}>
          {width > 0 ? (
            <FlatList
              ref={listRef}
              data={SLIDES}
              keyExtractor={(slide) => slide.key}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={onScroll}
              onScrollBeginDrag={() => setDragging(true)}
              onScrollEndDrag={() => setDragging(false)}
              onMomentumScrollEnd={() => setDragging(false)}
              getItemLayout={(_data, itemIndex) => ({ length: width, offset: width * itemIndex, index: itemIndex })}
              renderItem={({ item }) => {
                const Icon = item.icon;
                return (
                  <View style={{ width, alignItems: "center", gap: 16, paddingHorizontal: 12 }}>
                    <View style={{ width: 190, height: 190, borderRadius: 24, backgroundColor: palette.pale, alignItems: "center", justifyContent: "center" }}>
                      <Icon size={76} color={palette.navy} />
                    </View>
                    <View style={{ alignItems: "center", gap: 7 }}>
                      <Text accessibilityRole="header" style={{ color: palette.ink, fontSize: 21, fontWeight: "800" }}>{item.title}</Text>
                      <Text style={{ color: palette.muted, fontSize: 13, lineHeight: 19, textAlign: "center" }}>{item.description}</Text>
                    </View>
                  </View>
                );
              }}
            />
          ) : null}
        </View>

        <View style={{ flexDirection: "row", gap: 7, justifyContent: "center" }}>
          {SLIDES.map((slide, dotIndex) => {
            const selected = dotIndex === index;
            return (
              <Pressable
                key={slide.key}
                accessibilityRole="button"
                accessibilityLabel={`Show slide ${dotIndex + 1} of ${SLIDES.length}`}
                accessibilityState={{ selected }}
                hitSlop={10}
                onPress={() => goTo(dotIndex)}
                style={{ width: selected ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: selected ? palette.navy : palette.border }}
              />
            );
          })}
        </View>
      </View>

      <PrimaryButton title="Get Started" onPress={() => router.replace("/login" as any)} />
    </Page>
  );
}
