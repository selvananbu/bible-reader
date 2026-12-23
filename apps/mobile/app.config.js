// Extends app.json. EXPO_BASE_URL lets the web preview of this app live under a sub-path,
// e.g. /bible-reader/app/ on GitHub Pages. Native builds ignore it.
// EXPO_PROJECT_ID (a GitHub repository variable) links the app to its Expo project, so phone
// previews can be published with EAS Update and opened in Expo Go. The runtime version follows the
// Expo SDK (exposdk:58.0.0), the only kind of runtime version Expo Go will open.
const projectId = process.env.EXPO_PROJECT_ID;

// One codebase, one store app per language. EXPO_PUBLIC_APP_VARIANT picks the app; every app's settings live in
// apps.json (package, home-screen name, languages, built-in Bibles). Packages follow app.dawnward.<language> and can
// never change after the first store upload.
const APPS = require('./apps.json');
const VARIANT = process.env.EXPO_PUBLIC_APP_VARIANT || 'all';
const entry = APPS[VARIANT] && VARIANT !== '_doc' ? APPS[VARIANT] : APPS.all;
// name = the short name under the home-screen icon ("Tamil Bible"); the store title is set in Play Console.
const app = { name: entry.launcherName, id: entry.package, scheme: entry.scheme };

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
