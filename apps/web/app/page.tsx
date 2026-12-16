import { BookIndex } from '@/components/BookIndex';
import { AppPreviewLink } from '@/components/AppPreviewLink';
import { DailyVerse } from '@/components/DailyVerse';
import { Toolbar } from '@/components/Toolbar';
import { manifest } from '@/lib/content';

export default function Home() {
  const first = manifest.versions[0]!;
  return (
    <>
      <Toolbar versionId={first.id} versions={manifest.versions} upcoming={manifest.upcoming ?? []} />
      <main>
        <DailyVerse versions={manifest.versions} />
        <AppPreviewLink />
        <BookIndex versionId={first.id} />
      </main>
    </>
  );
}
