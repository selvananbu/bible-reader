import type { ReactNode } from 'react';
import { manifest } from '@/lib/content';
import { LegalLinks } from './LegalLinks';
import { Toolbar } from './Toolbar';

/** A reading page of plain text (about, privacy, terms, credits, accessibility): the site header, the text, the legal links. */
export function ProsePage({ children }: { children: ReactNode }) {
  return (
    <>
      <Toolbar versionId={manifest.versions[0]!.id} versions={manifest.versions} upcoming={manifest.upcoming ?? []} hideGoto />
      <main className="prose-page">
        {children}
        <LegalLinks />
      </main>
    </>
  );
}
