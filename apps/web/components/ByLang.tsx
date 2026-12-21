import type { ReactNode } from 'react';

/**
 * A page's text in the reader's chosen language only. Both versions are in the pre-built page and CSS shows the
 * one matching <html lang> (set from saved settings before the first paint), so Tamil readers never see English first.
 */
export function ByLang({ en, ta }: { en: ReactNode; ta: ReactNode }) {
  return (
    <>
      <div lang="en" className="bl-en">{en}</div>
      <div lang="ta" className="bl-ta">{ta}</div>
    </>
  );
}
