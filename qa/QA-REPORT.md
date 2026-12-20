# QA report: Bible reader (website, mobile web export, native code review)

Date: 18 Dec 2026. Tester: an independent QA pass with no prior knowledge of the product.
Builds: made locally the way `.github/workflows/ci.yml` makes them (`NEXT_PUBLIC_BASE_PATH=/bible-reader`, `EXPO_BASE_URL=/bible-reader/app`, `EXPO_OFFLINE=1`) and served at `http://localhost:8080/bible-reader/` and `/bible-reader/app/`.
Tools: Playwright with headless Chrome at a phone size (390x844, touch, DPR 3), 320 px wide, 1280x800 desktop, and a 200% zoom equivalent; axe-core 4; manual code reading.
Screenshots: `qa/screens/` (116 files). File names follow `<web|app>-<lang>-<theme>-<step>.png`.

## Summary

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 7 |
| Medium | 18 |
| Low | 17 |
| **Total** | **43** |

Build, test, typecheck and lint: **all passed** (`npm test`: 76/76; mobile `tsc` and `expo lint`: clean; web build: 4,767 pages; Expo web export: OK). The only notes are build-size ones (see M18).

### The 5 most important problems
1. **C1, website, phone, Tamil:** long Tamil words make the page wider than the screen (390 → 400–453 px). Phone browsers then lay out a larger page, so the **bottom menu labels and the verse action buttons fall below the visible screen**. This affects the Tamil home page and about 860 of the 1,189 IRV chapters (762 TCV) at the default text size. It is very likely the "bottom menu not aligned" report.
2. **H1, app:** comparing with a Tamil (downloaded) version throws the reader far from where they were (Psalm 119:50 → 94, John 3:16 → 21) and **saves the wrong place** for Continue reading (98). A later version switch drifts further (→ 103).
3. **H3, website:** after switching the language to Tamil on the home page, the version chip still says **KJV**, and Continue reading and the Books tab still open the **English** KJV, even after a reload. The language switch does not carry the Bible over on the web home page.
4. **H5, Tamil wording:** the same word "குறிப்புகள்" is used for **Insights** (sheet title), **Notes** (filter) and **My marks** ("என் குறிப்புகள்"). The Insights button says "விவரம்", but the sheet it opens says "குறிப்புகள்". Tamil users cannot tell these three features apart.
5. **H4, app:** when the Tamil download fails, or while it is still downloading, Home shows the **English KJV verse labelled "IRV"**, with no message. Only the reader says the download failed.

These also matter: Insights in Tamil still show English names and descriptions next to the Tamil names, and 30% of people and places have no Tamil name (M1). 1,637 "tribe" and 1,053 "region" values are just ">" (M2). The web versions panel does not say which version is being read and which is being compared (M5). Every fact card is marked "Draft, not yet reviewed", and the cards are only reachable from 14 verses with no indicator (M3).

---

## Critical

### C1. Website (phone): Tamil text overflows sideways, pushing the bottom menu and verse actions off screen
- **Where:** web, phone width (390 px, and worse at 320 px). **Language/theme:** Tamil UI or a Tamil Bible; any theme.
- **Steps:** (a) Open `/bible-reader/`, tap **தமிழ்**, then look at the bottom menu. (b) Open `/bible-reader/tairv/luke/3/` and tap verse 1.
- **Expected:** the page fits 390 px; the bottom menu shows icons and labels; the action bar shows the colours row and the six action buttons.
- **Actual:** the document is 400 px wide on the Tamil home page and 453 px wide on IRV Luke 3. Mobile Chrome lays out a 453x979 page in an 844 px tall screen. The fixed bottom menu (top at 918 px) and the action buttons (bottom at 919 px) sit below the visible area. Only the colour swatches show, and the Tamil bottom menu shows icons with no labels.
- **Cause:** on the home page, the Jump-to tiles grid (`.jtab`, "நியாயப்பிரமாணம்") cannot shrink below its content width. In chapters, single Tamil words such as "உங்களுக்குள்ளேசொல்லாதிருங்கள்;" (Luke 3:8) are wider than the text column at 20 px, and `.v` has no `overflow-wrap`. Counting words of 24 or more characters gives 860 IRV and 762 TCV chapters at risk, and more at larger text sizes. The app export does not have this problem.
- **Screenshots:** `web-ta-light-actionbar-single.png`, `web-ta-light-home-phone.png`, `web-ta-light-home-phone-overflow.png`.
- **Likely fix:** `apps/web/app/globals.css`: add `overflow-wrap: anywhere` to `.v` and to the `.jtab` text, use `grid-template-columns: repeat(2, minmax(0,1fr))` for `.tiles`/`.jump-tabs`, and add `min-width: 0` on the grid children.

## High

### H1. App: comparing with a downloaded version loses your place and saves the wrong verse
- **Where:** app export (the code path is the same on native). EN, light.
- **Steps:** Home → type `Psalm 119:50` → Enter (lands correctly on 50) → **KJV ▾** → **Compare** on IRV → wait.
- **Expected:** verse 50 stays at the top, with IRV shown under each verse.
- **Actual:** the top verse becomes **94**. The saved position (Continue reading) becomes **98**. Then switching the version to BSB lands on **103**. The same happens with John 3:16 → 21. Comparing with BSB (bundled) kept the place.
- **Screenshots:** `app-en-light-ps119-50.png`, `app-en-light-ps119-compare-irv-jumped.png`, `app-en-light-ps119-switch-bsb.png`, `app-en-light-reader-compare-irv.png`.
- **Likely file:** `apps/mobile/src/Reader.tsx`. `scrollToIndex` runs without `getItemLayout` while rows change height (the compare text arrives late). `onViewableItemsChanged` can then save a verse while `settled` is still `true` from the previous chapter load. Set `settled.current = false` as soon as `otherId` changes, and keep `topVerse` fixed until the jump lands.

### H2. Website: switching version moves you a few verses back each time, and the glow lands on the wrong verse
- **Where:** web, phone. EN → BSB → Tamil.
- **Steps:** open `/kjv/john/3/#v16` → **KJV ▾** → tap **BSB** → then tap **தமிழ்**.
- **Expected:** you stay on verse 16.
- **Actual:** the URL becomes `/bsb/john/3/#v14`, then `/tairv/john/3/#v13`, and the glow highlights 14 or 13.
- **Screenshots:** `web-en-light-switch-bsb.png`, `web-ta-light-chapter-after-lang.png`.
- **Likely file:** `apps/web/components/Toolbar.tsx`, `topVerse()`. It measures from the header's bottom edge while the versions panel is open, and the open panel makes the header taller, so the "top" verse is several verses too early. `changeLanguage` also uses `topVerse()` while the settings panel may be open.

### H3. Website home: after switching to Tamil, the chip says KJV and Continue reading opens the English Bible
- **Where:** web, phone and desktop. TA, light.
- **Steps:** read `/kjv/john/3/` → go to Home → tap **தமிழ்**.
- **Expected:** as in the app, the Bible follows the language: chip "IRV", and Continue reading and the Books tab open IRV.
- **Actual:** the verse of the day changes to IRV, but the chip stays **KJV ▾** (also after a reload). Continue reading goes to `/kjv/john/3/#v16` with an English excerpt, and the bottom **புத்தகங்கள்** tab goes to the same English page.
- **Screenshots:** `web-ta-light-home-continue-after-lang.png`, `web-ta-light-home-phone.png`.
- **Likely files:** `apps/web/components/Toolbar.tsx`. On the home page `switchTo` only writes `currentVersion` while the chip renders the server `versionId` prop. Also `components/Home.tsx` and `components/BottomNav.tsx` link to `lastRead.v` without mapping it to the version for the current language.

### H4. App: when the Tamil download fails or is in progress, Home shows English text labelled "IRV"
- **Where:** app export (the same code runs on native). TA, light.
- **Steps:** block `/data/tairv/all.json` (to simulate being offline) → on Home tap **தமிழ்**.
- **Expected:** a clear "downloading" or "couldn't download, try again" message on Home, or the English text labelled KJV.
- **Actual:** the verse of the day shows the KJV English text under "யோவான் 16:33 · IRV", with no error. The reader does show the failure and its retry works. The same mislabel appears for the whole download time on a slow network (about 10 s for the 1.8 MB gzipped pack at 1.6 Mbps).
- **Screenshots:** `app-ta-light-home-download-failed.png`, `app-ta-light-reader-download-failed.png`, `app-ta-light-reader-download-retry.png`, `app-ta-light-home-after-retry.png`.
- **Likely file:** `apps/mobile/src/Home.tsx`. The `store.chapter(...).then(setVotdText)` effects have no `.catch` and don't clear the old text when the version changes. Also, `tamilSoon` ("Tamil Bible (O.V.) is coming soon") is shown whenever `lang==='ta'` and the version is English, which is misleading now that Tamil Bibles exist.

### H5. Tamil: one word, "குறிப்புகள்", names three different features
- **Where:** app and web. TA.
- **Steps:** select a verse → tap **விவரம்** (Insights) → read the sheet title. Then open the **என் குறிப்புகள்** tab and look at the filters.
- **Expected:** distinct names for Insights, Notes and My marks, and the Insights sheet title matches its button.
- **Actual:** in `i18n.ts`: `insights: 'குறிப்புகள்'`, `notes: 'குறிப்புகள்'`, `myMarks: 'என் குறிப்புகள்'`, `note: 'குறிப்பு'`, `firstMention: 'முதல் குறிப்பு'`. The Insights button says "விவரம்" but the sheet says "குறிப்புகள் · லூக்கா 3:1". In the action bar "குறிப்பு" (Note) sits next to "என் குறிப்புகள்" (My marks).
- **Screenshots:** `app-ta-dark-insights-luke31.png`, `app-ta-dark-actionbar-single.png`, `web-ta-light-marks.png`.
- **Likely file:** `packages/core/src/i18n.ts`. For example: Insights "விவரங்கள்", My marks "என் அடையாளங்கள்", Notes "குறிப்புகள்". Have a Tamil reviewer confirm.

### H6. Android (code review, not run): the back button exits the app from the reader
- **Where:** code review (not run). Android.
- **Evidence:** no `BackHandler` anywhere in `apps/mobile/src`. Navigation is plain state (`nav.tsx`), so the system back on the Reader or Meditation screen closes the app instead of returning Home. Sheets are fine (`Modal onRequestClose`).
- **Expected:** back returns to Home, or to the previous screen.
- **Likely file:** `apps/mobile/src/Shell.tsx`: add `BackHandler.addEventListener('hardwareBackPress', …)` → `nav.go('home')` when `screen !== 'home'`.

### H7. iOS and Android (code review, not run): the keyboard covers the note editor
- **Where:** code review (not run).
- **Evidence:** the note `TextInput` (multiline, `autoFocus`) is inside the bottom `Sheet` (`VerseActions.tsx`), which is pinned to the bottom of a `Modal`. There is no `KeyboardAvoidingView` in the project. On iOS the keyboard will cover the input and the Save button. On Android, `statusBarTranslucent` Modals often don't resize either.
- **Likely files:** `apps/mobile/src/Sheet.tsx`: wrap the sheet in `KeyboardAvoidingView behavior="padding"` (iOS), or move the sheet up by the keyboard height.

## Medium

### M1. Insights in Tamil mode still show English names, descriptions and family names
- **Where:** app and web. TA, light and dark.
- **Steps:** Tamil UI → Luke 3:1 → **விவரம்**.
- **Expected:** Tamil names only (as requested), with English kept to a minimum and clearly marked.
- **Actual:** each row shows "அகுஸ்து / **Augustus · Roman emperor during the birth of Jesus**". The expanded summary is English. **1,252 of 4,238** entities have no Tamil name, so they show only in English ("LORD", "Chronicles", family chips "Adah", "Mahalath", "Reuel", "Korah"). Esau's sibling is shown as "இஸ்ரவேல்" (Israel), not Jacob. The attribution line is English. The web version omits the "descriptions are in English" note that the app shows.
- **Screenshots:** `app-ta-dark-insights-luke31.png`, `web-ta-light-insights-luke31.png`, `web-ta-light-insights-family.png`, `app-ta-dark-insights-gen11.png`.
- **Likely files:** `apps/mobile/src/InsightsSheet.tsx` and `apps/web/components/Insights.tsx` (the subtitle `` `${e.n} · ` ``). Also `tools/pipeline/build_tamil_names.py`, for the missing names.

### M2. Data: "Region: >" and "Tribe or nation: >" shown on many people and places
- **Where:** app and web. EN and TA.
- **Steps:** John 9:7 → Insights → Siloam; or Luke 3:1 → Pilate.
- **Actual:** "Region: > · Named in 6 verses" and "கோத்திரம் அல்லது தேசம்: >". In `insights/entities.json`, 1,637 `tribe` values and 1,053 `area` values are just `">"`, and one is `">Tribe of Judah"`.
- **Screenshots:** `app-en-light-insights-john97.png`, `web-ta-light-insights-pilate.png`.
- **Likely file:** `tools/pipeline/build_insights.py` (a leftover parsing marker).

### M3. Fact cards: all marked "Draft, not yet reviewed", and only reachable by luck
- **Where:** app and web. EN and TA.
- **Actual:** all 14 cards have `status: 'draft'` and show a yellow "Draft, not yet reviewed" / "வரைவு, இன்னும் சரிபார்க்கப்படவில்லை" badge. The cards (Tamil text included, which does work) only appear after selecting one of 14 verses and tapping Insights. Nothing marks those verses and nothing on Home points to them. This explains "I could not find the new Tamil cards anywhere".
- **Screenshots:** `app-ta-dark-insights-luke31.png`, `app-ta-dark-insights-matt202.png`.
- **Suggestion:** mark verses that have a card (a small 💡 next to the verse number), and/or show a "Did you know?" card on Home. Decide whether drafts should be public.

### M4. Truncated labels: "Stop com…", "ஒப்பிடுவ…", "Book…", "தொ…", "நியாயப்பிரமா…"
- **Where:** app export. Several of these also affect native.
- **Actual:** Versions sheet: "Stop comparing" is cut to "Stop com…" (EN) and "ஒப்பிடுவ…" (TA), because of `maxWidth: 150` and one line with no font shrinking. This affects native too. Action bar: "Book…" (EN 390 px) and "தொ…" (TA 320 px). Jump-to tile: "நியாயப்பிரமா…". These use `adjustsFontSizeToFit`, which only shrinks on native, so they truncate on the web export and possibly on narrow Android phones.
- **Screenshots:** `app-en-light-versions-sheet-while-comparing.png`, `app-ta-dark-versions-sheet-comparing.png`, `app-en-light-mymarks-opened.png`, `app-ta-light-actionbar-320w.png`, `app-ta-light-home-tall.png`.
- **Likely files:** `VersionSheet.tsx` (use an icon-only ✕ with a label, or let it wrap to 2 lines), `VerseActions.tsx` `Btn` (`numberOfLines={2}`), `Home.tsx` jump tiles.

### M5. Website versions panel doesn't say which version is being read and which is compared
- **Where:** web, phone and desktop. EN and TA.
- **Steps:** a chapter → **KJV ▾** → tap **BSB** under Compare.
- **Expected:** the same as the app sheet: a "Reading" badge on KJV, a "Comparing" badge on BSB, and a way to stop comparing.
- **Actual:** both are shown only by the same subtle outline and fill (`aria-pressed`). There is no text, no language grouping, and it is a drop-down panel rather than the app's bottom sheet. Tapping the pressed compare button again silently stops comparing.
- **Screenshots:** `web-en-light-compare-bsb.png`, `web-en-light-versions-panel-comparing.png`, versus `app-en-light-versions-sheet-while-comparing.png`.
- **Likely file:** `apps/web/components/Toolbar.tsx`.

### M6. Search: typing "God's" (straight apostrophe) doesn't find "God’s"
- **Where:** app and web. EN.
- **Steps:** search `God's`.
- **Expected:** the 26 verses containing "God’s".
- **Actual:** 0 exact matches, then "Showing results for “gods”" (215 verses about "gods"). Android keyboards type a straight `'`; the KJV text uses `’`.
- **Screenshot:** `app-en-light-search-*.png` (console output in run log).
- **Likely file:** `packages/core/src/search.ts`: normalise `'`/`’`/`‘` in both the query and the text.

### M7. Search: a reference shows "No verses found" right under the correct result
- **Where:** app and web. EN and TA.
- **Steps:** search `John 3:16`, `சங்கீதம் 23` or `Thimothy 5:8`.
- **Actual:** a correct "→ John 3:16" button, then "0 verses · No verses found. Try fewer words…". For `Thimothy 5:8` it also says "Showing results for “timothy 5:8” / Search for “Thimothy 5:8” instead". Elderly users will read the page as a failed search. `Psalm 151` and `John 3:99` give only "0 verses", with no "that chapter doesn't exist" message.
- **Screenshots:** `app-en-light-search-1.png`, `app-en-light-search-4.png`, `app-ta-light-search-0.png`, `app-en-light-search-14.png`.
- **Likely files:** `apps/mobile/src/SearchSheet.tsx`, `apps/web/components/Search.tsx`: when `parseReference` matches, hide the word-search count, the empty state and the spelling correction.

### M8. Insights failure shows the wrong message and has no retry
- **Where:** app and web.
- **Steps:** block `/data/insights/*` → Luke 3:1 → Insights.
- **Actual:** "The original text downloads the first time you open a book…" (this is the Original sheet's message), and there is no retry button.
- **Screenshots:** `app-en-light-insights-offline.png`, `web-en-light-insights-offline.png`.
- **Likely files:** `InsightsSheet.tsx`, `Insights.tsx` (they use `t(lang,'originalOffline')`).

### M9. Accessibility (native, code review plus axe on the export): Compare and Stop comparing buttons are inside another button
- **Where:** app (axe `nested-interactive`, serious). Likely also native: a `Pressable` row is a single accessible element, so VoiceOver and TalkBack may never reach the inner "Compare" or "Stop comparing" button.
- **Screenshot:** `app-en-light-versions-sheet.png`.
- **Likely file:** `VersionSheet.tsx`: make the row a plain `View` with two sibling buttons, or add `accessibilityActions` to the row.

### M10. Colour contrast below WCAG AA
- **Where:** app and web.
- **Actual:** the verse-of-the-day hint "Tap to read · Hold to share" (14 px, text at 60% opacity) is **3.7:1** in all three light time-of-day themes (needs 4.5:1). The "Coming soon" Tamil O.V. row is **2.55:1** (axe). The yellow swatch against white is 1.4:1 (its grey border helps).
- **Screenshot:** `app-en-light-home-firstrun.png`, `app-en-light-versions-sheet.png`.
- **Likely files:** `Home.tsx` (`heroNote`), `VersionSheet.tsx` (`opacity: 0.6`), and the web CSS equivalents.

### M11. Touch targets under 44x44: highlight swatches
- **Where:** app and web. The colour swatches measure **36x36** in both. Everything else measured is at least 44.
- **Screenshot:** `app-en-light-actionbar-multi.png`.
- **Likely files:** `VerseActions.tsx` (`swatch`), web `.swatch`.

### M12. Website accessibility: verse markup and focus order
- **Where:** web, desktop and keyboard.
- **Actual:** each verse `<p tabindex=0 aria-pressed>` has no role, so `aria-pressed` is invalid (axe critical, 36 per chapter). After pressing Enter to select a verse, focus stays put and Tab goes to the next verse. The action bar is only reached after tabbing through every remaining verse in the chapter. Focus rings on the chips are the browser default (thin).
- **Screenshot:** `web-en-light-desk-focus.png`.
- **Likely file:** `apps/web/components/Chapter.tsx` (`role="button"`, and move focus into the toolbar on selection).

### M13. Screen-reader labels in the wrong language
- **Where:** app and web. TA.
- **Actual:** the swatches are read as "வண்ணமிடு: yellow / green / blue / pink" (English colour names). The web text-size buttons are hard-coded "Smaller text" / "Larger text". The app's A−/A+ and the notification −/+ have no label. The app tab bar uses `role="tabbar"`, which is not a valid role on web (axe critical). Sheets have no dialog name.
- **Likely files:** `VerseActions.tsx` (both), `Toolbar.tsx`, `SettingsSheet.tsx`, `Shell.tsx`, `Sheet.tsx`.

### M14. A missing compare file fails silently on the website
- **Where:** web.
- **Steps:** with compare = BSB, make `/data/bsb/john/3.json` return 404 → open `/kjv/john/3/`.
- **Actual:** the chip says "KJV + BSB", but no BSB text appears and there is no message. There is only a console 404.
- **Screenshot:** `web-en-light-compare-missing-file.png`.
- **Likely file:** `Chapter.tsx` (`.catch(() => {})`).

### M15. My marks: you can't remove a mark from the list, and the old selection stays open
- **Where:** app and web.
- **Actual:** the My marks list only opens verses. To delete a highlight or bookmark you must go to the verse and toggle it. Notes can be deleted by saving an empty note, which works but is not obvious. In the app, opening a mark in the same chapter leaves the previous selection and action bar open.
- **Screenshots:** `app-en-light-mymarks.png`, `app-en-light-mymarks-opened.png`, `web-ta-light-marks.png`.
- **Likely files:** `MarksSheet.tsx`, `MyMarks.tsx`, `Reader.tsx` (clear the selection when `s.verse` is set from outside).

### M16. Notifications (code review, not run): one failure stops all daily verses
- **Where:** code review (not run). iOS and Android.
- **Evidence:** `scheduleDailyVerses` first calls `cancelAllScheduledNotificationsAsync()`, then loads each day's chapter. If the reader's version is Tamil and the pack can't load (offline at launch, or the cached file was cleared), the loop throws. `Shell` swallows the error, and all reminders stay cancelled with no warning. Also, on Android 13+ the notification channel is created *after* `requestPermissionsAsync()`. Expo's docs say to create a channel first, or the permission prompt may not appear.
- **Likely file:** `apps/mobile/src/notifications.ts`: build all contents first, then cancel and reschedule. Fall back to the bundled KJV text. Create the channel before asking for permission.

### M17. App language and theme flash on cold start (code review, plus seen on the export)
- **Where:** code review / app export.
- **Evidence:** `Shell` renders before `SettingsProvider` has read AsyncStorage (`ready=false`), so a Tamil, dark-theme user first sees the English, light Home for a moment. `Home` also starts loading the KJV verse of the day.
- **Likely file:** `apps/mobile/src/Shell.tsx`: render nothing, or the splash screen, until `ready`.

### M18. Slow network performance
- **Where:** web and app export (Chrome throttled to 1.6 Mbps / 150 ms).
- **Actual:** website pages take 3.3 s (home) and 3.5 s (Psalm 119) to `load`, over the 2 s target. The app web export ships a **14.7 MB** JS bundle (4.3 MB gzipped; KJV and BSB are inlined), which took **73 s** to first render with the local server (no gzip) and would take about 22 s gzipped. The Tamil pack is 12.5 MB (1.8 MB gzipped): 64 s uncompressed and about 10 s gzipped. During that time, see H4.
- **Likely files:** `apps/mobile/src/content.ts` (load packs as assets rather than bundled JSON on web).

## Low

### L1. App: "Previous" on Genesis 1 and "Next" on Revelation 22 do nothing
They stay visible and active (`Reader.tsx` `step` just returns). The web hides them. Screenshot: `app-en-dark-jude-typed.png` (shows the same footer).

### L2. When comparing (stacked), only the compared version is labelled
Only "IRV" or "BSB" is labelled. The main version has no label, which is confusing in a Tamil/English mix (`app-ta-dark-reader-compare-kjv.png`). File: `Reader.tsx`.

### L3. "Psalms 23:1" is used for single verses
It should read "Psalm 23:1" (`app-en-light-mymarks.png`). File: core `bookName`.

### L4. Jump-to tiles have uneven heights in English
"Psalms & Wisdom" wraps to 2 lines, so its tile is taller and its text sits differently from "Prophets" (`app-en-light-home-firstrun.png`).

### L5. Fact-card text in Tamil uses the system font
The card body doesn't use Noto Sans Tamil or the taller Tamil line height that scripture uses (`InsightsSheet.tsx` has no `scriptStyle`). Tamil UI labels everywhere also use the system font, because `scriptStyle` is applied only to scripture text.

### L6. Original-text glosses and labels
Glosses show "&lt;the&gt;" in angle brackets. The Greek text choice says "Textus Receptus (KJV)" even when reading a Tamil Bible (`web-ta-light-original.png`).

### L7. Data oddity: "Chronicles" is a group
"Chronicles" is listed as a group (👥, "Historical records…") under 2 Kings 20:20 (`app-en-light-insights-2ki2020.png`).

### L8. Share text differs between web and app
Web share/copy adds the page link and the full licence paragraph. The app adds neither link nor licence for IRV/TCV unless `needsNotice` applies. Decide on one format.

### L9. Website desktop: touch-only wording
It says "Tap to read · Hold to share" on desktop. The search box touches the header border with no top spacing (`web-en-light-home-desk.png`).

### L10. Icon mismatch for My marks
Web Quick access uses a ★ for My marks; the bottom nav and the app use a bookmark icon (`web-en-light-home-desk.png`).

### L11. Website page language is always English
`<html lang="en">` in the static HTML, and page titles are always English ("John 3 (IRV)") for Tamil chapters. This affects screen readers before hydration, and search engines.

### L12. App action bar has extra bottom padding on iPhones (code review)
`VerseActions` adds `insets.bottom` even though it sits above the tab bar, which already reserves the inset, so there is about 34 pt of extra empty space.

### L13. Bundle and package ID are placeholders (config)
They are `org.example.bible` in `app.json`, which blocks store submission.

### L14. Map links open OpenStreetMap in the browser
On phones a `geo:` or Apple Maps link would open the native maps app (`core/insights.ts mapUrl`).

### L15. Console noise on the app export
On every load: `useNativeDriver is not supported` and two `expo-notifications` web warnings. The website itself logged no errors.

### L16. Text size changes don't fully keep your place
Changing the text size from 24 to 36 at Psalm 119:100 keeps verse 100 on screen but no longer at the top (`app-en-dark-ps119-size36.png`).

### L17. Long-pressing the version chip is a hidden feature
It swaps to the previous version (`Reader.tsx` `onLongPress`), with no hint. Older users won't find it, and it can swap by accident.

---

## Things that worked well (checked, no issue)
- Deep links and reload: `/kjv/john/3/#v16` lands on and highlights verse 16, both on first load and after a reload. Back and forward work.
- The app lands on the right verse from Home search, My marks and Continue (Psalm 23:2, John 3:16, Psalm 119:50, Psalm 119:100).
- **The Continue reading card is already fully tappable**, on both app and web. Tapping the excerpt corner opened the reader. Designer view: keep the whole card as the tap target with the chevron, and don't add a separate "Continue" button. One clear target is easier for elderly readers.
- In the app, the Versions sheet clearly shows "Reading" (solid badge) and "Comparing" (dashed border and badge) in English and Tamil.
- Highlights, bookmarks and notes persist after a reload. Copy gives `Psalms 23:1-3 (KJV)` with one verse per line. Clearing works.
- The Tamil download retry works. Typo search ("beleive" → believe), quoted phrases and scopes work. "Thimothy 5:8" in the Home box opens 1 Timothy 5:8.
- Single-chapter books (Jude, 3 John) open directly. Psalm 119 (176 verses) renders quickly.
- Theme and text size persist after a reload. `prefers-reduced-motion` is detected.

## What I could not test, and why
- **Real iOS and Android devices:** not available. Safe areas, the Android back button, keyboard handling, font loading, long-press haptics, the native share sheet, notifications and file-system caching were reviewed in code only (marked "code review").
- **The real screen readers VoiceOver and TalkBack:** I checked the accessibility tree with axe on the web export only.
- **The real browser zoom gesture and pinch:** 200% zoom was simulated with a 640x400 viewport at DPR 2. No layout breakage was found there apart from C1.
- **GitHub Pages gzip and CDN timing:** served locally without compression. The gzip figures in M18 are calculated, not measured.
- **The meditation flow and marks import/export:** only opened, not tested in depth.
- **Sepia theme:** only the contrast was calculated. It was not visually checked on every screen.
