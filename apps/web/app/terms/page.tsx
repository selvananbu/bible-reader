import type { Metadata } from 'next';
import Link from 'next/link';
import { ProsePage } from '@/components/ProsePage';

export const metadata: Metadata = {
  title: 'Terms of use',
  description: 'The terms for using the Dawnward Bible website and apps: free, no account, no ads.',
  alternates: { canonical: '/terms/' },
};

/** Terms of use for the website and the phone apps. Plain language; the developer is in India. */
export default function TermsPage() {
  return (
    <ProsePage>
      <h1>Terms of use</h1>
      <p className="updated">Last updated: 21 December 2026</p>
      <p>
        These terms cover the Dawnward Bible website and the Dawnward apps (&ldquo;Dawnward&rdquo;). Dawnward is made by Anbu Selvan John Bosco, an
        individual developer in Chennai, India (&ldquo;we&rdquo;). By using Dawnward you agree to these terms. If you don&rsquo;t agree, please
        don&rsquo;t use it.
      </p>

      <h2>1. Free, with no account</h2>
      <p>
        Dawnward is free. There are no ads, no subscriptions and no in-app purchases, and you don&rsquo;t need an account. We may add features,
        change them or stop offering Dawnward at any time. If we ever decide to charge for something, we will say so clearly first, and these terms
        will be updated.
      </p>

      <h2>2. The Bible texts</h2>
      <p>
        The Bible translations belong to their publishers or are in the public domain. Each one is shown under its own licence, listed on{' '}
        <Link href="/credits/">Bible texts and credits</Link>. When you copy or share a verse, Dawnward adds the credit line the licence asks for.
        If you reuse larger parts of a licensed translation, follow that translation&rsquo;s licence. For example, texts under Creative Commons
        Attribution-ShareAlike must keep their credit and be shared under the same licence.
      </p>

      <h2>3. Study helps</h2>
      <p>
        Cross-references, Hebrew and Greek word details, people and places, and &ldquo;Did you know?&rdquo; cards are offered to help you study.
        They come from the sources listed on the credits page, and some descriptions were written with the help of AI and checked by people. They
        can still contain mistakes, and they are not a substitute for the Bible text itself, your church, or a qualified teacher. Cards that
        haven&rsquo;t been reviewed yet are marked as drafts.
      </p>

      <h2>4. Your highlights and notes</h2>
      <p>
        Your highlights, bookmarks, notes and settings are saved only on your device. We never receive them, so we can&rsquo;t recover them if they
        are lost. Use Export in My marks to keep a copy. More detail is in the <Link href="/privacy/">privacy policy</Link>.
      </p>

      <h2>5. Fair use of Dawnward</h2>
      <p>Please don&rsquo;t:</p>
      <ul>
        <li>try to break, overload or get around the security of the website or apps;</li>
        <li>copy Dawnward and present it as your own, or use the Dawnward name or logo in a way that suggests we made or endorse something we didn&rsquo;t;</li>
        <li>use Dawnward to break the law or to harm anyone.</li>
      </ul>

      <h2>6. Our name, logo and design</h2>
      <p>
        The Dawnward name, logo, app design and the text we wrote ourselves belong to the developer. The Bible texts and study data belong to their
        owners, as listed on the credits page.
      </p>

      <h2>7. Other websites and app stores</h2>
      <p>
        Dawnward links to other websites, such as the sources on the credits page, and is offered through app stores such as Google Play. Those are
        run by others under their own terms, and we aren&rsquo;t responsible for them.
      </p>

      <h2>8. No warranty</h2>
      <p>
        Dawnward is provided &ldquo;as is&rdquo;. We work to keep it accurate and available, but we can&rsquo;t promise it will always work, be free
        of errors, or be available offline on every device.
      </p>

      <h2>9. Limits on our responsibility</h2>
      <p>
        As far as the law allows, we are not responsible for any loss that comes from using Dawnward or from being unable to use it, including lost
        highlights or notes. Nothing in these terms removes rights you have under consumer protection law that cannot be removed.
      </p>

      <h2>10. Changes to these terms</h2>
      <p>
        If we change these terms, we will update this page and the date at the top. If you keep using Dawnward after a change, the new terms apply.
      </p>

      <h2>11. Law</h2>
      <p>These terms are governed by the laws of India. Any dispute will be handled by the courts in Chennai, Tamil Nadu.</p>

      <h2>12. Copyright concerns and complaints</h2>
      <p>
        If you believe something in Dawnward uses your work without permission, is wrong, or breaks these terms, email{' '}
        <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>. Tell us what it is and where you saw it. We will acknowledge your
        message and aim to resolve it within 15 days.
      </p>

      <h2>13. Contact</h2>
      <p>
        Anbu Selvan John Bosco, Chennai, Tamil Nadu, India. Email: <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>
      </p>

      <section className="summary-ta" lang="ta">
        <h2>பயன்பாட்டு விதிமுறைகள் (சுருக்கம்)</h2>
        <p>
          Dawnward இலவசம்; விளம்பரம் இல்லை; கணக்கு தேவையில்லை. வேதாகம மொழிபெயர்ப்புகள் அவற்றின் பதிப்பாளர்களுக்குச் சொந்தமானவை அல்லது பொதுக்
          களத்தில் உள்ளவை; ஒவ்வொன்றும் அதன் உரிமத்தின்படி காட்டப்படுகிறது. ஆய்வு உதவிகளில் பிழைகள் இருக்கலாம். உங்கள் குறிப்புகள் உங்கள் சாதனத்தில்
          மட்டுமே சேமிக்கப்படுகின்றன; அவற்றின் நகலை நீங்களே வைத்துக்கொள்ளுங்கள். இந்த விதிமுறைகள் இந்தியச் சட்டத்தின்படி அமையும். கேள்விகள் அல்லது
          புகார்களுக்கு: <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>.
        </p>
      </section>
    </ProsePage>
  );
}
