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
