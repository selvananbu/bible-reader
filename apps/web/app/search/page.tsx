import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SearchShell } from '@/components/SearchShell';
import { manifest } from '@/lib/content';

export const metadata: Metadata = { title: 'Search', robots: { index: false } };

export default function SearchPage() {
  return (
    <Suspense>
      <SearchShell versions={manifest.versions} upcoming={manifest.upcoming ?? []} />
    </Suspense>
  );
}
