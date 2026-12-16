// Extends app.json. EXPO_BASE_URL lets the web preview of this app live under a sub-path,
// e.g. /bible-reader/app/ on GitHub Pages. Native builds ignore it.
module.exports = ({ config }) => ({
  ...config,
  web: {
    ...config.web,
    output: 'single',
    favicon: './assets/favicon.png',
    name: 'Bible',
    shortName: 'Bible',
    themeColor: '#1F5FBF',
    backgroundColor: '#FFFFFF',
  },
  experiments: { ...config.experiments, baseUrl: process.env.EXPO_BASE_URL || '' },
  // CI sets the build number so each new APK installs over the last one.
  android: {
    ...config.android,
    versionCode: Number(process.env.ANDROID_VERSION_CODE) || config.android?.versionCode || 1,
  },
});
