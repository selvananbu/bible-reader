import type { Metadata } from 'next';
import { ByLang } from '@/components/ByLang';
import { ProsePage } from '@/components/ProsePage';

export const metadata: Metadata = {
  title: 'Accessibility',
  description: 'How Dawnward is made easy to read and use, including for older readers, screen reader users and Tamil readers.',
  alternates: { canonical: '/accessibility/' },
};

const MAIL = <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>;

/** Accessibility statement: the target, what is built in, known gaps, and how to report a problem. In the reader's chosen language. */
export default function AccessibilityPage() {
  return (
    <ProsePage>
      <ByLang
        en={
          <>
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
              If something is hard to read or use, email {MAIL}. Tell us the page or screen, your device, and any assistive technology you use. We aim to
              reply within 7 days.
            </p>
          </>
        }
        ta={
          <>
            <h1>அணுகல்தன்மை</h1>
            <p className="updated">கடைசியாகப் புதுப்பிக்கப்பட்டது: 21 டிசம்பர் 2026</p>
            <p>
              பார்வைத்திறன், வயது, சாதனம் எதுவாக இருந்தாலும் ஒவ்வொருவரும் Dawnward-இல் வேதாகமத்தை வாசிக்க வேண்டும் என்பதே எங்கள் விருப்பம். இணையதளத்திலும்
              செயலிகளிலும் இணைய உள்ளடக்க அணுகல்தன்மை வழிகாட்டுதல்கள் (WCAG) 2.2, AA நிலையை அடைவதே எங்கள் இலக்கு.
            </p>
            <h2>உள்ளமைந்த வசதிகள்</h2>
            <ul>
              <li>எழுத்தின் அளவைச் சிறியது முதல் மிகப் பெரியது வரை மாற்றலாம்; வெளிர், இருள், செபியா தோற்றங்கள் உள்ளன. இயல்பாக, உங்கள் சாதனத்தின் வெளிர் அல்லது இருள் அமைப்பை Dawnward பின்பற்றும்.</li>
              <li>பொத்தான்கள் குறைந்தது 44 × 44 புள்ளிகள் அளவில் இருக்கும்; இடம் இருக்கும் இடங்களில் படக்குறிகளுக்கு அருகில் சொற்களும் இருக்கும்.</li>
              <li>ஒவ்வொரு பொத்தானுக்கும் திரை வாசிப்பான்களுக்கான பெயர் ஆங்கிலத்திலும் தமிழிலும் உள்ளது.</li>
              <li>தமிழ் உரைக்கு உள்ளடக்கப்பட்ட தமிழ் எழுத்துரு பயன்படுகிறது; எனவே தமிழ் எழுத்துரு இல்லாத சாதனங்களிலும் எழுத்துகள் சரியாகத் தெரியும். தமிழ்ச் சொற்கள் வரிகளுக்கு இடையே ஒருபோதும் பிரிக்கப்படுவதில்லை.</li>
              <li>இணையதளத்தில் எல்லாவற்றையும் விசைப்பலகையால் இயக்கலாம்; தேர்ந்தெடுக்கப்பட்ட இடம் எப்போதும் தெரியும்.</li>
              <li>உங்கள் சாதனம் குறைந்த அசைவைக் கேட்டால், அசைவூட்டங்கள் குறைக்கப்படும்.</li>
              <li>ஒரு தட்டல், ஒரே செயல்: ஒரு பலகத்தை மூடும் தட்டல் ஒரு வசனத்தையும் சேர்த்துத் தேர்ந்தெடுக்காது.</li>
            </ul>
            <h2>தெரிந்த குறைகள்</h2>
            <ul>
              <li>Dawnward இன்னும் வெளியாரின் அணுகல்தன்மைத் தணிக்கைக்கு உட்படுத்தப்படவில்லை. திரை வாசிப்பான்களுடனும் பெரிய எழுத்து அளவுகளிலும் நாங்களே சோதிக்கிறோம்.</li>
              <li>சில &ldquo;உங்களுக்குத் தெரியுமா?&rdquo; அட்டைகள் தற்போது ஆங்கிலத்தில் மட்டுமே உள்ளன.</li>
            </ul>
            <h2>சிரமம் இருந்தால் தெரிவியுங்கள்</h2>
            <p>
              ஏதாவது வாசிக்கவோ பயன்படுத்தவோ கடினமாக இருந்தால், {MAIL} என்ற முகவரிக்கு மின்னஞ்சல் அனுப்புங்கள். எந்தப் பக்கம் அல்லது திரை, உங்கள் சாதனம், நீங்கள்
              பயன்படுத்தும் உதவித் தொழில்நுட்பம் ஆகியவற்றைக் குறிப்பிடுங்கள். 7 நாட்களுக்குள் பதிலளிக்க முயல்வோம்.
            </p>
          </>
        }
      />
    </ProsePage>
  );
}
