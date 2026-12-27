/**
 * Index letters and sort order of glossary names.
 *
 * Names are displayed exactly as the entries write them; for the A–Z index and
 * for alphabetical lists they are read through `glossarySortKey()`, which skips
 * leading punctuation ("Dormi pure", «Frédéric», (Mme) de Daillens) and, in a
 * Latin-script index, spells a stray Cyrillic title in Latin letters
 * (За книгою → "Za knigoyu", under Z).
 *
 * No imports: GlossarySearch.vue uses this in the browser.
 */

export type IndexScript = 'latin' | 'cyrillic';

/** Index group of names that start with a digit or hold no letter at all. */
export const OTHER_LETTER = '#';

/** Leading honorific in parentheses, as in "(Mme) de Daillens". */
const LEADING_HONORIFIC = /^\s*\((?:mmes?|mlles?|mm?|mr|mrs|miss|dr|mgr|sir|lord|lady)\.?\)\s*(?=\S)/i;

/** Quotes, guillemets, brackets, apostrophes, dashes, spaces… */
const LEADING_PUNCTUATION = /^[^\p{L}\p{N}]+/u;

/** Latin letters that NFD does not split into base letter + accent. */
const LATIN_FOLD: Record<string, string> = {
  æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ß: 'ss', ı: 'i',
};

/** Russian and Ukrainian letters, one shared table (г is always g). */
const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', ґ: 'g', д: 'd', е: 'e', ё: 'e', є: 'ye', ж: 'zh',
  з: 'z', и: 'i', і: 'i', ї: 'yi', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
  п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh',
  щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', ѣ: 'e', ѳ: 'f', ѵ: 'i',
};

/** The name from its first letter or digit on, otherwise unchanged. */
export function stripLeadingPunctuation(name: string): string {
  return name.replace(LEADING_HONORIFIC, '').replace(LEADING_PUNCTUATION, '');
}

/**
 * The script of an index: that of most of its names. Every edition, Ukrainian
 * included, currently shows the same Latin-script names; a glossary translated
 * into Ukrainian becomes a Cyrillic index by itself.
 */
export function glossaryIndexScript(names: Iterable<string>): IndexScript {
  let balance = 0;
  for (const name of names) {
    const first = stripLeadingPunctuation(name).charAt(0);
    if (/\p{Script=Cyrillic}/u.test(first)) balance++;
    else if (/\p{Script=Latin}/u.test(first)) balance--;
  }
  return balance > 0 ? 'cyrillic' : 'latin';
}

/**
 * Lowercase text a name is filed under. Latin accents are folded; Cyrillic is
 * transliterated in a Latin index and kept (й, ї and all) in a Cyrillic one.
 * A Latin name in a Cyrillic index keeps its Latin letter: French names have
 * no reliable letter-by-letter Cyrillic spelling.
 */
export function glossarySortKey(name: string, script: IndexScript = 'latin'): string {
  let key = '';
  for (const char of stripLeadingPunctuation(name.normalize('NFC')).toLowerCase()) {
    if (/\p{Script=Cyrillic}/u.test(char)) {
      key += script === 'latin' ? CYRILLIC_TO_LATIN[char] ?? char : char;
    } else {
      key += LATIN_FOLD[char] ?? char.normalize('NFD').replace(/\p{M}+/gu, '');
    }
  }
  return key;
}

/** Index letter of a name: "A"–"Z" (or Cyrillic), OTHER_LETTER when it has none. */
export function glossaryIndexLetter(name: string, script: IndexScript = 'latin'): string {
  const first = [...glossarySortKey(name, script)][0] ?? '';
  return /\p{L}/u.test(first) ? first.toUpperCase() : OTHER_LETTER;
}

/** URL segment of a letter page: /{lang}/glossary/{segment}/. */
export function glossaryLetterSlug(letter: string): string {
  return letter === OTHER_LETTER ? 'other' : letter.toLowerCase();
}

// Fixed collation locales rather than the page's: the names are mostly French
// and Russian, and Czech rules would file "Charles" after "Czartoryski".
const COLLATORS: Record<IndexScript, Intl.Collator> = {
  latin: new Intl.Collator('en', { numeric: true }),
  cyrillic: new Intl.Collator('uk', { numeric: true }),
};

/** Alphabetical order by sort key; equal keys fall back to the written name. */
export function compareGlossaryNames(a: string, b: string, script: IndexScript = 'latin'): number {
  const collator = COLLATORS[script];
  return collator.compare(glossarySortKey(a, script), glossarySortKey(b, script)) || collator.compare(a, b);
}

/** A copy of `entries` in alphabetical order, in the script of their names. */
export function sortByGlossaryName<T extends { name: string }>(entries: T[]): T[] {
  const script = glossaryIndexScript(entries.map(e => e.name));
  return [...entries].sort((a, b) => compareGlossaryNames(a.name, b.name, script));
}

/** Entries grouped by index letter: letters in order, OTHER_LETTER last. */
export function groupByIndexLetter<T extends { name: string }>(entries: T[]): Map<string, T[]> {
  const script = glossaryIndexScript(entries.map(e => e.name));
  const groups = new Map<string, T[]>();
  for (const entry of entries) {
    const letter = glossaryIndexLetter(entry.name, script);
    const group = groups.get(letter);
    if (group) group.push(entry);
    else groups.set(letter, [entry]);
  }
  return new Map([...groups].sort(([a], [b]) =>
    Number(a === OTHER_LETTER) - Number(b === OTHER_LETTER) || COLLATORS[script].compare(a, b)));
}
