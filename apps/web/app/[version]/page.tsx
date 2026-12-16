import { notFound } from 'next/navigation';
import { BookIndex } from '@/components/BookIndex';
import { Toolbar } from '@/components/Toolbar';
import { manifest } from '@/lib/content';

export function generateStaticParams() {
  return manifest.versions.map((v) => ({ version: v.id }));
}
export const dynamicParams = false;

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
