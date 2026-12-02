# InternLink

InternLink is a React Native / Expo mobile application for connecting students with internship opportunities and helping employers publish opportunities and review applications.

## Technology

- Expo SDK 58
- React Native 0.88
- Expo Router
- TypeScript
- Firebase Authentication
- Cloud Firestore
- AsyncStorage for persistent Firebase Auth sessions

## Main screen flow

- Splash / brand intro
- Role selection
- Student onboarding
- Login and sign up
- Student tabs: Home, Explore, Applications, Messages, Profile
- Internship details and application form
- Saved internships, profile editing, settings, notifications
- Employer dashboard, internship posting, applicants, applicant details

See `IMPLEMENTATION_NOTES.md` for the current screen coverage, Firestore data model, and features that still need configuration.

## Local setup

1. Install dependencies with the Expo-compatible installer:

   ```cmd
   npx expo install
   ```

2. Copy `.env.example` to `.env` and fill in the six `EXPO_PUBLIC_FIREBASE_*` values from your Firebase web app configuration (Firebase console → Project settings → Your apps → Web app). Restart Expo with `npx expo start -c` after changing `.env`.
3. Set real HTTPS values for `EXPO_PUBLIC_TERMS_URL` and `EXPO_PUBLIC_PRIVACY_URL` before publishing. Signup works without them during development, but production builds block signup until both are set.
4. Publish `firestore.rules` to your Firebase project (Firestore Database → Rules → Publish, or `npx firebase-tools deploy --only firestore:rules --project <your-project-id>`). The app depends on these rules: Firebase's default rules block every request, and looser rules let users read or change each other's data.

## Email verification

New accounts receive a verification email after signup. Employers must verify their email before they can post internships; the app shows a banner with "Resend email" and "I've verified", and `firestore.rules` enforces it (`request.auth.token.email_verified`). Accounts created with Google are already verified.

## Google sign-in

Google sign-in uses Firebase's popup on web and `@react-native-google-signin/google-signin` on iOS/Android.

1. **Enable the provider:** Firebase console → Authentication → Sign-in method → Google → Enable. Without this, every Google sign-in fails with `auth/operation-not-allowed`.
2. **Web** works after step 1 (`localhost` is authorized by default; add your real domain under Authentication → Settings → Authorized domains).
3. **iOS/Android need a development or store build.** Native Google sign-in can't run in Expo Go, so the button explains that instead. Then:
   - Put the **Web client ID** (Google Cloud console → APIs & Services → Credentials, created by Firebase as "Web client") in `.env` as `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
   - **Android:** add the SHA-1 fingerprint of every signing key (debug, EAS, Play) in Firebase → Project settings → Your Android app. Get them with `npx eas-cli credentials`. A missing fingerprint causes `DEVELOPER_ERROR`.
   - **iOS:** create an iOS OAuth client, put its client ID in `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, and add the config plugin to `app.json` with its reversed client ID:

     ```json
     ["@react-native-google-signin/google-signin", { "iosUrlScheme": "com.googleusercontent.apps.YOUR_IOS_CLIENT_ID" }]
     ```

     The plugin isn't in `app.json` yet because it fails to build without a real `iosUrlScheme`.
   - Build with `npx eas-cli build --profile development`.
   - On iPhone the app only offers Google sign-in when the build includes the plugin above **and** `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` is set; otherwise it shows "not set up for iPhone" (Google's iOS SDK would crash the app without the URL scheme).

First-time Google users choose student or employer on the "Finish setting up" screen.

## Validation

```cmd
npx tsc --noEmit
npx expo lint
```

Start the development server only when you are ready to test:

```cmd
npx expo start
```

Do not commit `.env` or private credentials.
