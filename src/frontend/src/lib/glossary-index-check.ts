/**
 * Which glossary names fall outside their edition's index alphabet. Shared by
 * the vitest over the real glossary (glossary-index-data.test.ts) and by
 * src/scripts/check-glossary-index.ts, which `just check-links-repo` runs.
 * No npm imports: that CI job installs no packages.
 */
import { OTHER_LETTER, glossaryIndexScript, groupByIndexLetter, stripLeadingPunctuation } from './glossary-index';

const LATIN = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const UKRAINIAN = [...'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ'];

/**
 * Entries filed under a letter outside the alphabet: A–Z, or for a Cyrillic
 * index of the Ukrainian edition the Ukrainian alphabet plus A–Z (names not
 * translated yet). "#" is for names that start with a digit, not empty ones.
 */
export function oddIndexEntries<T extends { name: string }>(entries: T[], uiLocale: string): { letter: string; entry: T }[] {
  const cyrillic = uiLocale === 'uk' && glossaryIndexScript(entries.map(e => e.name)) === 'cyrillic';
  const allowed = new Set(cyrillic ? [...UKRAINIAN, ...LATIN] : LATIN);
  return [...groupByIndexLetter(entries)].flatMap(([letter, group]) =>
    allowed.has(letter) ? [] : group
      .filter(e => letter !== OTHER_LETTER || !/^\p{N}/u.test(stripLeadingPunctuation(e.name)))
      .map(entry => ({ letter, entry })));
}

/** Failure text: letter, name and file of each odd entry. */
export function describeOddEntries(urlPath: string, odd: { letter: string; entry: { name: string; file: string } }[]): string {
  return `Glossary names filed outside the /${urlPath}/ alphabet. Fix the name, or teach src/frontend/src/lib/glossary-index.ts the character:\n`
    + odd.map(({ letter, entry }) => `  "${letter}"  name: ${JSON.stringify(entry.name)}  ${entry.file}`).join('\n');
}

/**
 * An entry's name as content.ts reads it, without a YAML library: frontmatter
 * `name:`, else the first H1, else the id. The vitest compares the two readers
 * over the whole glossary.
 */
export function readGlossaryName(id: string, text: string): string {
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const raw = fm.match(/^name:[ \t]*(.*?)[ \t]*$/m)?.[1] ?? '';
  const single = raw.match(/^'((?:[^']|'')*)'/);
  const double = raw.match(/^"(?:[^"\\]|\\.)*"/);
  const name = single ? single[1].replace(/''/g, "'")
    : double ? JSON.parse(double[0]) as string
    : raw.replace(/\s+#.*$/, '');
  return name || text.slice(fm.length).match(/^#\s+(.+)$/m)?.[1] || id.replace(/_/g, ' ');
}
