# Adding a language app (Telugu, Malayalam, Hindi, …)

Every language gets its own store app from this one codebase, built the same way as "Tamil Bible – Dawnward".
The pattern, decided Dec 2026 after comparing Tamil, Telugu, Malayalam and Hindi Bible apps on both stores:

| | Pattern | Tamil app |
|---|---|---|
| Store title (30 chars max) | `<Language> Bible – Dawnward`, keyword first, brand second | Tamil Bible – Dawnward |
| Default store listing | English (en-US): most readers' phones are in English and they search in English | |
| Translation | The language's own listing (`<lang>-IN`), title `<native name for the Bible> – Dawnward` | தமிழ் வேதாகமம் – Dawnward |
| Description | Mentions how people spell the name in English letters, plus the native name | Parisutha Vedhagamam, பரிசுத்த வேதாகமம் |
| Home-screen name | `<Language> Bible` | Tamil Bible |
| Package (never changes) | `app.dawnward.<language>` | app.dawnward.tamil |
| In the app | English menus by default, the language's Bible and book names; menus can switch to the language without changing the Bible | |
| Built-in Bibles | The main Bible in that language + KJV, so the app works offline and compares offline | tairv + kjv |

Google's listing rules: no "free", "best", "#1", emoji or repeated punctuation in the title or short description
(the full description can say it's free).

## Checklist (Telugu as the example, code `te`)

1. **Bible text**: add the Telugu version(s) to `content/versions.json` (`"lang": "te"`, licence, `short` label if
   the abbreviation is long), then run the content pipeline (`npm run content`).
2. **Core**: add `'te'` to `Lang` in `packages/core/src/books.ts`, Telugu book names to `BOOKS`, and a Telugu
   dictionary in `packages/core/src/i18n.ts` (only needed if Telugu menus are offered; English menus work without it).
3. **Script**: Telugu font and line heights like Tamil (`apps/mobile/src/theme.ts` `isTamil`/`scriptStyle`, the
   web CSS); check the interaction guidelines' older-reader and long-word rules with the designer agent.
4. **App entry** in `apps/mobile/apps.json`:
   `"te": { "package": "app.dawnward.telugu", "scheme": "dawnward-te", "launcherName": "Telugu Bible",
   "langs": ["te", "en"], "defaultUiLang": "en", "menusSeparate": true, "bundled": ["<te version>", "kjv"],
   "defaultVersion": "<te version>", "storeDir": "store/telugu", "storeTitle": { "en-US": "Telugu Bible – Dawnward",
   "te-IN": "<native> – Dawnward" } }`. Exactly two built-in Bibles.
5. **Builds**: a `te-production` profile in `apps/mobile/eas.json` (copy `ta-production`, change the variant), and
   `te` in the `options` of `.github/workflows/store-build.yml` and `android.yml`.
6. **Store folder** `store/telugu/`: `listing.md` (copy the Tamil one) and `shots.json` (refs and tap texts in the
   Telugu Bible, captions per listing language). Export the `te` web build, serve it on port 8081, then
   `python3 store/tools/shots.py store/telugu` makes `play/<locale>/phone-1..8.png` and `feature-graphic.png`.
7. **Check**: the designer agent reviews the Telugu screens at 320/360/390/412 wide; test APK on a phone in
   airplane mode (must open straight into the Telugu Bible).
8. **Release**: store build with `create_key` ticked (first build only), then a new app in Play Console:
   default language English (en-US), the Telugu translation, graphics, the same App content answers as the others.
