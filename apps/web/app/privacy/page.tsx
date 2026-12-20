import type { Metadata } from 'next';
import { Toolbar } from '@/components/Toolbar';
import { manifest } from '@/lib/content';

export const metadata: Metadata = { title: 'Privacy policy', alternates: { canonical: '/privacy/' } };

/** Privacy policy for the website and the phone app (linked from the store listings). */
export default function PrivacyPage() {
  return (
    <>
      <Toolbar versionId={manifest.versions[0]!.id} versions={manifest.versions} upcoming={manifest.upcoming ?? []} hideGoto />
      <main className="prose-page">
        <h1>Privacy policy</h1>
        <p>Last updated: 18 December 2026</p>
        <p>
          The Firstlight Bible apps and this website are free and have no ads. We don&rsquo;t ask you to sign in, and we don&rsquo;t collect, sell or share any
          personal information.
        </p>
        <h2>What stays on your device</h2>
        <p>
          Your highlights, bookmarks, notes, reading position and settings (language, text size, theme, reminder time) are saved only on your
          phone or in your browser. They are never sent to us. Deleting the app, or clearing the website&rsquo;s data in your browser, removes them.
          You can export them yourself from My marks.
        </p>
        <h2>What the app downloads</h2>
        <p>
          The first time you open a Tamil Bible, the original Hebrew and Greek, or people and places, the app downloads that text from this website
          and keeps it on your device so it works offline afterwards. Like any website, our host (GitHub Pages) may keep standard technical logs,
          such as IP addresses, for security; we don&rsquo;t use them to identify you.
        </p>
        <h2>Daily verse reminders</h2>
        <p>
          If you turn on the daily verse, the reminders are scheduled on your phone itself. No push service or account is involved. You can turn them
          off in the app&rsquo;s Settings or in your phone&rsquo;s settings.
        </p>
        <h2>No analytics, no tracking</h2>
        <p>The app and website use no analytics, advertising or tracking tools, and no cookies beyond what your browser needs to save your settings.</p>
        <h2>Children</h2>
        <p>The app is suitable for all ages and collects no information from anyone, including children.</p>
        <h2>Contact</h2>
        <p>Developer: Anbu Selvan John Bosco. Questions about this policy: <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>.</p>
        <hr />
        <h2 lang="ta">தனியுரிமைக் கொள்கை (சுருக்கம்)</h2>
        <p lang="ta">
          இந்தச் செயலியும் இணையதளமும் இலவசம்; விளம்பரம் இல்லை; உள்நுழைவு தேவையில்லை. உங்கள் வண்ணங்கள், புத்தகக்குறிகள், குறிப்புகள், அமைப்புகள் அனைத்தும் உங்கள்
          சாதனத்திலேயே இருக்கும்; எங்களுக்கு அனுப்பப்படுவதில்லை. எந்தத் தனிப்பட்ட தகவலையும் நாங்கள் சேகரிப்பதில்லை, விற்பதில்லை, பகிர்வதில்லை.
        </p>
      </main>
    </>
  );
}
