// Build-time only (server components): reads the pipeline's packs from disk.
import fs from 'node:fs';
import path from 'node:path';
import { BOOKS, type CompactPack, type Manifest } from '@bible/core';

const DIST = path.resolve(process.cwd(), '../../content/dist');
const packs = new Map<string, CompactPack>();

export const manifest: Manifest = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.json'), 'utf8'));

export function chapterText(versionId: string, book: number, chapter: number): string[] {
  let pack = packs.get(versionId);
  if (!pack) {
    pack = JSON.parse(fs.readFileSync(path.join(DIST, 'packs', `${versionId}.json`), 'utf8')) as CompactPack;
    packs.set(versionId, pack);
  }
  return pack[book - 1]?.[chapter - 1] ?? [];
}

export const bookBySlug = (slug: string) => BOOKS.find((b) => b.osis.toLowerCase() === slug);
export const slugOf = (book: number) => BOOKS[book - 1]!.osis.toLowerCase();
