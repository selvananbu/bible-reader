// Extends app.json. EXPO_BASE_URL lets the web preview of this app live under a sub-path,
// e.g. /bible-reader/app/ on GitHub Pages. Native builds ignore it.
// EXPO_PROJECT_ID (a GitHub repository variable) links the app to its Expo project, so phone
// previews can be published with EAS Update and opened in Expo Go. The runtime version follows the
// Expo SDK (exposdk:58.0.0), the only kind of runtime version Expo Go will open.
const projectId = process.env.EXPO_PROJECT_ID;

// One codebase, one store app per language. EXPO_PUBLIC_APP_VARIANT picks the app (src/variant.ts reads the same
// variable for what the app offers). The names and IDs for en/ta are WORKING VALUES: settle the brand before the
// first store upload, because Google Play and the App Store never let an app ID change after that.
const VARIANT = process.env.EXPO_PUBLIC_APP_VARIANT || 'all';
const APPS = {
  all: { name: 'The Bible', id: 'org.example.bible', scheme: 'bible' },
  en: { name: 'Firstlight Bible', id: 'app.firstlight.bible', scheme: 'firstlight' },
  ta: { name: 'வேதாகமம்', id: 'app.firstlight.tamil', scheme: 'firstlight-ta' },
};
const app = APPS[VARIANT] || APPS.all;

module.exports = ({ config }) => ({
  ...config,
  name: app.name,
  scheme: app.scheme,
  ios: { ...config.ios, bundleIdentifier: app.id },
  ...(projectId && {
    extra: { ...config.extra, eas: { ...config.extra?.eas, projectId } },
    updates: { ...config.updates, url: `https://u.expo.dev/${projectId}` },
    runtimeVersion: { policy: 'sdkVersion' },
  }),
  web: {
    ...config.web,
    output: 'single',
    favicon: './assets/favicon.png',
    name: app.name,
    shortName: 'Bible',
    themeColor: '#1F5FBF',
    backgroundColor: '#FFFFFF',
  },
  experiments: { ...config.experiments, baseUrl: process.env.EXPO_BASE_URL || '' },
  // CI sets the build number so each new APK installs over the last one.
  android: {
    ...config.android,
    package: app.id,
    versionCode: Number(process.env.ANDROID_VERSION_CODE) || config.android?.versionCode || 1,
  },
});
