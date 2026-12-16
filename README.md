# Bible reader

A free Bible reader for iOS, Android and the web, in English and Tamil, with multiple versions and one-tap switching. **No ads, no purchases, no sign-in. Ever.**

## Architecture

There is no backend server. Bible text ships as static packs, built into the mobile app and served as static pages on the web. Settings, reading position and the daily verse all stay on the device.

| Path | What it is |
| --- | --- |
| `packages/core` | Shared TypeScript used by both apps: verse keys (`BBCCCVVV`), the 66-book catalogue with English and Tamil names, the reference parser ("jn 3 16", "யோவான் 3:16"), the daily verse picker, UI strings. Unit tested. |
| `apps/mobile` | React Native (Expo SDK 58) app for iOS and Android: reader, version sheet, book picker, settings, parallel view, daily verse **local** notifications. |
| `apps/web` | React (Next.js 16) **static export**: one HTML page per chapter per version (2,378 pages), indexable by search engines. Version switch, compare, themes, text size, typed references, verse of the day. |
| `tools/pipeline` | Python: source texts → aligned packs (SQLite with FTS5 search, plus compact JSON) and `manifest.json` with licence and attribution. Fails CI on misaligned verses. |
| `content/` | Version catalogue (`versions.json`) and source texts. |

### Verse actions and marks

Tap one or more verses to select them. The action bar offers highlight, bookmark, note (one verse), copy and share. Shared text has the reference, the verse text, the version, and the publisher's notice for licensed versions; on the web it also has a link to the verse. Marks are keyed by verse key, so a highlight made in KJV also shows in BSB and, later, Tamil. They are stored only on the device (`localStorage` on the web, AsyncStorage on mobile). Move them between devices with Export and Import on the My marks screen.

### Notifications without a server

The verse of the day is picked on the device from the date (`dailyVerseKey`), so the phone and the web show the same verse. The mobile app schedules **local** notifications for a rolling 30-day window, because iOS keeps at most 64 pending local notifications. It tops the window up each time the app opens. No push tokens and no sender. The web app shows the verse on the home page and does not send notifications.

## Getting started

Requires Node 22+ and Python 3.10+.

```bash
npm install
npm test               # core unit tests
npm run content        # build packs; copies them into apps/mobile and prepares web data

npm run web            # http://localhost:3000
npm run mobile         # Expo: press i (iOS) or a (Android)
```

### Try the mobile app on your phone

**No install (any phone):** open **https://selvananbu.github.io/bible-reader/app/**. CI exports the React Native app with React Native Web, so it's the same code and screens as the native app. Native notifications are the only feature missing there.

**Expo Go (quickest, no build):** install Expo Go from the App Store or Play Store, then on your computer:

```bash
npm install && npm run content
cd apps/mobile && npx expo start        # add --tunnel if phone and computer are on different networks
```

Scan the QR code: with the Camera app on iPhone, or from inside Expo Go on Android. The first load takes a minute because the Bible text is in the bundle.

**Installable Android app (no computer needed):** running the **Android APK** workflow by hand builds an APK on GitHub (about 8 minutes) and publishes it as the **[android-latest release](https://github.com/selvananbu/bible-reader/releases/tag/android-latest)**. Open that page on an Android phone, download the `.apk` and open it; Android asks once to allow installs from your browser. Builds are signed with a development key, for testing only, and each one installs over the last.

**Through Expo instead:** `cd apps/mobile && npx eas-cli@latest build -p android --profile preview`. Sign in with a free Expo account; the build runs in Expo's cloud and gives you a download link. iOS builds need an Apple Developer account.

Production web build: `npm run build -w @bible/web` writes static files to `apps/web/out`.

## Reviewing locally

```bash
git pull
npm install && npm run content
npm run web                              # website at http://localhost:3000
cd apps/mobile && npx expo start         # mobile app in Expo Go (same Wi-Fi), or press w for web
```

## CI and hosting

Pushes only run checks; nothing is published automatically. To publish when development is done, open the repo's **Actions** tab, then:
- **CI and web deploy → Run workflow** (on `main`) publishes the website and the mobile web preview to GitHub Pages.
- **Android APK → Run workflow** builds the installable APK and updates the `android-latest` release.



`.github/workflows/ci.yml` runs on every push and pull request: install, core tests, content pipeline, mobile type-check and lint, web build.

## Versions and licences

| Version | Language | Status |
| --- | --- | --- |
| KJV | English | Public domain (Crown rights apply in the UK) |
| BSB, Berean Standard Bible | English | CC0 |
| Tamil O.V. (BSI) | Tamil | Listed as "coming soon". Copyright Bible Society of India; added only with written permission |
| NKJV | English | Not included; needs a licence from HarperCollins |

Cross-references: OpenBible.info, CC BY. Hebrew and Greek: STEP Bible (www.STEPBible.org), CC BY 4.0. The app credits both wherever their data is shown.

To add a licensed or new-language version: place its USFM files under `content/sources/<id>/`, add an entry to `content/versions.json` with `"enabled": true`, and run `npm run content`. No code changes are needed.

BSB leaves out 16 verses that are missing from the earliest manuscripts (for example Matthew 17:21). The reader shows a dash in those places.

## Home page

Both apps open on a home screen designed from `docs/design/` (mockup and spec) and the findings in `docs/research/home-ux-research.md`:
- **Welcome:** a time-of-day greeting with a large go-to/search box.
- **Continue reading:** the only filled button on the screen. First-time users get a "Make it comfortable" card (language and text size) and "Start with John 1".
- **Verse of the day:** with Share and Open, plus **Today's meditation**. It takes about 5 minutes: read slowly, notice, reflect (a daily prompt), pray, carry it with you. It has no streaks or timers, and the optional reflection is saved only as a private note on the device.
- **Quick access:** Books, Search, My marks, Text size and theme.
- **Jump to:** Old Testament, New Testament, Law, History, Psalms & Wisdom, Prophets, Gospels, Letters. Each is colour-coded and opens its books.
- **My marks preview,** then **Study tools** (Compare, Cross-references, Original), each with a one-line explanation.
- **Navigation:** on phones, a labelled bottom bar (Home, Books, Search, My marks) replaces icon-only buttons, because older readers rarely discover hidden controls. The language switch is always visible and shows the other language in its own script.
- **Tamil:** text gets extra line height, and search highlights never split a Tamil syllable.

### People & places (Phase 2)

Tap a verse, then **People**, to see who and where the verse names: a short description, family links you can tap through, tribe or region, how often they appear, their first mention, and a map link for places. The data is STEPBible's TIPNR (CC BY 4.0). It's downloaded on first use and cached on the phone. Copy now appears only when several verses are selected, because Share already copies a single verse.

## Roadmap

- **Phase 1 (now):** reading, version and language switching, themes, typed references, compare, daily verse, and verse actions: tap verses to highlight (4 colours), bookmark, add a note, copy or share. "My marks" lists them all, with export and import as a JSON file.
- **Search (done):** offline word search on web and mobile: all words must match from their start, "quoted phrases" match in order, filter by testament or book. A full-Bible search takes about 6 ms, so no index is needed. On the web, the version (about 1.3 MB compressed) downloads the first time you search.
- **Next:** import of marks on mobile, Tamil font option on mobile, SQLite-backed packs downloaded from the CDN.
- **Phase 2:**
  - **Cross-references (done):** select one verse, then tap **Links** to see related verses ranked by OpenBible.info votes (341,380 links over 29,323 verses, up to 30 per verse), with each verse's text in your current version. Tap one to open it. The pipeline (`tools/pipeline/build_xrefs.py`) writes one small file per book for the web, and one bundled file for mobile.
  - **Original Hebrew and Greek (done):** select one verse, then tap **Original** to see it word by word: the word, its transliteration and an English gloss. Hebrew reads right to left. Tap a word for its lexicon entry (lemma, part of speech, Strong's number, short definition). For the New Testament you can switch between the Textus Receptus (behind the KJV, the default when reading KJV) and the critical text NA28 (behind modern versions, the default for BSB). Data: STEPBible (Tyndale House), CC BY 4.0, 305,496 Hebrew and 141,779 Greek words in every verse. `tools/pipeline/fetch_stepbible.sh` downloads the sources at a pinned commit and `build_original.py` builds one file per book plus lexicon buckets. Both apps download a book the first time it's opened (mobile keeps it on the device).
  - Next: insight cards.
  - Tech debt: the mobile JS bundle is about 16 MB because Bible text and cross-references are bundled as JSON. Move them to asset files or SQLite loaded on demand.

## Licence

Code: MIT. Bible texts keep their own licences (see above and `content/sources/SOURCES.md`).
