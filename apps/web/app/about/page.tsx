import type { Metadata } from 'next';
import Link from 'next/link';
import { ByLang } from '@/components/ByLang';
import { ProsePage } from '@/components/ProsePage';
import { PLAY_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About Dawnward',
  description: 'Dawnward is a free Bible app in English and Tamil, with no ads and no sign-in, made for readers of every age.',
  alternates: { canonical: '/about/' },
};

const MAIL = <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>;

/** Who makes Dawnward, why it is free, and how to get in touch. In the reader's chosen language. */
export default function AboutPage() {
  return (
    <ProsePage>
      <ByLang
        en={
          <>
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
              The Android app works offline once installed.{' '}
              <a href={PLAY_URL} target="_blank" rel="noopener">
                Get it on Google Play
              </a>
              . A Tamil app will follow.
            </p>
            <h2>Who makes it</h2>
            <p>
              Dawnward is designed and built by Anbu Selvan John Bosco, a software architect in Chennai, India. The Bible texts and study data come from
              the publishers and scholars listed on <Link href="/credits/">Bible texts and credits</Link>.
            </p>
            <h2>Contact</h2>
            <p>Questions, ideas, or a mistake in the text? Email {MAIL}. We read every message.</p>
          </>
        }
        ta={
          <>
            <h1>Dawnward பற்றி</h1>
            <p>
              Dawnward என்பது ஆங்கிலத்திலும் தமிழிலும் தினமும் வாசிப்பதற்கான வேதாகமம். இது இலவசம்; விளம்பரம் இல்லை; உள்நுழையச் சொல்லி ஒருபோதும் கேட்காது.
              பெரிய, தெளிவான எழுத்துகளையும் எளிய திரைகளையும் விரும்புவோர் உட்பட, எல்லா வயதினருக்காகவும் உருவாக்கப்பட்டது.
            </p>
            <h2>நீங்கள் என்ன செய்யலாம்</h2>
            <ul>
              <li>கிங் ஜேம்ஸ் பதிப்பு, பெரியன் ஸ்டாண்டர்ட் பைபிள், இரண்டு தமிழ் மொழிபெயர்ப்புகளை வாசிக்கலாம்; விரும்பினால் அருகருகே ஒப்பிட்டும் வாசிக்கலாம்.</li>
              <li>வண்ணக்குறி இடலாம், புத்தகக்குறி வைக்கலாம், குறிப்புகள் எழுதலாம். அவை உங்கள் சாதனத்திலேயே இருக்கும்.</li>
              <li>ஒரு வசனத்தின் குறுக்குக் குறிப்புகள், மூல எபிரேய கிரேக்கச் சொற்கள், அதில் வரும் நபர்கள் இடங்கள் ஆகியவற்றைப் பார்க்கலாம்.</li>
              <li>ஒரு வசனத்தோடும் சிறு தியானத்தோடும் நாளைத் தொடங்கலாம்.</li>
            </ul>
            <h2>ஏன் இலவசம்</h2>
            <p>
              Dawnward ஒரு தனிப்பட்ட ஊழியத் திட்டம். விளம்பரங்கள், கட்டண வசதிகள், கண்காணிப்பு எதுவும் இல்லை; அவற்றைச் சேர்க்கும் திட்டமும் இல்லை. உங்கள்
              தரவைச் சேமிக்கும் சர்வர்கள் இல்லாததால் இதை நடத்தக் குறைந்த செலவே ஆகிறது: நீங்கள் சேமிப்பவை அனைத்தும் உங்களிடமே இருக்கும்.
            </p>
            <h2>செயலியைப் பெறுங்கள்</h2>
            <p>
              Android செயலியை நிறுவிய பின் இணையம் இல்லாமலும் இயங்கும்.{' '}
              <a href={PLAY_URL} target="_blank" rel="noopener">
                Google Play-இல் பெறுங்கள்
              </a>
              . தமிழ்ச் செயலி விரைவில் வரும்.
            </p>
            <h2>உருவாக்கியவர்</h2>
            <p>
              Dawnward-ஐ வடிவமைத்து உருவாக்கியவர் இந்தியாவின் சென்னையைச் சேர்ந்த மென்பொருள் கட்டமைப்பாளர் அன்பு செல்வன் ஜான் போஸ்கோ. வேதாகம உரைகளும்
              ஆய்வுத் தரவுகளும் <Link href="/credits/">வேதாகம உரைகளும் நன்றியும்</Link> பக்கத்தில் பட்டியலிடப்பட்ட பதிப்பாளர்களிடமிருந்தும் அறிஞர்களிடமிருந்தும்
              வருகின்றன.
            </p>
            <h2>தொடர்புக்கு</h2>
            <p>கேள்விகள், யோசனைகள், அல்லது உரையில் பிழை கண்டீர்களா? {MAIL} என்ற முகவரிக்கு மின்னஞ்சல் அனுப்புங்கள். ஒவ்வொரு செய்தியையும் வாசிக்கிறோம்.</p>
          </>
        }
      />
    </ProsePage>
  );
}
