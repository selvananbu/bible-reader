import type { Metadata } from 'next';
import { ByLang } from '@/components/ByLang';
import { ProsePage } from '@/components/ProsePage';
import { dataCredits, manifest } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Bible texts and credits',
  description: 'The Bible translations and study data in Dawnward, with their copyright and licences.',
  alternates: { canonical: '/credits/' },
};

const LICENCE_LINKS: [RegExp, string][] = [
  [/CC BY-SA 4\.0|Attribution-ShareAlike 4\.0/i, 'https://creativecommons.org/licenses/by-sa/4.0/'],
  [/CC BY 4\.0/i, 'https://creativecommons.org/licenses/by/4.0/'],
  [/^CC BY$/i, 'https://creativecommons.org/licenses/by/4.0/'],
];
const DATA_TITLES: Record<string, { en: string; ta: string }> = {
  original: { en: 'Hebrew and Greek', ta: 'எபிரேயம், கிரேக்கம்' },
  insights: { en: 'People and places', ta: 'நபர்களும் இடங்களும்' },
  xrefs: { en: 'Cross-references', ta: 'குறுக்குக் குறிப்புகள்' },
};
const licenceLink = (text: string) => LICENCE_LINKS.find(([re]) => re.test(text))?.[1];

/** Required credits: every Bible text and dataset that ships, with the licence it is used under (read from the content build). */
export default function CreditsPage() {
  const data = dataCredits();
  const licenceLabel = (lang: 'en' | 'ta') => (lang === 'ta' ? 'உரிமம்' : 'Licence');
  const versions = (lang: 'en' | 'ta') => (
    <dl className="credits">
      {manifest.versions.map((v) => {
        const link = licenceLink(v.licence) ?? licenceLink(v.attribution);
        return (
          <div key={v.id}>
            <dt>
              {v.name.includes(`(${v.abbrev})`) ? v.name : `${v.name} (${v.abbrev})`}
              <span className="lic">{v.licence}</span>
            </dt>
            <dd lang="en">
              {v.attribution}
              {link && (
                <>
                  {' '}
                  <a href={link} rel="license noopener" target="_blank">
                    {licenceLabel(lang)}
                  </a>
                </>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
  const study = (lang: 'en' | 'ta') => (
    <dl className="credits">
      {data.map((d) => {
        const link = licenceLink(d.licence);
        return (
          <div key={d.attribution}>
            <dt>
              {DATA_TITLES[d.key]?.[lang] ?? d.key}
              <span className="lic">{d.licence}</span>
            </dt>
            <dd lang="en">
              {d.attribution}
              {link && (
                <>
                  {' '}
                  <a href={link} rel="license noopener" target="_blank">
                    {licenceLabel(lang)}
                  </a>
                </>
              )}
            </dd>
          </div>
        );
      })}
      <div>
        <dt>{lang === 'ta' ? '“உங்களுக்குத் தெரியுமா?” அட்டைகள்' : '“Did you know?” cards'}</dt>
        <dd>
          {lang === 'ta'
            ? 'Dawnward-க்காக எழுதப்பட்டவை; ஒவ்வொரு அட்டையிலும் அதன் ஆதாரங்கள் உள்ளன. இன்னும் ஒருவரால் சரிபார்க்கப்படாத அட்டைகள் “வரைவு” எனக் குறிக்கப்படுகின்றன.'
            : 'Written for Dawnward, each with its sources listed on the card. Cards not yet reviewed by a person are marked as drafts.'}
        </dd>
      </div>
    </dl>
  );
  const fonts = (lang: 'en' | 'ta') => (
    <dl className="credits">
      <div>
        <dt>
          Noto Sans Tamil<span className="lic">SIL Open Font License 1.1</span>
        </dt>
        <dd>
          {lang === 'ta'
            ? 'Google-உம் Noto திட்டமும் உருவாக்கியது; எல்லாச் சாதனங்களிலும் தமிழ் சரியாகத் தெரிவதற்காகப் பயன்படுத்தப்படுகிறது.'
            : 'By Google and the Noto project, used so Tamil reads correctly on every device.'}{' '}
          <a href="https://openfontlicense.org/" rel="license noopener" target="_blank">
            {licenceLabel(lang)}
          </a>
        </dd>
      </div>
    </dl>
  );
  const MAIL = <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a>;
  return (
    <ProsePage>
      <ByLang
        en={
          <>
            <h1>Bible texts and credits</h1>
            <p className="updated">Last updated: 21 December 2026</p>
            <p>
              Dawnward is free because of the translators, publishers and scholars who have made these texts and data available. This page lists each
              one with the licence it is used under. We show the texts unchanged; for study data, changes are limited to the file format.
            </p>
            <h2>Bible translations</h2>
            {versions('en')}
            <h2>Study data</h2>
            {study('en')}
            <h2>Fonts</h2>
            {fonts('en')}
            <h2>Something missing or wrong?</h2>
            <p>If you hold the rights to a text here and something isn&rsquo;t right, email {MAIL} and we will correct it.</p>
          </>
        }
        ta={
          <>
            <h1>வேதாகம உரைகளும் நன்றியும்</h1>
            <p className="updated">கடைசியாகப் புதுப்பிக்கப்பட்டது: 21 டிசம்பர் 2026</p>
            <p>
              இந்த உரைகளையும் தரவுகளையும் கிடைக்கச் செய்த மொழிபெயர்ப்பாளர்கள், பதிப்பாளர்கள், அறிஞர்கள் காரணமாகவே Dawnward இலவசமாக இருக்கிறது. இந்தப் பக்கம்
              ஒவ்வொன்றையும் அது பயன்படுத்தப்படும் உரிமத்துடன் பட்டியலிடுகிறது. உரைகளை மாற்றமின்றிக் காட்டுகிறோம்; ஆய்வுத் தரவுகளில் கோப்பு வடிவம் மட்டுமே
              மாற்றப்பட்டுள்ளது. உரிமங்கள் கேட்கும்படி, நன்றிக் குறிப்புகள் அவற்றின் மூல மொழியிலேயே தரப்பட்டுள்ளன.
            </p>
            <h2>வேதாகம மொழிபெயர்ப்புகள்</h2>
            {versions('ta')}
            <h2>ஆய்வுத் தரவுகள்</h2>
            {study('ta')}
            <h2>எழுத்துருக்கள்</h2>
            {fonts('ta')}
            <h2>ஏதாவது விடுபட்டுள்ளதா அல்லது தவறாக உள்ளதா?</h2>
            <p>இங்குள்ள ஒரு உரையின் உரிமை உங்களிடம் இருந்து, ஏதாவது சரியாக இல்லை என்றால், {MAIL} என்ற முகவரிக்கு மின்னஞ்சல் அனுப்புங்கள்; திருத்துவோம்.</p>
          </>
        }
      />
    </ProsePage>
  );
}
