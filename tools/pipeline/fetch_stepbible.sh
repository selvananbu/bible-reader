#!/usr/bin/env bash
# Downloads the STEPBible-Data files used by build_original.py at a pinned commit, so builds are repeatable.
# Licence: CC BY 4.0. Credit "STEP Bible" linked to www.STEPBible.org.
set -euo pipefail
COMMIT="${STEPBIBLE_COMMIT:-5de0a47f35f0fc13dfe1430d104e5db8a4285f9c}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DEST="$ROOT/content/sources/original"

if [ -f "$DEST/COMMIT" ] && [ "$(cat "$DEST/COMMIT")" = "$COMMIT" ] && ls "$DEST"/TAHOT-*.txt "$DEST"/TIPNR.txt >/dev/null 2>&1; then
  echo "STEPBible data already at $COMMIT"
  exit 0
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
git -C "$TMP" init -q
git -C "$TMP" remote add origin https://github.com/STEPBible/STEPBible-Data.git
git -C "$TMP" config core.sparseCheckout true
printf '%s\n' '/Translators Amalgamated OT+NT/TAHOT*' '/Translators Amalgamated OT+NT/TAGNT*' '/Lexicons/TBESH*' '/Lexicons/TBESG*' '/Proper Nouns/TIPNR*' > "$TMP/.git/info/sparse-checkout"
git -C "$TMP" fetch -q --depth 1 --filter=blob:none origin "$COMMIT"
git -C "$TMP" checkout -q FETCH_HEAD

mkdir -p "$DEST"
rm -f "$DEST"/*.txt
for f in "$TMP/Translators Amalgamated OT+NT/"TAHOT* "$TMP/Translators Amalgamated OT+NT/"TAGNT* "$TMP/Lexicons/"TBESH* "$TMP/Lexicons/"TBESG* "$TMP/Proper Nouns/"TIPNR*; do
  name="$(basename "$f" | sed -E 's/ - Translators.*//; s/ /-/g').txt"
  cp "$f" "$DEST/$name"
done
echo "$COMMIT" > "$DEST/COMMIT"
ls "$DEST"
