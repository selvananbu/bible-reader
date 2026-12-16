import type { Metadata } from 'next';
import { Meditation } from '@/components/Meditation';
import { Toolbar } from '@/components/Toolbar';
import { manifest } from '@/lib/content';

export const metadata: Metadata = { title: "Today's meditation" };

export default function MeditationPage() {
  return (
    <>
      <Toolbar versionId={manifest.versions[0]!.id} versions={manifest.versions} upcoming={manifest.upcoming ?? []} hideGoto />
      <Meditation versions={manifest.versions} />
    </>
  );
}
