import { DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { AnimatedSplashOverlay } from "@/components/animated-icon";

SplashScreen.preventAutoHideAsync();

// The app is designed for light mode only (see "userInterfaceStyle" in app.json).
export default function RootLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <StatusBar style="dark" />
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="role-selection" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="internship-details" />
        <Stack.Screen name="apply" />
        <Stack.Screen name="application-details" />
        <Stack.Screen name="saved" />
        <Stack.Screen name="conversation" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="employer-dashboard" />
        <Stack.Screen name="post-internship" />
        <Stack.Screen name="applicants" />
        <Stack.Screen name="applicant-details" />
        <Stack.Screen name="employer-postings" />
        <Stack.Screen name="inbox" />
        <Stack.Screen name="new-message" />
        <Stack.Screen name="complete-profile" />
      </Stack>
    </ThemeProvider>
  );
}
