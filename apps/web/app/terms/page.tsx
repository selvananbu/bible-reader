import type { Metadata } from 'next';
import Link from 'next/link';
import { ByLang } from '@/components/ByLang';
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
      <ByLang
        en={
          <>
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
          </>
        }
        ta={
        <>
            <h1>பயன்பாட்டு விதிமுறைகள்</h1>
            <p className="updated">கடைசியாகப் புதுப்பிக்கப்பட்டது: 21 டிசம்பர் 2026</p>
            <p>
              இந்த விதிமுறைகள் Dawnward வேதாகம இணையதளத்துக்கும் Dawnward செயலிகளுக்கும் (&ldquo;Dawnward&rdquo;) பொருந்தும். Dawnward-ஐ இந்தியாவின் சென்னையைச்
              சேர்ந்த தனிப்பட்ட மென்பொருள் உருவாக்குநர் அன்பு செல்வன் ஜான் போஸ்கோ (&ldquo;நாங்கள்&rdquo;) உருவாக்கியுள்ளார். Dawnward-ஐப் பயன்படுத்துவதன் மூலம் இந்த
              விதிமுறைகளை ஏற்றுக்கொள்கிறீர்கள். ஏற்கவில்லை என்றால், தயவுசெய்து பயன்படுத்த வேண்டாம்.
            </p>

            <h2>1. இலவசம், கணக்கு தேவையில்லை</h2>
            <p>
              Dawnward இலவசம். விளம்பரங்கள், சந்தாக்கள், செயலிக்குள் வாங்குதல்கள் எதுவும் இல்லை; கணக்கும் தேவையில்லை. எந்த நேரத்திலும் புதிய வசதிகளைச் சேர்க்கலாம்,
              மாற்றலாம், அல்லது Dawnward-ஐ நிறுத்தலாம். எதற்காவது கட்டணம் வசூலிக்க முடிவு செய்தால், முதலில் தெளிவாகத் தெரிவிப்போம்; இந்த விதிமுறைகளும் புதுப்பிக்கப்படும்.
            </p>

            <h2>2. வேதாகம உரைகள்</h2>
            <p>
              வேதாகம மொழிபெயர்ப்புகள் அவற்றின் பதிப்பாளர்களுக்குச் சொந்தமானவை அல்லது பொதுக் களத்தில் உள்ளவை. ஒவ்வொன்றும் அதன் சொந்த உரிமத்தின்படி காட்டப்படுகிறது;
              விவரங்கள் <Link href="/credits/">வேதாகம உரைகளும் நன்றியும்</Link> பக்கத்தில் உள்ளன. ஒரு வசனத்தை நகலெடுக்கும்போதோ பகிரும்போதோ, உரிமம் கேட்கும் நன்றிக்
              குறிப்பை Dawnward தானாகவே சேர்க்கிறது. உரிமம் பெற்ற மொழிபெயர்ப்பின் பெரிய பகுதிகளை மீண்டும் பயன்படுத்தினால், அந்த மொழிபெயர்ப்பின் உரிமத்தைப்
              பின்பற்றுங்கள். உதாரணமாக, Creative Commons Attribution-ShareAlike உரிமத்தின் கீழ் உள்ள உரைகளுக்கு நன்றிக் குறிப்பு இருக்க வேண்டும்; அதே உரிமத்தின் கீழ்
              பகிரப்பட வேண்டும்.
            </p>

            <h2>3. ஆய்வு உதவிகள்</h2>
            <p>
              குறுக்குக் குறிப்புகள், எபிரேய கிரேக்கச் சொல் விவரங்கள், நபர்கள் இடங்கள், &ldquo;உங்களுக்குத் தெரியுமா?&rdquo; அட்டைகள் ஆகியவை ஆய்வுக்கு உதவுவதற்காக
              வழங்கப்படுகின்றன. அவை நன்றிப் பக்கத்தில் பட்டியலிடப்பட்ட ஆதாரங்களிலிருந்து வருகின்றன; சில விளக்கங்கள் AI உதவியுடன் எழுதப்பட்டு மனிதர்களால் சரிபார்க்கப்பட்டவை.
              இருந்தாலும் அவற்றில் பிழைகள் இருக்கலாம். அவை வேதாகம உரைக்கோ, உங்கள் சபைக்கோ, தகுதியான போதகருக்கோ மாற்று அல்ல. இன்னும் சரிபார்க்கப்படாத அட்டைகள்
              &ldquo;வரைவு&rdquo; எனக் குறிக்கப்படுகின்றன.
            </p>

            <h2>4. உங்கள் வண்ணக்குறிகளும் குறிப்புகளும்</h2>
            <p>
              உங்கள் வண்ணக்குறிகள், புத்தகக்குறிகள், குறிப்புகள், அமைப்புகள் அனைத்தும் உங்கள் சாதனத்தில் மட்டுமே சேமிக்கப்படுகின்றன. அவை எங்களுக்கு ஒருபோதும்
              வருவதில்லை; எனவே அவை தொலைந்தால் எங்களால் மீட்டெடுக்க முடியாது. நகலை வைத்துக்கொள்ள &ldquo;என் குறிகள்&rdquo; பக்கத்தில் ஏற்றுமதி செய்யுங்கள். மேலும்
              விவரங்கள் <Link href="/privacy/">தனியுரிமைக் கொள்கையில்</Link> உள்ளன.
            </p>

            <h2>5. Dawnward-ஐ முறையாகப் பயன்படுத்துதல்</h2>
            <p>தயவுசெய்து பின்வருவனவற்றைச் செய்ய வேண்டாம்:</p>
            <ul>
              <li>இணையதளத்தையோ செயலிகளையோ உடைக்க, அளவுக்கு மீறிச் சுமையேற்ற, அல்லது அவற்றின் பாதுகாப்பைத் தவிர்க்க முயல்வது;</li>
              <li>Dawnward-ஐ நகலெடுத்து உங்களுடையதாகக் காட்டுவது, அல்லது நாங்கள் உருவாக்காத அல்லது ஆதரிக்காத ஒன்றை நாங்கள் செய்தது போலக் காட்ட Dawnward பெயரையோ சின்னத்தையோ பயன்படுத்துவது;</li>
              <li>சட்டத்தை மீறவோ யாருக்காவது தீங்கு செய்யவோ Dawnward-ஐப் பயன்படுத்துவது.</li>
            </ul>

            <h2>6. எங்கள் பெயர், சின்னம், வடிவமைப்பு</h2>
            <p>
              Dawnward பெயர், சின்னம், செயலியின் வடிவமைப்பு, நாங்களே எழுதிய உரைகள் ஆகியவை உருவாக்குநருக்குச் சொந்தமானவை. வேதாகம உரைகளும் ஆய்வுத் தரவுகளும்
              நன்றிப் பக்கத்தில் பட்டியலிடப்பட்டபடி அவற்றின் உரிமையாளர்களுக்குச் சொந்தமானவை.
            </p>

            <h2>7. பிற இணையதளங்களும் செயலிக் கடைகளும்</h2>
            <p>
              நன்றிப் பக்கத்தில் உள்ள ஆதாரங்கள் போன்ற பிற இணையதளங்களுக்கு Dawnward இணைப்புகள் தருகிறது; Google Play போன்ற செயலிக் கடைகள் வழியாக வழங்கப்படுகிறது. அவை
              மற்றவர்களால் அவர்களின் சொந்த விதிமுறைகளின்படி நடத்தப்படுகின்றன; அவற்றுக்கு நாங்கள் பொறுப்பல்ல.
            </p>

            <h2>8. உத்தரவாதம் இல்லை</h2>
            <p>
              Dawnward &ldquo;உள்ளபடியே&rdquo; வழங்கப்படுகிறது. அது துல்லியமாகவும் எப்போதும் கிடைக்கும்படியும் இருக்க உழைக்கிறோம்; ஆனால் அது எப்போதும் இயங்கும்,
              பிழையின்றி இருக்கும், அல்லது எல்லாச் சாதனங்களிலும் இணையம் இல்லாமல் இயங்கும் என்று உறுதியளிக்க முடியாது.
            </p>

            <h2>9. எங்கள் பொறுப்பின் வரம்புகள்</h2>
            <p>
              சட்டம் அனுமதிக்கும் அளவுக்கு, Dawnward-ஐப் பயன்படுத்துவதாலோ பயன்படுத்த முடியாததாலோ ஏற்படும் எந்த இழப்புக்கும், தொலைந்த வண்ணக்குறிகள் குறிப்புகள்
              உட்பட, நாங்கள் பொறுப்பல்ல. நுகர்வோர் பாதுகாப்புச் சட்டத்தின்படி நீக்க முடியாத உங்கள் உரிமைகளை இந்த விதிமுறைகள் எதுவும் நீக்குவதில்லை.
            </p>

            <h2>10. இந்த விதிமுறைகளில் மாற்றங்கள்</h2>
            <p>
              இந்த விதிமுறைகளை மாற்றினால், இந்தப் பக்கத்தையும் மேலே உள்ள தேதியையும் புதுப்பிப்போம். மாற்றத்துக்குப் பிறகும் Dawnward-ஐப் பயன்படுத்தினால், புதிய
              விதிமுறைகள் பொருந்தும்.
            </p>

            <h2>11. சட்டம்</h2>
            <p>இந்த விதிமுறைகள் இந்தியச் சட்டங்களின்படி அமையும். எந்தத் தகராறும் தமிழ்நாடு, சென்னையில் உள்ள நீதிமன்றங்களால் விசாரிக்கப்படும்.</p>

            <h2>12. பதிப்புரிமைக் கவலைகளும் புகார்களும்</h2>
            <p>
              Dawnward-இல் உள்ள ஏதாவது உங்கள் படைப்பை அனுமதியின்றிப் பயன்படுத்துகிறது, தவறாக உள்ளது, அல்லது இந்த விதிமுறைகளை மீறுகிறது என்று நினைத்தால்,{' '}
              <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a> என்ற முகவரிக்கு மின்னஞ்சல் அனுப்புங்கள். அது என்ன, எங்கே பார்த்தீர்கள் என்று
              குறிப்பிடுங்கள். உங்கள் செய்தியைப் பெற்றதை உறுதிசெய்து, 15 நாட்களுக்குள் தீர்க்க முயல்வோம்.
            </p>

            <h2>13. தொடர்புக்கு</h2>
            <p>
              அன்பு செல்வன் ஜான் போஸ்கோ, சென்னை, தமிழ்நாடு, இந்தியா. மின்னஞ்சல்: <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>
            </p>
          </>
        }
      />
    </ProsePage>
  );
}
