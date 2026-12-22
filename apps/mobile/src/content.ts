import { compactStore, type CompactPack, type Manifest, type XrefData } from '@bible/core';
import { loadVersionPack } from './remote';
import { offersLang, VARIANT_ID } from './variant';

// Only the Bibles in this app's languages (the English app has no Tamil versions).
const fullManifest = require('../assets/content/manifest.json') as Manifest;
const manifest: Manifest = { ...fullManifest, versions: fullManifest.versions.filter((v) => offersLang(v.lang)) };

// Two Bibles ship inside the app, so it reads fully offline from first launch: Tamil IRV and KJV in the Tamil
// app, KJV and BSB in the others (tools/pipeline/sync_mobile.py picks them per app). Every other version
// downloads the first time it's opened and is kept on the device after that.
const slots = require('../assets/content/bundled.json') as Record<'pack-1' | 'pack-2', string>;
const bundled: Record<string, () => CompactPack> = {
  [slots['pack-1']]: () => require('../assets/content/pack-1.json'),
  [slots['pack-2']]: () => require('../assets/content/pack-2.json'),
};
const packs: Record<string, () => CompactPack | Promise<CompactPack>> = Object.fromEntries(
  manifest.versions.map((v) => [v.id, bundled[v.id] ?? (() => loadVersionPack(v.id))]),
);
export const isBundled = (id: string) => id in bundled;

export const store = compactStore(manifest, packs);
export const upcoming = manifest.upcoming ?? [];
/** The Bible a new reader starts in: the Tamil app opens in Tamil IRV. */
export const DEFAULT_VERSION = VARIANT_ID === 'ta' ? 'tairv' : 'kjv';

// Cross-references (OpenBible.info, CC BY): one bundled file, parsed on first use.
let xrefs: XrefData | null = null;
export const getXrefs = (): XrefData => (xrefs ??= require('../assets/content/xrefs-all.json') as XrefData);
