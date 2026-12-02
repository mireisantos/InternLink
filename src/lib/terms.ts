// Terms of Service / Privacy Policy links, shared by signup and Google profile setup.
export const termsUrl = process.env.EXPO_PUBLIC_TERMS_URL;
export const privacyUrl = process.env.EXPO_PUBLIC_PRIVACY_URL;

export const validUrl = (url?: string): url is string =>
  !!url && /^https:\/\//.test(url);

// Production builds stay blocked until real Terms/Privacy URLs are configured.
// In development (`npx expo start`), allow signup so the flow can be tested.
export const termsReady = (validUrl(termsUrl) && validUrl(privacyUrl)) || __DEV__;
