import { BOOKS } from '@bible/core';
import type { MetadataRoute } from 'next';
import { manifest } from '@/lib/content';
import { absolute } from '@/lib/site';

export const dynamic = 'force-static';

/** Every chapter of every version, plus the main pages (about 4,800 URLs). */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = ['/', '/search/', '/meditation/', '/about/', '/privacy/', '/terms/', '/credits/', '/accessibility/'].map((p) => ({ url: absolute(p), changeFrequency: 'weekly', priority: p === '/' ? 1 : 0.5 }));
  for (const v of manifest.versions) {
    pages.push({ url: absolute(`/${v.id}/`), changeFrequency: 'monthly', priority: 0.8 });
    for (const b of BOOKS)
      for (let c = 1; c <= b.verses.length; c++) pages.push({ url: absolute(`/${v.id}/${b.osis.toLowerCase()}/${c}/`), changeFrequency: 'yearly', priority: 0.6 });
  }
  return pages;
}
