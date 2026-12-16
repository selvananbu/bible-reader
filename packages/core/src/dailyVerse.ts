import { parseReference } from './reference';
import { toKey, type VerseKey } from './verseKey';

/**
 * Daily verse, chosen on the device: the same date gives the same verse on every
 * platform and in every version, with no server. The list cycles; extend it freely.
 */
export const DAILY_REFS = [
  'John 3:16', 'Ps 23:1', 'Phil 4:13', 'Jer 29:11', 'Rom 8:28', 'Prov 3:5', 'Prov 3:6', 'Isa 40:31', 'Josh 1:9', 'Matt 11:28',
  'Ps 46:1', 'Rom 12:2', 'Phil 4:6', 'Phil 4:7', 'Gal 5:22', 'Heb 11:1', '2 Tim 1:7', '1 Cor 13:4', '1 Cor 13:13', 'Eph 2:8',
  'Ps 119:105', 'Matt 6:33', 'John 14:6', 'John 14:27', 'Rom 5:8', 'Isa 41:10', 'Lam 3:22', 'Lam 3:23', 'Ps 27:1', 'Ps 37:4',
  'Ps 91:1', 'Ps 121:1', 'Ps 121:2', 'Ps 139:14', 'Matt 5:14', 'Matt 5:16', 'Matt 28:20', 'Mark 10:27', 'Luke 1:37', 'John 1:1',
  'John 8:12', 'John 10:10', 'John 11:25', 'John 15:5', 'John 15:13', 'John 16:33', 'Acts 1:8', 'Rom 6:23', 'Rom 10:9', 'Rom 15:13',
  '1 Cor 10:13', '2 Cor 5:17', '2 Cor 12:9', 'Gal 2:20', 'Eph 3:20', 'Eph 4:32', 'Eph 6:10', 'Col 3:23', '1 Thess 5:16', '1 Thess 5:18',
  'Heb 4:16', 'Heb 12:1', 'Heb 13:5', 'Heb 13:8', 'Jas 1:5', 'Jas 1:17', 'Jas 4:8', '1 Pet 5:7', '1 John 1:9', '1 John 4:8',
  '1 John 4:19', 'Rev 3:20', 'Rev 21:4', 'Gen 1:1', 'Gen 28:15', 'Exod 14:14', 'Num 6:24', 'Deut 31:6', 'Deut 31:8', '1 Sam 16:7',
  '2 Chr 7:14', 'Neh 8:10', 'Ps 16:11', 'Ps 18:2', 'Ps 19:14', 'Ps 30:5', 'Ps 34:8', 'Ps 51:10', 'Ps 55:22', 'Ps 62:1',
  'Ps 73:26', 'Ps 100:4', 'Ps 103:12', 'Ps 118:24', 'Ps 147:3', 'Prov 4:23', 'Prov 16:3', 'Prov 18:10', 'Eccl 3:1', 'Isa 26:3',
  'Isa 40:8', 'Isa 43:2', 'Isa 53:5', 'Isa 54:10', 'Isa 55:8', 'Jer 17:7', 'Jer 33:3', 'Mic 6:8', 'Nah 1:7', 'Hab 3:19',
  'Zeph 3:17', 'Zech 4:6', 'Matt 5:9', 'Matt 7:7', 'Matt 22:37', 'Luke 6:31', 'John 13:34', 'Rom 8:38', 'Rom 8:39', 'Rom 12:12',
] as const;

const KEYS: VerseKey[] = DAILY_REFS.map((r) => {
  const p = parseReference(r);
  if (!p) throw new Error(`bad daily reference: ${r}`);
  return toKey(p);
});

/** Local calendar date -> verse key. Uses Y/M/D only, so time zones don't shift the day. */
export function dailyVerseKey(date: Date): VerseKey {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return KEYS[((day % KEYS.length) + KEYS.length) % KEYS.length]!;
}
