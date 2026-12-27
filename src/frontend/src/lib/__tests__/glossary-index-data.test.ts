/**
 * The A–Z index over the REAL glossary (content/), for every edition the site
 * builds: no entry name may create a letter group outside the alphabet, and
 * every letter has exactly one page. Content-only changes do not trigger this
 * suite in CI; `just check-links-repo` runs the same alphabet check there.
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { GlossaryEntry } from '../content';
import { DIARY_LANGUAGES } from '../diary-lang-config';
import { glossaryLetterSlug } from '../glossary-index';
import { describeOddEntries, oddIndexEntries, readGlossaryName } from '../glossary-index-check';

// PROD turns on the content loader's per-language cache, as in the build;
// without it the 3,700 files are parsed again on every call (a minute in all).
vi.stubEnv('PROD', true);
const { getGlossaryByLetter, getGlossaryLetterPaths, getMergedGlossaryEntries } = await import('../content');
vi.unstubAllEnvs();

const CONTENT = path.resolve(process.cwd(), '../../content');

/** Repo path of the file an entry is read from (translation first). */
function fileOf(entry: GlossaryEntry, contentPath: string): string {
  const candidates = [contentPath, '_original']
    .map(tree => path.join('content', tree, '_glossary', entry.category ?? '', `${entry.id}.md`));
  return candidates.find(f => fs.existsSync(path.join(CONTENT, '..', f))) ?? candidates[1];
}

describe.each(DIARY_LANGUAGES.map(lang => ({ lang, edition: lang.urlPath })))('glossary index of /$edition/', ({ lang }) => {
  let entries: GlossaryEntry[];
  let groups: Map<string, GlossaryEntry[]>;
  beforeAll(() => {
    entries = getMergedGlossaryEntries(lang.contentPath);
    groups = getGlossaryByLetter(lang.contentPath);
  });

  it('files every entry once', () => {
    expect(entries.length).toBeGreaterThan(1000); // the real tree was read
    expect([...groups.values()].flat().map(e => e.id).sort()).toEqual(entries.map(e => e.id).sort());
  });

  it('has only letters of the alphabet', () => {
    const odd = oddIndexEntries(entries, lang.uiLocale)
      .map(({ letter, entry }) => ({ letter, entry: { name: entry.name, file: fileOf(entry, lang.contentPath) } }));
    expect(odd.length, describeOddEntries(lang.urlPath, odd)).toBe(0);
  });

  it('reads names as check-glossary-index.ts does', () => {
    const differing = entries
      .map(e => ({ id: e.id, page: e.name, script: readGlossaryName(e.id, fs.readFileSync(path.join(CONTENT, '..', fileOf(e, lang.contentPath)), 'utf-8')) }))
      .filter(d => d.page !== d.script);
    expect(differing).toEqual([]);
  });

  it('has exactly one page per letter', () => {
    const pages = getGlossaryLetterPaths().filter(p => p.params.lang === lang.urlPath).map(p => p.params.letter);
    expect([...pages].sort()).toEqual([...groups.keys()].map(glossaryLetterSlug).sort());
    expect(new Set(pages).size).toBe(pages.length);
    // /glossary/{letter}/ and /glossary/{ID}/ share one URL level
    const ids = new Set(getMergedGlossaryEntries(lang.contentPath, { includeRetired: true }).map(e => e.id));
    expect(pages.filter(p => ids.has(p))).toEqual([]);
  });
}, 120_000);
