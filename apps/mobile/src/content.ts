import { compactStore, type CompactPack, type Manifest, type XrefData } from '@bible/core';
import { loadVersionPack } from './remote';
import { offersLang } from './variant';

// Only the Bibles in this app's languages (the English app has no Tamil versions).
const fullManifest = require('../assets/content/manifest.json') as Manifest;
const manifest: Manifest = { ...fullManifest, versions: fullManifest.versions.filter((v) => offersLang(v.lang)) };

// English Bibles ship inside the app, so it reads fully offline from first launch. Every other version in the
// manifest (Tamil ones) downloads the first time it's opened and is kept on the device after that.
const bundled: Record<string, () => CompactPack> = {
  kjv: () => require('../assets/content/kjv.json'),
  bsb: () => require('../assets/content/bsb.json'),
};
const packs: Record<string, () => CompactPack | Promise<CompactPack>> = Object.fromEntries(
  manifest.versions.map((v) => [v.id, bundled[v.id] ?? (() => loadVersionPack(v.id))]),
);
export const isBundled = (id: string) => id in bundled;

export const store = compactStore(manifest, packs);
export const upcoming = manifest.upcoming ?? [];
export const DEFAULT_VERSION = 'kjv';

// Cross-references (OpenBible.info, CC BY): one bundled file, parsed on first use.
let xrefs: XrefData | null = null;
export const getXrefs = (): XrefData => (xrefs ??= require('../assets/content/xrefs-all.json') as XrefData);
