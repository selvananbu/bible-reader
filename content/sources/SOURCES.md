# Source texts

| File | Origin | Licence |
| --- | --- | --- |
| KJV.csv | github.com/scrollmapper/bible_databases, formats/csv/KJV.csv | Public domain |
| BSB.csv | github.com/scrollmapper/bible_databases, formats/csv/BSB.csv | CC0 (Berean Standard Bible) |
| xrefs/openbible-cross-references.txt | OpenBible.info cross-references (2024-11-04), via github.com/scrollmapper/bible_databases sources/extras | CC BY: credit "OpenBible.info" wherever cross-references are shown |
| original/ (downloaded at build time by tools/pipeline/fetch_stepbible.sh) | STEPBible-Data at commit 5de0a47f: TAHOT (Hebrew OT, Leningrad codex), TAGNT (Greek NT, NA27/28 + TR and other editions), TBESH and TBESG lexicons | CC BY 4.0: credit "STEP Bible" linked to www.STEPBible.org. Changes made are listed at the top of tools/pipeline/build_original.py |
| taov/ (not present) | Bible Society of India, on written permission | All rights reserved |

USFM input: put one .usfm file per book in the folder named by `source.path`.

## People and places (Insights)

- **Source:** STEPBible-Data `TIPNR` (Translators Individualised Proper Names with all References), pinned commit `5de0a47f35f0fc13dfe1430d104e5db8a4285f9c`.
- **Licence:** CC BY 4.0. Credit "STEP Bible" with a link to www.STEPBible.org.
- **Changes we made:** we kept the person, place and group records with their brief and short descriptions, family links, tribe, region and coordinates (taken from the Google Maps link). We turned names into readable form (`Moriah_Mount` → `Mount Moriah`) and indexed every reference by verse. Built by `tools/pipeline/build_insights.py`.
- **Disclosure shown in the app:** "Descriptions written with AI and checked by STEPBible." Treat descriptions as study aids, not authority.

## Tamil: Indian Revised Version (IRV), id `tairv`

- **Source:** eBible.org, `tam2017_usfm.zip` (USFM, source files dated 12 March 2026), downloaded 17 December 2026. Kept: the 66 canonical books. Files in `content/sources/tairv/`, with the publisher's `copr.htm`.
- **Copyright:** © 2017, 2019 Bridge Connectivity Solutions Pvt. Ltd.
- **Licence:** Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0).
- **Changes:** none to the wording. Footnotes, cross-references and section headings are not shown. Revelation 12:17-18 (one joined verse) sits at 12:17, as in the KJV.

## Tamil: Biblica® Open Indian Tamil Contemporary Version™, id `tatcv`

- **Source:** eBible.org, `tamtcv_usfm.zip`, downloaded 17 December 2026. Kept: the 66 canonical books, with `copr.htm`.
- **Copyright:** © 2005, 2020, 2022 Biblica, Inc. "Biblica" is a trademark registered in the United States Patent and Trademark Office by Biblica, Inc. Used with permission.
- **Licence:** CC BY-SA 4.0. The text is shown unchanged, so the Biblica® name is kept as the licence requires (a modified text would have to drop it).
- **Changes:** none to the wording. Footnotes, cross-references and section headings are not shown. Psalm 1:1-2 is one joined verse in this translation: its text is at 1:1 and 1:2 shows "↑".

Both: 3 John 1:15 (a split of the KJV's 1:14) is shown at the end of 1:14, where the KJV has the same words.
