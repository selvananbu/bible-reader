import '@fontsource/noto-sans-tamil/400.css';
import '@fontsource/noto-sans-tamil/700.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { NO_FLASH } from '@/lib/noflash';
import { BottomNav } from '@/components/BottomNav';
import { manifest } from '@/lib/content';

export const metadata: Metadata = {
  title: { default: 'Bible: free, no ads', template: '%s · Bible' },
  description: 'Read the Bible in English and Tamil. Free, no ads, no sign-in.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="system" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH }} />
      </head>
      <body>
        {children}
        <BottomNav defaultVersion={manifest.versions[0]!.id} />
      </body>
    </html>
  );
}
