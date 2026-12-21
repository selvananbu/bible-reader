import type { Metadata } from 'next';
import Link from 'next/link';
import { ByLang } from '@/components/ByLang';
import { ProsePage } from '@/components/ProsePage';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'Dawnward collects no personal information: no sign-in, no ads, no tracking. Your marks stay on your device.',
  alternates: { canonical: '/privacy/' },
};

const MAIL = <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>;

/** Privacy policy for the website and the phone app (linked from the store listings). In the reader's chosen language. */
export default function PrivacyPage() {
  return (
    <ProsePage>
      <ByLang
        en={
          <>
            <h1>Privacy policy</h1>
            <p className="updated">Last updated: 21 December 2026</p>
            <p>
              The Dawnward Bible apps and this website are free and have no ads. We don&rsquo;t ask you to sign in, and we don&rsquo;t collect, sell or
              share any personal information.
            </p>
            <h2>What stays on your device</h2>
            <p>
              Your highlights, bookmarks, notes, reading position and settings (language, text size, theme, reminder time) are saved only on your phone
              or in your browser. They are never sent to us. Deleting the app, or clearing the website&rsquo;s data in your browser, removes them. You
              can export them yourself from My marks.
            </p>
            <h2>What the app downloads</h2>
            <p>
              The first time you open a Tamil Bible, the original Hebrew and Greek, or people and places, the app downloads that text from this website
              and keeps it on your device so it works offline afterwards. Like any website, our host (GitHub Pages) may keep standard technical logs,
              such as IP addresses, for security; we don&rsquo;t use them to identify you.
            </p>
            <h2>Daily verse reminders</h2>
            <p>
              If you turn on the daily verse, the reminders are scheduled on your phone itself. No push service or account is involved. You can turn
              them off in the app&rsquo;s Settings or in your phone&rsquo;s settings.
            </p>
            <h2>No analytics, no tracking</h2>
            <p>
              The app and website use no analytics, advertising or tracking tools, and no cookies. The website keeps your settings and marks in your
              browser&rsquo;s own storage on your device, which is why there is no cookie banner.
            </p>
            <h2>Your rights</h2>
            <p>
              Because we hold no personal data about you, there is nothing for us to show, correct or delete. Everything Dawnward keeps is on your own
              device, under your control: you can export it from My marks, or delete it by removing the app or clearing the website&rsquo;s data. This
              follows India&rsquo;s Digital Personal Data Protection Act, 2023, and similar laws elsewhere such as the GDPR.
            </p>
            <h2>Changes to this policy</h2>
            <p>
              If Dawnward ever starts to collect any information, we will update this policy before it does, and say so in the app. The date at the top
              shows the latest change. See also the <Link href="/terms/">terms of use</Link>.
            </p>
            <h2>Children</h2>
            <p>The app is suitable for all ages and collects no information from anyone, including children.</p>
            <h2>Contact</h2>
            <p>Developer: Anbu Selvan John Bosco. Questions about this policy: {MAIL}.</p>
          </>
        }
        ta={
          <>
            <h1>தனியுரிமைக் கொள்கை</h1>
            <p className="updated">கடைசியாகப் புதுப்பிக்கப்பட்டது: 21 டிசம்பர் 2026</p>
            <p>
              Dawnward வேதாகமச் செயலிகளும் இந்த இணையதளமும் இலவசம்; விளம்பரம் இல்லை. உள்நுழையச் சொல்லி நாங்கள் கேட்பதில்லை; எந்தத் தனிப்பட்ட தகவலையும்
              சேகரிப்பதில்லை, விற்பதில்லை, பகிர்வதில்லை.
            </p>
            <h2>உங்கள் சாதனத்திலேயே இருப்பவை</h2>
            <p>
              உங்கள் வண்ணக்குறிகள், புத்தகக்குறிகள், குறிப்புகள், வாசிக்கும் இடம், அமைப்புகள் (மொழி, எழுத்து அளவு, தோற்றம், நினைவூட்டல் நேரம்) ஆகியவை உங்கள்
              தொலைபேசியிலோ உலாவியிலோ மட்டுமே சேமிக்கப்படுகின்றன. அவை எங்களுக்கு ஒருபோதும் அனுப்பப்படுவதில்லை. செயலியை நீக்கினாலோ, உலாவியில் இணையதளத்தின்
              தரவை அழித்தாலோ அவை நீங்கிவிடும். &ldquo;என் குறிகள்&rdquo; பக்கத்திலிருந்து நீங்களே அவற்றை ஏற்றுமதி செய்யலாம்.
            </p>
            <h2>செயலி பதிவிறக்குபவை</h2>
            <p>
              தமிழ் வேதாகமம், மூல எபிரேய கிரேக்கம், அல்லது நபர்கள் இடங்கள் ஆகியவற்றை முதல் முறை திறக்கும்போது, செயலி அந்த உரையை இந்த இணையதளத்திலிருந்து
              பதிவிறக்கி உங்கள் சாதனத்தில் வைத்துக்கொள்கிறது; அதன் பிறகு இணையம் இல்லாமலும் இயங்கும். எல்லா இணையதளங்களையும் போல, எங்கள் சேவை வழங்குநர் (GitHub
              Pages) பாதுகாப்புக்காக IP முகவரிகள் போன்ற வழக்கமான தொழில்நுட்பப் பதிவுகளை வைத்திருக்கலாம்; உங்களை அடையாளம் காண நாங்கள் அவற்றைப் பயன்படுத்துவதில்லை.
            </p>
            <h2>தினசரி வசன நினைவூட்டல்கள்</h2>
            <p>
              தினசரி வசனத்தை இயக்கினால், நினைவூட்டல்கள் உங்கள் தொலைபேசியிலேயே அமைக்கப்படுகின்றன. எந்த அறிவிப்புச் சேவையோ கணக்கோ இதில் இல்லை. செயலியின்
              அமைப்புகளிலோ தொலைபேசியின் அமைப்புகளிலோ அவற்றை நிறுத்தலாம்.
            </p>
            <h2>பகுப்பாய்வு இல்லை, கண்காணிப்பு இல்லை</h2>
            <p>
              செயலியும் இணையதளமும் எந்தப் பகுப்பாய்வு, விளம்பர, கண்காணிப்புக் கருவிகளையும் குக்கீகளையும் பயன்படுத்துவதில்லை. இணையதளம் உங்கள் அமைப்புகளையும்
              குறிகளையும் உங்கள் சாதனத்தில் உள்ள உலாவியின் சொந்தச் சேமிப்பிடத்தில் வைக்கிறது; அதனால்தான் குக்கீ அறிவிப்பு இல்லை.
            </p>
            <h2>உங்கள் உரிமைகள்</h2>
            <p>
              உங்களைப் பற்றிய எந்தத் தனிப்பட்ட தரவும் எங்களிடம் இல்லாததால், காட்டவோ திருத்தவோ நீக்கவோ எங்களிடம் எதுவும் இல்லை. Dawnward வைத்திருப்பவை அனைத்தும்
              உங்கள் சாதனத்தில், உங்கள் கட்டுப்பாட்டில் உள்ளன: &ldquo;என் குறிகள்&rdquo; பக்கத்திலிருந்து ஏற்றுமதி செய்யலாம், அல்லது செயலியை நீக்கியோ இணையதளத்
              தரவை அழித்தோ நீக்கலாம். இது இந்தியாவின் டிஜிட்டல் தனிநபர் தரவுப் பாதுகாப்புச் சட்டம், 2023-க்கும், GDPR போன்ற பிற நாட்டுச் சட்டங்களுக்கும் ஏற்ப அமைகிறது.
            </p>
            <h2>இந்தக் கொள்கையில் மாற்றங்கள்</h2>
            <p>
              Dawnward எப்போதாவது ஏதேனும் தகவலைச் சேகரிக்கத் தொடங்கினால், அதற்கு முன்பே இந்தக் கொள்கையைப் புதுப்பித்து, செயலியிலும் தெரிவிப்போம். மேலே உள்ள
              தேதி சமீபத்திய மாற்றத்தைக் காட்டுகிறது. <Link href="/terms/">பயன்பாட்டு விதிமுறைகளையும்</Link> பாருங்கள்.
            </p>
            <h2>குழந்தைகள்</h2>
            <p>இந்தச் செயலி எல்லா வயதினருக்கும் ஏற்றது; குழந்தைகள் உட்பட யாரிடமிருந்தும் எந்தத் தகவலையும் சேகரிப்பதில்லை.</p>
            <h2>தொடர்புக்கு</h2>
            <p>உருவாக்குநர்: அன்பு செல்வன் ஜான் போஸ்கோ. இந்தக் கொள்கை பற்றிய கேள்விகளுக்கு: {MAIL}.</p>
          </>
        }
      />
    </ProsePage>
  );
}
