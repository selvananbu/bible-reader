import type { Metadata } from 'next';
import Link from 'next/link';
import { ByLang } from '@/components/ByLang';
import { OpenSearchButton } from '@/components/OpenSearchButton';
import { ProsePage } from '@/components/ProsePage';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

/** 404: say plainly what happened and give the ways back in. In the reader's chosen language. */
export default function NotFound() {
  const links = (home: string, search: string) => (
    <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <Link className="chip" href="/">{home}</Link>
      <OpenSearchButton label={search} />
    </p>
  );
  return (
    <ProsePage>
      <ByLang
        en={
          <>
            <h1>This page isn&rsquo;t here</h1>
            <p>The link may be old or mistyped. You can go back to the home page, or search the Bible for the verse or words you wanted.</p>
            {links('Home', 'Search the Bible')}
          </>
        }
        ta={
          <>
            <h1>இந்தப் பக்கம் இல்லை</h1>
            <p>இணைப்பு பழையதாகவோ தவறாகத் தட்டச்சு செய்யப்பட்டதாகவோ இருக்கலாம். முகப்புப் பக்கத்துக்குத் திரும்பலாம், அல்லது நீங்கள் தேடிய வசனத்தையோ சொற்களையோ வேதாகமத்தில் தேடலாம்.</p>
            {links('முகப்பு', 'வேதாகமத்தில் தேடு')}
          </>
        }
      />
    </ProsePage>
  );
}
