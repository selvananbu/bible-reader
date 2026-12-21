# Releasing Dawnward to Google Play

One codebase builds one store app per language. The English app comes first.

| App | Store title | App ID (permanent) | Build profile |
|---|---|---|---|
| English | Dawnward – The English Bible | `app.dawnward.english` | `en-production` |
| Tamil (later) | Dawnward – The Tamil Bible | `app.dawnward.tamil` | `ta-production` |

Store text and graphics: `store/english/` (listing in `store/english/listing.md`).

## 1. First build: create the signing key (once per app, from your phone)

Everything runs from the GitHub app or github.com on a phone; no computer needed.

Actions → **Store build (Android App Bundle)** → Run workflow → variant `en` → tick **create_key** → Run.

Expo makes and keeps the Android upload key, but asks for confirmation the first time. With create_key ticked the
workflow answers only that question ("Generate a new Android Keystore?") with yes, and stops if Expo asks anything
else (`tools/release/first-build.exp`). The key stays on Expo; nothing is saved in the repo. Leave create_key
unticked on every later run.

Play App Signing (on by default for new apps) keeps the real app-signing key at Google. The Expo key is only the
upload key, so if it is ever lost Google can reset it.

## 2. Later builds

Actions → **Store build (Android App Bundle)** → Run workflow → variant `en` (create_key unticked). It runs the checks, builds on Expo
(15 to 30 minutes, including queue time on the free plan) and attaches `dawnward-en-<version>-<code>.aab` to the
run. Each run raises the version code by one.

## 3. First upload (Play Console, works in the phone's browser)

1. Create app → name "Dawnward – The English Bible", default language English (United States or India), App,
   Free.
2. Store listing: paste from `store/english/listing.md`; upload the icon, feature graphic and phone screenshots
   from `store/english/play/`.
3. App content: privacy policy URL (the website's `/privacy/`), ads: No, Data safety: no data collected,
   content rating questionnaire (Reference), target audience 13+.
4. Test and release → **Closed testing** → create a track → add testers by email list (12 to 20 Gmail addresses)
   → Create new release → upload the `.aab` → release notes → roll out.
5. Copy the track's opt-in link and send it to the testers with the tester guide.

New personal developer accounts must keep at least 12 testers opted in for 14 days in a row before applying for
production. Upload the best build on day 1 and avoid new builds during those 14 days unless something is broken.

## 4. Production

After 14 days: Dashboard → Apply for production → answer the questions about the test → when approved, promote
the closed-testing release to Production (India first, then more countries).

## Updates later

Change `version` in `apps/mobile/app.json` for a visible version bump (1.0.0 → 1.0.1), run the store build again,
and upload the new `.aab` to the same track.
