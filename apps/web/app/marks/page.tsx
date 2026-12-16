import type { Metadata } from 'next';
import { MyMarks } from '@/components/MyMarks';
import { Toolbar } from '@/components/Toolbar';
import { manifest } from '@/lib/content';

export const metadata: Metadata = { title: 'My marks', robots: { index: false } };

export default function MarksPage() {
  return (
    <>
      <Toolbar versionId={manifest.versions[0]!.id} versions={manifest.versions} upcoming={manifest.upcoming ?? []} />
      <MyMarks versions={manifest.versions} />
    </>
  );
}
