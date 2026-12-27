/**
 * Glossary index letters: leading punctuation is skipped, accents fold, and a
 * stray Cyrillic title joins a Latin letter in a Latin-script index.
 */
import { describe, it, expect } from 'vitest';
import {
  compareGlossaryNames,
  glossaryIndexLetter,
  glossaryIndexScript,
  glossaryLetterSlug,
  glossarySortKey,
  groupByIndexLetter,
  sortByGlossaryName,
} from '../glossary-index';

const named = (...names: string[]) => names.map(name => ({ name }));

describe('glossaryIndexLetter, Latin index', () => {
  it.each([
    ['"Ah ! je ris de me voir si belle" (Faust, Jewel Song)', 'A'],
    ['"L\'oiseau s\'envole" (Paul et Virginie)', 'L'],
    ['«Frédéric» (M. Frederic Oliver)', 'F'],
    ["«L'Anglaise» (Soden, August 1878)", 'L'],
    ['(Mme) de Daillens', 'D'],
    ['Édouard III', 'E'],
    ['E\u0301douard III', 'E'], // decomposed accent
    ['Île de la Grande Jatte', 'I'],
    ['Čechy', 'C'],
    ['Œdipe', 'O'],
    ['За книгою (At a Book)', 'Z'],
    ['Горе (Sorrow)', 'G'],
    ['Щукин', 'S'],
    ['de Mouzay', 'D'],
    ["d'Artagnan", 'D'],
    ['avenue de la Grande Armee', 'A'],
    ["  'Nice", 'N'],
    ['— Paris', 'P'],
    ['Nice (Ницца)', 'N'],
    ['(Sorrow) study', 'S'], // parentheses that are no honorific
    ['1878 Exposition', '#'],
    ['', '#'],
    ['   ', '#'],
    ['«»', '#'],
    ['(Mme)', 'M'],
  ])('%j → %s', (name, letter) => {
    expect(glossaryIndexLetter(name)).toBe(letter);
  });

  it('transliterates the whole name for sorting', () => {
    expect(glossarySortKey('За книгою (At a Book)')).toBe('za knigoyu (at a book)');
  });
});

describe('Cyrillic index', () => {
  it('keeps Cyrillic letters, й and ї included, and Latin names under Latin letters', () => {
    expect(glossaryIndexLetter('«Горе»', 'cyrillic')).toBe('Г');
    expect(glossaryIndexLetter('Їжак', 'cyrillic')).toBe('Ї');
    expect(glossaryIndexLetter('Йосип', 'cyrillic')).toBe('Й');
    expect(glossaryIndexLetter('Émile Zola', 'cyrillic')).toBe('E');
  });

  it('is chosen when most names are Cyrillic', () => {
    expect(glossaryIndexScript(['Ніцца', '«Горе»', 'Nice'])).toBe('cyrillic');
    expect(glossaryIndexScript(['Nice', 'Paris', 'Горе (Sorrow)'])).toBe('latin');
    expect(glossaryIndexScript([])).toBe('latin');
  });

  it('orders letters by the Ukrainian alphabet', () => {
    const groups = groupByIndexLetter(named('Яна', 'Їжак', 'Ґанок', 'Горе', 'Іван', 'Дніпро'));
    expect([...groups.keys()]).toEqual(['Г', 'Ґ', 'Д', 'І', 'Ї', 'Я']);
  });
});

describe('ordering and grouping', () => {
  it('sorts by the key, not by leading punctuation or accents', () => {
    const sorted = sortByGlossaryName(named('Zola', 'Faust', 'Горе (Sorrow)', '«Frédéric»', 'Émile', '"Dormi pure"', 'Edgar'));
    expect(sorted.map(e => e.name)).toEqual(['"Dormi pure"', 'Edgar', 'Émile', 'Faust', '«Frédéric»', 'Горе (Sorrow)', 'Zola']);
  });

  it('gives names with equal keys a stable order', () => {
    expect(compareGlossaryNames('Emile', 'Émile')).toBeLessThan(0);
    expect(compareGlossaryNames('Émile', 'Emile')).toBeGreaterThan(0);
  });

  it('keeps every entry, letters in order, "#" last', () => {
    const entries = named('1878', 'Zola', 'Émile', 'Edgar', '"Ah"', '');
    const groups = groupByIndexLetter(entries);
    expect([...groups.keys()]).toEqual(['A', 'E', 'Z', '#']);
    expect([...groups.values()].flat()).toHaveLength(entries.length);
  });

  it('URL segments', () => {
    expect(glossaryLetterSlug('E')).toBe('e');
    expect(glossaryLetterSlug('#')).toBe('other');
  });
});
