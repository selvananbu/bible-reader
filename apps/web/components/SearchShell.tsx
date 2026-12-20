'use client';
import type { VersionInfo } from '@bible/core';
import { useSearchParams } from 'next/navigation';
import { usePrefs } from '@/lib/prefs';
import { Search } from './Search';
import { Toolbar } from './Toolbar';

type Upcoming = Pick<VersionInfo, 'id' | 'abbrev' | 'name' | 'lang'>;

/** Keeps the toolbar's version in step with the version being searched (?v=). */
export function SearchShell({ versions, upcoming }: { versions: VersionInfo[]; upcoming: Upcoming[] }) {
  const params = useSearchParams();
  const p = usePrefs();
  const id = params.get('v') ?? p.currentVersion ?? versions[0]!.id;
  const versionId = versions.some((v) => v.id === id) ? id : versions[0]!.id;
  return (
    <>
      <Toolbar versionId={versionId} versions={versions} upcoming={upcoming} hideGoto />
      <Search versions={versions} />
    </>
  );
}
