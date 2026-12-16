# Home page: design spec

Mockup: `home-mockup.html` (self-contained; Noto Sans Tamil subset embedded as base64 so Tamil renders without network). Screenshots: `shots/`. Generator (not a deliverable): `_build/`.

## Intent
A calm first screen that gets people reading again in one tap and puts everything else one tap away. There is **one solid accent button per screen** (Continue reading / Start with John 1). Everything else uses tinted surfaces, so the eye goes to the next step and the screen doesn't read as a dashboard of equal boxes.

## Layout

### Phone (390 wide, 20px side padding, single column, scrolls)
| # | Block | Above the 844px fold? |
|---|---|---|
| 1 | Top bar: app mark + name · language chip (shows the *other* language in its own script) · `Aa` | yes |
| 2 | Welcome: time-of-day greeting (30px, Tamil 27px), one-line tagline, small line-art sun or moon on a soft time-of-day wash | yes |
| 3 | Go-to / search field (56px pill) | yes |
| 4 | Continue reading card (accent left edge, book + chapter 28px, verse no. + version pill, verse excerpt, full-width primary button) | yes |
| 5 | Verse of the day (chip-tinted card, verse 20px, reference in accent, Share and Open) | mostly |
| 6 | Quick access: 2×2 tiles (Books, Search, My marks, Text size & theme) | no |
| 7 | My marks: the 3 newest marks + "See all" | no |
| 8 | Study tools: grouped list rows with a one-line explanation (Compare, Cross-references, Original) | no |
| 9 | Quiet footer: ♥ "Free. No ads. Ever." + "Works offline. Your marks stay on this device." | no |

**First-time variant:** a "Make it comfortable" card (language + 3-step text size with live sample) goes between 3 and 4. Block 4 becomes "Start reading" (primary *Start with John 1*, secondary *Choose a book*). Block 7 shows the empty state. Settings already default to John 1:1 (`settings.tsx` DEFAULTS), so nothing new is needed for the start point. The setup card hides for good once a chapter has been opened or Settings changed.

### Web desktop (≥1024; content max 1120 centred)
- Existing `.bar` toolbar (brand, version chip, language chip, search, ★, Aa). On `/` the toolbar's own go-to input is hidden because the hero has the larger one.
- Hero, 2 columns (1.25fr / 1fr, gap 40): **left** = greeting, go-to field, Continue reading (button sized to its content), Quick access as 4 tiles in one row; **right** = Verse of the day, My marks preview.
- Study tools: 3 cards in a row.
- Books: the existing `BookIndex` OT/NT grid stays (SEO and a direct way in).
- Footer: the free line, plus "Get the mobile app" as a quiet link. This replaces today's loud `AppPreviewLink` card.
- Tablet / web 640–1023: phone order with a 2-column hero (Continue | Verse of the day) and the 4 tiles in one row. Below 640: phone layout.

## Grouping and order (why)
1. **Continue first.** Most visits are "carry on where I was". It is the only filled button.
2. **Verse of the day second.** It is the daily reason to open the app, and it matches the notification.
3. **Quick access = everyday needs.** Books, Search, My marks, Text size. These are the things elderly readers and casual readers use. Text size is a tile (not hidden in a menu) because large type is a core need.
4. **Marks before study tools.** Personal content is used more often than study tools.
5. **Study tools are grouped and explained.** Compare, Links and Original are powerful but unfamiliar. A one-line description tells a non-pastor what each one does, and grouping keeps them from competing with reading.
6. **Language is in the top bar, not a tile.** Someone who can't read the current language has to be able to find it. It is always visible, labelled in the target language's script (தமிழ் / English) with a globe icon. The first-run card repeats it as a segmented control.
7. **"Free. No ads. Ever."** sits at the end, in normal weight and muted colour. It reassures without advertising itself.

## Components and states
| Component | States |
|---|---|
| Greeting | 05–11:59 morning · 12–16:59 afternoon · 17–04:59 evening (art: sunrise / sun / moon; wash: warm / cool / navy). Uses the device's local time. |
| Go-to field | idle placeholder · typing · invalid → existing `notFound` message under the field · submit: `parseReference` → Reader at that verse, otherwise → Search with the query |
| Continue card | returning (book ch, "Verse n", version pill, verse text) · first-run (Start reading) · loading (skeleton text lines; the content is offline so this is rare) |
| Verse of the day | loaded · loading skeleton (web already uses `aria-busy`) · version = the current version · Tamil UI note "Tamil Bible (O.V.) is coming soon" until the Tamil O.V. ships |
| Tile / row | default · pressed (surface → chip, 100ms) · focus ring 2px accent (web / keyboard) |
| Marks preview | 1–3 items, newest first (`listMarks`) · each shows a colour bar for the highlight + a type label with icon (never colour alone) · note text in italics · verse text clamped to 2 lines on purpose · empty state (dashed box + `noMarks`) |
| Setup card | language EN / TA (radio) · size S/M/L = 17/20/24pt mapped to `textSize` · live sample line |

## Strings (EN / TA)
`*` = existing key in `packages/core/src/i18n.ts`, reused as is. The rest are new keys.

| Key | English | தமிழ் |
|---|---|---|
| greetMorning / Afternoon / Evening | Good morning / Good afternoon / Good evening | காலை வணக்கம் / மதிய வணக்கம் / மாலை வணக்கம் |
| homeTagline | Take a quiet moment with God's word. | தேவனுடைய வார்த்தையோடு அமைதியான சில நிமிடங்கள். |
| homeTaglineFirst | Read the Bible in English and Tamil. Free, works offline, no sign-in. | வேதாகமத்தை ஆங்கிலத்திலும் தமிழிலும் வாசியுங்கள். இலவசம், இணையம் இல்லாமலும் இயங்கும். |
| goTo* (home variant goToShort for TA) | John 3:16 or search words | யோவான் 3:16 அல்லது சொல் |
| continueReading | Continue reading | தொடர்ந்து வாசிக்க |
| continueBtn | Continue reading | தொடர்ந்து வாசி |
| verseN | Verse {n} | வசனம் {n} |
| dailyVerse* · share* | Verse of the day · Share | இன்றைய வசனம் · பகிர் |
| open | Open | திற |
| quickAccess | Quick access | விரைவு அணுகல் |
| books* · search* · myMarks* · textSize* | Books · Search · My marks · Text size | புத்தகங்கள் · தேடு · என் குறிப்புகள் · எழுத்து அளவு |
| textSizeSub | and theme | மற்றும் தோற்றம் |
| studyTools | Study tools | ஆய்வுக் கருவிகள் |
| compareVersions / desc | Compare versions / KJV and BSB side by side | மொழிபெயர்ப்புகளை ஒப்பிடு / KJV, BSB இரண்டையும் அருகருகே |
| crossRefs* / desc | Cross-references / Verses on the same theme | தொடர்புடைய வசனங்கள் / ஒரே பொருளைப் பேசும் வசனங்கள் |
| originalLong / desc | Original Hebrew & Greek / Word by word, with meanings | மூல எபிரெயம், கிரேக்கம் / ஒவ்வொரு சொல்லும் அதன் பொருளும் |
| seeAll | See all | அனைத்தும் |
| markHighlight / Bookmark / Note | Highlight / Bookmark / Note | வண்ணமிட்டது / புத்தகக்குறி / குறிப்பு |
| noMarks* · noAds* | (existing) | (existing) |
| worksOffline | Works offline. Your marks stay on this device. | இணையம் இல்லாமலும் இயங்கும். உங்கள் குறிப்புகள் இந்தச் சாதனத்திலேயே இருக்கும். |
| switchLangA11y | App language: switch to Tamil | செயலி மொழி: ஆங்கிலத்துக்கு மாற்று |
| makeComfortable · uiLanguage* | Make it comfortable · App language | உங்களுக்கு ஏற்றபடி அமைக்கவும் · செயலி மொழி |
| startReading / startBody / startBtn | Start reading / A good place to begin is the Gospel of John. / Start with John 1 | வாசிக்கத் தொடங்குங்கள் / யோவான் சுவிசேஷத்திலிருந்து தொடங்குவது நல்லது. / யோவான் 1 முதல் தொடங்கு |
| chooseBook* | Choose a book | புத்தகத்தைத் தேர்ந்தெடுக்கவும் |
| tamilSoon | Tamil Bible (O.V.) is coming soon | தமிழ் வேதாகமம் (O.V.) விரைவில் வருகிறது |

Book names come from `books.json` (`bookName(n, lang)`). Verse text stays in the reading version (KJV/BSB), whatever the UI language is.

## Interactions (what opens what)
| Control | Mobile (existing) | Web (existing) |
|---|---|---|
| Continue / Start | Reader at `s.book/chapter/verse` | `/{version}/{book}/{ch}/#v{n}` (last position from `prefs`) |
| Go-to field | `parseReference` → Reader; else `SearchSheet` with `initialQuery` | same logic as `Toolbar.go` |
| VOTD Open / Share | Reader at the verse / RN `Share.share` (text + ref + version) | link as today / `navigator.share`, falling back to copy (+ `copied` toast) |
| Books | `BookPicker` | `/{version}/` (BookIndex) |
| Search | `SearchSheet` | `/search/?v=` |
| My marks, See all, mark item | `MarksSheet` / Reader at that verse | `/marks/` / verse link |
| Text size & theme, `Aa` | `SettingsSheet` | Toolbar settings panel |
| Compare versions | `VersionSheet` (compare section) | Toolbar versions panel |
| Cross-references | Reader at the continue verse with `CrossRefsSheet` open | chapter page with `CrossRefs` open for that verse |
| Original | Reader at the continue verse with `OriginalSheet` open | chapter page with `OriginalText` open |
| Language chip | toggles `s.uiLang`, the screen re-renders in place | `writePrefs({ uiLang })` |

Cross-references and Original work on a verse, so from Home they open on the *continue-reading verse*, with a short hint (`tapWord` / existing copy) telling people they can pick another verse.

## Accessibility
- Type: body ≥17px (verse text 20px, follows `textSize` scaled ×1.0 on the VOTD); secondary text ≥15px; nothing below 14px. Supports Dynamic Type / `allowFontScaling` (cards grow in height and never clip; only the marks excerpt is clamped, and the whole verse is one tap away).
- Targets: every control ≥48×48 (primary 56, tiles 104+, rows 72). No gestures required: no swipe, no long-press, nothing hidden behind a menu.
- Contrast (checked): light muted on surface 5.7:1, on chip 5.4:1, on wash 5.7:1; accent on chip 5.2:1; white on accent 6.1:1. Dark: muted on surface 6.8:1, on chip 5.6:1; accent on chip 6.4:1; text on accent button 8.8:1. Decorative art is `aria-hidden`.
- Screen readers: greeting is the `h1`, and each section has an `h2`. Tiles and rows are buttons whose label is the visible text (description as hint). Mark items read e.g. "Isaiah 40:31, highlight, But they that wait…". The language chip has an explicit label in the current UI language, and its visible text carries `lang` for correct pronunciation.
- Highlight colour is never the only signal (there is always an icon and a type label).
- Sepia: same layout with the sepia palette (`--wash` = `#F1E6CF`).

## Mapping onto the code
**Mobile (`apps/mobile`)**
- `App.tsx`: render `<Home/>` first. Add a minimal `screen: 'home' | 'reader'` state to the settings context, or a stack, with no new dependency.
- New `src/Home.tsx`: a ScrollView with the blocks above. It reuses `useSettings` (colors, s, set), `useMarks` + `listMarks`, `store.chapter` (verse text), `dailyVerseKey`, `bookName`, `t`, `parseReference`.
- Reuses the existing sheets unchanged: `BookPicker`, `SearchSheet`, `MarksSheet`, `SettingsSheet`, `VersionSheet`, `CrossRefsSheet`, `OriginalSheet`. The `Panel` union moves to a small shared hook so Home and Reader can both open them.
- `Reader.tsx`: add a Home button (⌂, 48px) at the start of the header, and accept an initial panel/verse.
- `settings.tsx`: add `seenSetup: boolean`. `theme.ts`: add an optional `wash` per palette.

**Web (`apps/web`)**
- `app/page.tsx`: replace `DailyVerse + AppPreviewLink + BookIndex` with `Welcome`, `GoTo`, `ContinueCard`, `DailyVerse` (extended with Share/Open), `QuickTiles`, `MarksPreview` (reusing `lib/marks.ts` + `MyMarks` item markup), `StudyTools`, `BookIndex` (unchanged), and a footer.
- `Toolbar.tsx`: add a `hideGoto` prop and the language chip. Remove `AppPreviewLink` from home and turn it into the footer link.
- `globals.css`: new `.welcome .goto-lg .card .tile .row .marks-preview .free` classes, reusing the existing variables, `.daily`, `.mark-item`, `.dot` and `.hl-*`. Add `--wash` per theme.

**Core (`packages/core/src/i18n.ts`)**: add the new keys above, in both `en` and `ta`. Add a `greetingKey(date)` helper next to `dailyVerse.ts` so both apps share the time bands.

## Open questions
- Whether the web greeting should run client-side only, to avoid a hydration mismatch on the static export. Recommended: render a neutral "Welcome" on the server, then swap it in on mount.
- For Cross-references and Original opened from Home, the default verse could instead be the verse of the day. The current choice is the continue-reading verse.
