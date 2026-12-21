import type { Metadata } from 'next';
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
const licenceLink = (text: string) => LICENCE_LINKS.find(([re]) => re.test(text))?.[1];

/** Required credits: every Bible text and dataset that ships, with the licence it is used under (read from the content build). */
export default function CreditsPage() {
  const data = dataCredits();
  return (
    <ProsePage>
      <h1>Bible texts and credits</h1>
      <p className="updated">Last updated: 21 December 2026</p>
      <p>
        Dawnward is free because of the translators, publishers and scholars who have made these texts and data available. This page lists each
        one with the licence it is used under. We show the texts unchanged; for study data, changes are limited to the file format.
      </p>

      <h2>Bible translations</h2>
      <dl className="credits">
        {manifest.versions.map((v) => {
          const link = licenceLink(v.licence) ?? licenceLink(v.attribution);
          return (
            <div key={v.id}>
              <dt>
                {v.name} ({v.abbrev})
                <span className="lic">{v.licence}</span>
              </dt>
              <dd>
                {v.attribution}
                {link && (
                  <>
                    {' '}
                    <a href={link} rel="license noopener" target="_blank">
                      Licence
                    </a>
                  </>
                )}
              </dd>
            </div>
          );
        })}
      </dl>

      <h2>Study data</h2>
      <dl className="credits">
        {data.map((d) => {
          const link = licenceLink(d.licence);
          return (
            <div key={d.attribution}>
              <dt>
                {d.attribution.split(':')[0]}
                <span className="lic">{d.licence}</span>
              </dt>
              <dd>
                {d.attribution}
                {link && (
                  <>
                    {' '}
                    <a href={link} rel="license noopener" target="_blank">
                      Licence
                    </a>
                  </>
                )}
              </dd>
            </div>
          );
        })}
        <div>
          <dt>&ldquo;Did you know?&rdquo; cards</dt>
          <dd>Written for Dawnward, each with its sources listed on the card. Cards not yet reviewed by a person are marked as drafts.</dd>
        </div>
      </dl>

      <h2>Fonts</h2>
      <dl className="credits">
        <div>
          <dt>
            Noto Sans Tamil<span className="lic">SIL Open Font License 1.1</span>
          </dt>
          <dd>
            By Google and the Noto project, used so Tamil reads correctly on every device.{' '}
            <a href="https://openfontlicense.org/" rel="license noopener" target="_blank">
              Licence
            </a>
          </dd>
        </div>
      </dl>

      <h2>Something missing or wrong?</h2>
      <p>
        If you hold the rights to a text here and something isn&rsquo;t right, email{' '}
        <a href="mailto:selvan.anbu01@gmail.com">selvan.anbu01@gmail.com</a> and we will correct it.
      </p>

      <section className="summary-ta" lang="ta">
        <h2>வேதாகம உரைகளும் நன்றியும்</h2>
        <p>
          இந்தப் பக்கம் Dawnward-இல் உள்ள ஒவ்வொரு வேதாகம மொழிபெயர்ப்பையும் ஆய்வுத் தரவையும், அவை பயன்படுத்தப்படும் உரிமத்துடன் பட்டியலிடுகிறது.
          மொழிபெயர்ப்புகள் மாற்றமின்றிக் காட்டப்படுகின்றன. இவற்றைக் கிடைக்கச் செய்த மொழிபெயர்ப்பாளர்கள், பதிப்பாளர்கள், அறிஞர்கள் அனைவருக்கும் நன்றி.
        </p>
      </section>
    </ProsePage>
  );
}
