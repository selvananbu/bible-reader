# "Did you know?" cards: writing and reviewing

Cards live in `content/insights/cards.json`, written by hand. Each card shows in the **Insights** panel for every verse in its `refs`.

## A card

| Field | What goes in it |
|---|---|
| `id` | Short and unique, e.g. `pilate-stone` |
| `category` | `archaeology`, `customs`, `geography`, `history` or `language` |
| `title`, `body` | Plain English, 2–5 sentences. Say what was found, where, when, and where it is now. Name any debate. |
| `refs` | Normal references: `"Acts 18:12-17"`, `"2 Kings 20:20"` |
| `sources` | At least one `https` link: a museum, the excavators, or a scholarly society first; Wikipedia only as a second source |
| `status` | `draft` until a person has checked every fact against the sources, then `reviewed` |
| `reviewedBy` | Who checked it (optional) |
| `ta` | Optional Tamil `{ "title", "body" }`. Without it, Tamil readers see the English with a note. |

## Rules

- Facts only, with sources. No claims that a find "proves the Bible"; say what it shows and leave the reader to think.
- Write in your own words. Quote at most a few words from a source.
- Keep it fair: if scholars disagree (Caiaphas ossuary, Tel Dan), say so in one line.
- Draft cards show a yellow "Draft, not yet reviewed" badge. Before publishing, review them or remove them.

## Build

`npm run content` runs `tools/pipeline/build_cards.py`, which stops with a clear error on a bad reference, a missing source or an unknown status.
