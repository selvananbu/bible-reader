# Seeing changes on your iPhone

Two ways, and they work side by side. Both use the free **Expo Go** app from the App Store, so there's no Apple developer account and no native build. Expo Go must support this app's Expo SDK (58); the App Store version supports the newest SDK.

## 1. Phone preview after each push (no laptop)

Every push to `main` that touches the app publishes its JavaScript to Expo's **preview** channel. It takes about 3–5 minutes. The website and the Android APK are not touched.

**One-time setup (all from a phone browser):**

1. Create a free account at expo.dev and sign in to Expo Go with it.
2. On expo.dev, create a project named `bible-reader` and copy its **Project ID**.
3. On expo.dev, go to Account settings → Access tokens, and create a token.
4. On GitHub, open the repo → Settings → Secrets and variables → Actions:
   - **Secrets** tab: add `EXPO_TOKEN` with the token.
   - **Variables** tab: add `EXPO_PROJECT_ID` with the Project ID.
5. Actions → "Phone preview (Expo Go)" → Run workflow.

**Opening it:** open the run, then scan the QR code in its summary with the iPhone camera, or tap the `exps://` link. It opens in Expo Go. The link always points at the newest preview, so after the first time, reopen the project from Expo Go's recent list. To pick up a new preview, close the app fully and reopen it.

## 2. Instant hot reload (Mac on)

On the Mac, in the repo folder:

```sh
npm install
npm run mobile:live
```

This builds the content, then starts the dev server with a tunnel. Scan the QR code with the iPhone camera to open it in Expo Go. From then on, every saved change shows on the phone within seconds. When Claude is linked to this folder through the Claude desktop app, Claude's edits reload on the phone the same way. The Mac must stay awake and online.

The first `--tunnel` run may ask to install `@expo/ngrok`; answer yes.
