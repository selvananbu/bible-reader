import type { Metadata } from 'next';
import { ProsePage } from '@/components/ProsePage';

export const metadata: Metadata = {
  title: 'Accessibility',
  description: 'How Dawnward is made easy to read and use, including for older readers, screen reader users and Tamil readers.',
  alternates: { canonical: '/accessibility/' },
};

/** Accessibility statement: the target, what is built in, known gaps, and how to report a problem. */
export default function AccessibilityPage() {
  return (
    <ProsePage>
      <h1>Accessibility</h1>
      <p className="updated">Last updated: 21 December 2026</p>
      <p>
        We want everyone to be able to read the Bible in Dawnward, whatever their eyesight, age or device. We aim to meet the Web Content
        Accessibility Guidelines (WCAG) 2.2 at level AA on the website and in the apps.
      </p>

      <h2>What is built in</h2>
      <ul>
        <li>Text size from small to very large, and light, dark and sepia themes. By default, Dawnward follows your device&rsquo;s light or dark setting.</li>
        <li>Buttons at least 44 by 44 points, with words next to icons where space allows.</li>
        <li>Every button and control has a spoken label for screen readers, in English and in Tamil.</li>
        <li>Tamil text uses an included Tamil font, so letters display correctly even on devices without one, and Tamil words are never split across lines.</li>
        <li>On the website, everything works with a keyboard, and focus is always visible.</li>
        <li>Animations are reduced when your device asks for reduced motion.</li>
        <li>One tap does one thing: closing a panel never also selects a verse.</li>
      </ul>

      <h2>Known limits</h2>
      <ul>
        <li>Dawnward has not yet had an independent accessibility audit. We test with screen readers and at large text sizes ourselves.</li>
        <li>Some &ldquo;Did you know?&rdquo; cards are in English only for now.</li>
      </ul>

      <h2>Tell us about a problem</h2>
      <p>
        If something is hard to read or use, email <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>. Tell us the page or
        screen, your device, and any assistive technology you use. We aim to reply within 7 days.
      </p>

      <section className="summary-ta" lang="ta">
        <h2>அணுகல்தன்மை</h2>
        <p>
          வயது, பார்வைத்திறன், சாதனம் எதுவாக இருந்தாலும் அனைவரும் Dawnward-இல் வேதாகமத்தை வாசிக்க வேண்டும் என்பதே எங்கள் நோக்கம். எழுத்தின் அளவைப்
          பெரிதாக்கலாம்; வெளிர், இருள், செபியா தோற்றங்கள் உள்ளன; திரை வாசிப்பான்களுக்குத் தமிழிலும் பெயர்கள் உள்ளன. ஏதேனும் சிரமம் இருந்தால்:{' '}
          <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>.
        </p>
      </section>
    </ProsePage>
  );
}
