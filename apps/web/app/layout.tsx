import '@fontsource/noto-sans-tamil/400.css';
import '@fontsource/noto-sans-tamil/700.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { noFlash } from '@/lib/noflash';
import { BootDone } from '@/components/BootDone';
import { BottomNav } from '@/components/BottomNav';
import { HeaderSearch } from '@/components/HeaderSearch';
import { manifest } from '@/lib/content';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: { default: 'Dawnward · The Bible in English and Tamil · தமிழ் வேதாகமம் · Free, no ads', template: '%s · Dawnward' },
  description:
    'Read the Holy Bible in English (KJV, BSB) and Tamil (தமிழ் வேதாகமம்: IRV, TCV). Free, no ads, no sign-in; the Android app works offline. Verse of the day, search, highlights, notes, cross-references and Hebrew/Greek.',
  keywords: ['Tamil Bible', 'தமிழ் வேதாகமம்', 'Bible online', 'KJV', 'Tamil Bible online', 'Bible app', 'verse of the day', 'பரிசுத்த வேதாகமம்'],
  applicationName: 'Dawnward',
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Dawnward', title: 'Dawnward · The Bible in English and Tamil · Free, no ads', url: '/', locale: 'en_IN', alternateLocale: ['ta_IN'] },
  twitter: { card: 'summary' },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="system" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlash(manifest.versions[0]!.id) }} />
      </head>
      <body>
        {children}
        <BootDone />
        <BottomNav defaultVersion={manifest.versions[0]!.id} />
        <HeaderSearch defaultVersion={manifest.versions[0]!.id} />
      </body>
    </html>
  );
}
