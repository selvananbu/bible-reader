import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BookIndex } from '@/components/BookIndex';
import { Toolbar } from '@/components/Toolbar';
import { manifest } from '@/lib/content';

export function generateStaticParams() {
  return manifest.versions.map((v) => ({ version: v.id }));
}
export const dynamicParams = false;

/** Each Bible's book list has its own title and description (not the home page's), in the Bible's language. */
export async function generateMetadata({ params }: { params: Promise<{ version: string }> }): Promise<Metadata> {
  const { version } = await params;
  const v = manifest.versions.find((x) => x.id === version);
  if (!v) return {};
  const ta = v.lang === 'ta';
  const title = ta ? `தமிழ் வேதாகமம் (${v.abbrev}) – புத்தகங்கள்` : `${v.name} (${v.abbrev}) – All books`;
  const description = ta
    ? `தமிழ் வேதாகமம் (${v.abbrev}) இணையத்தில் வாசியுங்கள்: பழைய ஏற்பாடு, புதிய ஏற்பாடு – எல்லா 66 புத்தகங்களும். இலவசம், விளம்பரம் இல்லை.`
    : `Read the ${v.name} (${v.abbrev}) online: all 66 books of the Old and New Testament. Free, no ads, no sign-in.`;
  return { title, description, alternates: { canonical: `/${v.id}/` } };
}

export default async function VersionIndex({ params }: { params: Promise<{ version: string }> }) {
  const { version } = await params;
  const v = manifest.versions.find((x) => x.id === version);
  if (!v) notFound();
  return (
    <>
      <Toolbar versionId={v.id} versions={manifest.versions} upcoming={manifest.upcoming ?? []} />
      <main>
        <h1 className="ref">{v.name}</h1>
        <BookIndex versionId={v.id} />
      </main>
    </>
  );
}
