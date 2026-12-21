import type { Metadata } from 'next';
import Link from 'next/link';
import { ProsePage } from '@/components/ProsePage';
import { PLAY_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About Dawnward',
  description: 'Dawnward is a free Bible app in English and Tamil, with no ads and no sign-in, made for readers of every age.',
  alternates: { canonical: '/about/' },
};

/** Who makes Dawnward, why it is free, and how to get in touch. */
export default function AboutPage() {
  return (
    <ProsePage>
      <h1>About Dawnward</h1>
      <p>
        Dawnward is a Bible for reading every day, in English and Tamil. It is free, has no ads, and never asks you to sign in. It is made for
        readers of every age, including those who want large, clear text and simple screens.
      </p>

      <h2>What you can do</h2>
      <ul>
        <li>Read the King James Version, the Berean Standard Bible and two Tamil translations, side by side if you like.</li>
        <li>Highlight, bookmark and add notes. They stay on your device.</li>
        <li>Look up cross-references, the original Hebrew and Greek, and the people and places in a verse.</li>
        <li>Start the day with a verse and a short meditation.</li>
      </ul>

      <h2>Why it is free</h2>
      <p>
        Dawnward is a personal ministry project. There are no ads, no paid features and no tracking, and there are no plans to add them. It costs
        little to run because there are no servers holding your data: everything you save stays with you.
      </p>

      <h2>Get the app</h2>
      <p>
        The Android app works offline once installed. <a href={PLAY_URL} target="_blank" rel="noopener">Get it on Google Play</a>. A Tamil app
        will follow.
      </p>

      <h2>Who makes it</h2>
      <p>
        Dawnward is designed and built by Anbu Selvan John Bosco, a software architect in Chennai, India. The Bible texts and study data come from
        the publishers and scholars listed on <Link href="/credits/">Bible texts and credits</Link>.
      </p>

      <h2>Contact</h2>
      <p>
        Questions, ideas, or a mistake in the text? Email <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>. We read every
        message.
      </p>

      <section className="summary-ta" lang="ta">
        <h2>Dawnward பற்றி</h2>
        <p>
          Dawnward என்பது ஆங்கிலத்திலும் தமிழிலும் தினமும் வாசிப்பதற்கான வேதாகமம். இது இலவசம்; விளம்பரம் இல்லை; உள்நுழைவு தேவையில்லை. எல்லா வயதினருக்காகவும்,
          பெரிய தெளிவான எழுத்துகளுடன் உருவாக்கப்பட்டது. உங்கள் குறிப்புகள் உங்கள் சாதனத்திலேயே இருக்கும். தொடர்புக்கு:{' '}
          <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>.
        </p>
      </section>
    </ProsePage>
  );
}
