import type { Metadata } from 'next';
import Link from 'next/link';
import { ProsePage } from '@/components/ProsePage';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

/** 404: say plainly what happened and give the ways back in. */
export default function NotFound() {
  return (
    <ProsePage>
      <h1>This page isn&rsquo;t here</h1>
      <p>The link may be old or mistyped. You can go back to the home page, or search the Bible for the verse or words you wanted.</p>
      <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <Link className="chip" href="/">Home</Link>
        <Link className="chip" href="/search/">Search the Bible</Link>
      </p>
      <p lang="ta">இந்தப் பக்கம் இல்லை. முகப்புப் பக்கத்துக்குச் செல்லுங்கள் அல்லது வேதாகமத்தில் தேடுங்கள்.</p>
    </ProsePage>
  );
}
