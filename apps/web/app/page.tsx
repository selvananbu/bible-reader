import { HomeFooter } from '@/components/HomeFooter';
import { Home } from '@/components/Home';
import { Toolbar } from '@/components/Toolbar';
import { manifest } from '@/lib/content';

export default function HomePage() {
  return (
    <>
      <Toolbar versionId={manifest.versions[0]!.id} versions={manifest.versions} upcoming={manifest.upcoming ?? []} hideGoto />
      <Home versions={manifest.versions} />
      <HomeFooter />
    </>
  );
}
