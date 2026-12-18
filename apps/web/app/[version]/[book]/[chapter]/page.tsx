import { BOOKS, chapterCount } from '@bible/core';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Chapter } from '@/components/Chapter';
import { Toolbar } from '@/components/Toolbar';
import { bookBySlug, chapterText, manifest, slugOf } from '@/lib/content';

type Params = { version: string; book: string; chapter: string };

// One static page per chapter per version: 1,189 pages each, indexable by search engines.
export function generateStaticParams(): Params[] {
  return manifest.versions.flatMap((v) =>
    BOOKS.flatMap((b) => b.verses.map((_, i) => ({ version: v.id, book: b.osis.toLowerCase(), chapter: String(i + 1) }))),
  );
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { version, book, chapter } = await params;
  const b = bookBySlug(book);
  const v = manifest.versions.find((x) => x.id === version);
  if (!b || !v) return {};
  const first = chapterText(v.id, b.no, Number(chapter)).find(Boolean) ?? '';
  const ta = v.lang === 'ta';
  // Tamil pages get Tamil titles (people search "யோவான் 3"), with the version name for Bible-specific searches.
  const title = ta ? `${b.name.ta} ${chapter} · தமிழ் வேதாகமம் (${v.abbrev})` : `${b.name.en} ${chapter} (${v.abbrev})`;
  const path = `/${v.id}/${book}/${chapter}/`;
  // The same chapter in the other language versions, for search engines' language matching.
  const other = (lang: 'en' | 'ta') => manifest.versions.find((x) => x.lang === lang);
  const en = other('en');
  const tamil = other('ta');
  return {
    title,
    description: first.slice(0, 155),
    alternates: {
      canonical: path,
      languages: {
        ...(en && { en: `/${en.id}/${book}/${chapter}/` }),
        ...(tamil && { ta: `/${tamil.id}/${book}/${chapter}/` }),
      },
    },
    openGraph: { title, description: first.slice(0, 155), url: path, type: 'article', locale: ta ? 'ta_IN' : 'en_IN' },
  };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { version, book, chapter } = await params;
  const b = bookBySlug(book);
  const v = manifest.versions.find((x) => x.id === version);
  const c = Number(chapter);
  if (!b || !v || !(c >= 1 && c <= chapterCount(b.no))) notFound();

  const link = (bn: number, cn: number) => `/${v.id}/${slugOf(bn)}/${cn}/`;
  const prev = c > 1 ? link(b.no, c - 1) : b.no > 1 ? link(b.no - 1, chapterCount(b.no - 1)) : null;
  const next = c < chapterCount(b.no) ? link(b.no, c + 1) : b.no < 66 ? link(b.no + 1, 1) : null;

  return (
    <>
      <Toolbar versionId={v.id} book={b.no} chapter={c} versions={manifest.versions} upcoming={manifest.upcoming ?? []} />
      <Chapter versionId={v.id} book={b.no} slug={book} chapter={c} verses={chapterText(v.id, b.no, c)} versions={manifest.versions} prev={prev} next={next} />
    </>
  );
}
