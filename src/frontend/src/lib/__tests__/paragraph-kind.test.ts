/**
 * Paragraph kinds (`%% kind: clipping source="…" %%` + `> ` quote lines) and
 * entry drawings (frontmatter `drawings:`) through content.ts.
 * Convention: docs/REBUILD_CARNET.md, "Paragraph kinds" and "Drawings".
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { continuesSentence, kindRuns, languageNoteRest, runSentenceJoins, visibleParagraphText, noteLanguage, noteRunLength, parseKindLine, stripQuoteMarkers, wrapKindHtml } from '../paragraph-kind';
import { normalizeDrawings, placeDrawings } from '../drawings';

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-kind-'));
const contentRoot = path.join(tmpRoot, 'content');
const fakeCwd = path.join(tmpRoot, 'src', 'frontend');

type GetEntry = typeof import('../content')['getEntry'];
let getEntry: GetEntry;

function write(lang: string, carnet: string, entryId: string, frontmatter: string, body: string): void {
  const dir = path.join(contentRoot, lang, carnet);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${entryId}.md`), `---\ndate: ${entryId}\ncarnet: "${carnet}"\n${frontmatter}---\n\n${body}\n`, 'utf-8');
}

beforeAll(async () => {
  fs.mkdirSync(fakeCwd, { recursive: true });
  vi.spyOn(process, 'cwd').mockReturnValue(fakeCwd);
  ({ getEntry } = await import('../content'));

  write(
    '_original',
    '901',
    '1877-02-12',
    [
      'drawings:',
      '  - src: /images/marie/drawings/901/fixture-p0001-1.webp',
      '    caption: "Profil de femme"',
      '    source: "Tome 9, p. 1"',
      '    paragraph: "901.0002"',
      '  - src: /images/marie/drawings/901/fixture-p0001-2.webp',
      '  - src: relative/not-allowed.webp',
      '',
    ].join('\n'),
    [
      '%% 901.0001 %%',
      '# Lundi 12 février 1877',
      "Je colle l'article.",
      '',
      '%% 901.0002 %%',
      '%% kind: clipping source="Le Figaro, 12 février 1877" %%',
      '%% [#Press_clipping](../_glossary/culture/newspapers/PRESS_CLIPPING.md) %%',
      "> Hier soir, à l'Opéra, on remarquait",
      '> Mlle Marie Bashkirtseff.',
      '',
      '%% 901.0003 %%',
      '%% kind: rayé %%',
      'Je ne dirai rien.',
    ].join('\n'),
  );
  write(
    'cz',
    '901',
    '1877-02-12',
    'translation_complete: true\n',
    [
      '%% 901.0002 %%',
      '%% kind: clipping source="Le Figaro, 12 février 1877" %%',
      "%% > Hier soir, à l'Opéra, on remarquait %%",
      '%% > Mlle Marie Bashkirtseff. %%',
      '> Včera večer bylo v Opeře lze spatřit',
      '> slečnu Marii Baškirtsevovou.',
    ].join('\n'),
  );
});

beforeAll(() => {
  write(
    'cz',
    '902',
    '1875-10-09',
    'translation_complete: true\n',
    [
      '%% 902.0001 %%',
      '%% kind: rayé %%',
      '%% [Rayé: Samedi 9 octobre 1875] %%',
      '[Škrtnuto: Sobota 9. října 1875]',
      '',
      '%% 902.0002 %%',
      '%% kind: rayé %%',
      '%% [Rayé: Ma tête est lourde et mon œil se ferme, %%',
      '%% Et cependant je continue d\'écrire] %%',
      '[Škrtnuto: Má hlava těžkne a mé oko se klíží, / a přesto dál píši]',
      '',
      '%% 902.0003 %%',
      '%% kind: rayé source="brouillon rayé, fin du cahier 43" %%',
      '[Škrtnuto: Měl jsem příbuzného]',
      '',
      '%% 902.0004 %%',
      '%% kind: margin %%',
      '[Na okraji: Můj nos je jako dřív.]',
      '',
      '%% 902.0005 %%',
      'Brání mi vykonat nějaký skvělý [Škrtnuto: ==čin==] skutek a [Rayé: exploit] [Začerněná slova: dva dny] [Na okraji: poznámka].',
      '',
      '%% 902.0006 %%',
      '[Napříč stránkou: Georges dal panu Prodgersovi políček.][^1]',
      '',
      '%% 902.0007 %%',
      '%% kind: rayé %%',
      '[Škrtnuto: A vracím se k sobě, ztracený konec',
      '',
      '[^1]: Pozn.',
    ].join('\n'),
  );
});

afterAll(() => {
  vi.restoreAllMocks();
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

describe('paragraph kind helpers', () => {
  it('parses the marker line, raye included', () => {
    expect(parseKindLine('%% kind: letter source="Lettre de Multedo" %%')).toEqual({ kind: 'letter', source: 'Lettre de Multedo' });
    expect(parseKindLine('%% kind: raye %%')).toEqual({ kind: 'rayé' });
    expect(parseKindLine('%% kind: poster %%')).toBeNull();
  });

  it('strips quote markers and labels the block in the content language', () => {
    expect(stripQuoteMarkers('> a\n> b\nc')).toBe('a\nb\nc');
    const html = wrapKindHtml('Texte', 'clipping', 'Le <Figaro>', 'original');
    expect(html).toMatch(/^<blockquote class="para-kind para-kind-clipping" data-kind="clipping">/);
    expect(html).toContain('Coupure de presse');
    expect(html).toContain('<cite class="para-kind-source">Le &lt;Figaro&gt;</cite>');
    expect(wrapKindHtml('x', 'rayé', undefined, 'en')).toContain('<del class="para-kind-body">x</del>');
    expect(wrapKindHtml('x', 'margin', undefined, 'cz')).toContain('Na okraji');
    expect(wrapKindHtml('[Marie est passée de la page 184 à 185]', 'editorial', undefined, 'original')).toContain('<span class="para-kind-label sr-only">');
    expect(wrapKindHtml('x', 'cover', undefined, 'en')).toContain('Notebook cover');
  });
});

describe('entry order', () => {
  it('puts the cover entry first on its date, then the bare date, then suffixes', async () => {
    const { compareEntryIds, isCoverEntryId } = await import('../content');
    const ids = ['1878-10-04-evening', '1878-10-05', '1878-10-04', '1878-10-04-cover', '1878-10-04-05'];
    expect(ids.sort(compareEntryIds)).toEqual(['1878-10-04-cover', '1878-10-04', '1878-10-04-05', '1878-10-04-evening', '1878-10-05']);
    expect(isCoverEntryId('1878-10-04-cover')).toBe(true);
    expect(isCoverEntryId('1878-10-04')).toBe(false);
  });
});

describe('content.ts', () => {
  it('renders an _original clipping as a labelled blockquote without the > markers', () => {
    const p = getEntry('901', '1877-02-12', 'original')!.paragraphs.find(x => x.id === '901.0002')!;
    expect(p.kind).toBe('clipping');
    expect(p.kindSource).toBe('Le Figaro, 12 février 1877');
    expect(p.text.startsWith('Hier soir')).toBe(true);
    expect(p.html).toMatch(/^<blockquote class="para-kind para-kind-clipping"/);
    expect(p.html).not.toContain('&gt;');
    const r = getEntry('901', '1877-02-12', 'original')!.paragraphs.find(x => x.id === '901.0003')!;
    expect(r.kind).toBe('rayé');
    // A short struck passage: just struck through, its label for screen readers only
    expect(r.html).toContain('<del class="para-kind-body para-kind-body-struck">Je ne dirai rien.</del>');
    expect(r.html).toContain('<span class="para-kind-label sr-only">');
  });

  it('keeps the marker out of a translation\'s embedded French and wraps the translation', () => {
    const p = getEntry('901', '1877-02-12', 'cz')!.paragraphs.find(x => x.id === '901.0002')!;
    expect(p.kind).toBe('clipping');
    expect(p.originalText).toBe("> Hier soir, à l'Opéra, on remarquait\n> Mlle Marie Bashkirtseff.");
    expect(p.originalHtml).not.toContain('&gt;');
    expect(p.html).toContain('Novinový výstřižek');
    expect(p.html).toContain('Včera večer');
  });

  it('reads drawings from frontmatter, validates them, and translations inherit them', () => {
    const e = getEntry('901', '1877-02-12', 'original')!;
    expect(e.drawings).toEqual([
      { src: '/images/marie/drawings/901/fixture-p0001-1.webp', caption: 'Profil de femme', source: 'Tome 9, p. 1', paragraph: '901.0002' },
      { src: '/images/marie/drawings/901/fixture-p0001-2.webp' },
    ]);
    expect(getEntry('901', '1877-02-12', 'cz')!.drawings).toEqual(e.drawings);
    const placed = placeDrawings(e.drawings, e.paragraphs.map(x => x.id));
    expect(placed.byParagraph['901.0002'].map(d => d.caption)).toEqual(['Profil de femme']);
    expect(placed.atEnd.map(d => d.src)).toEqual(['/images/marie/drawings/901/fixture-p0001-2.webp']);
    expect(placeDrawings([{ src: '/x.webp', paragraph: '901.0099' }], ['901.0001']).atEnd).toHaveLength(1);
    expect(normalizeDrawings('nope')).toBeUndefined();
    expect(normalizeDrawings([
      { src: '/a.webp', kind: 'clipping', source: 'Gallica', source_url: 'https://gallica.bnf.fr/x' },
      { src: '/b.webp', kind: 'bogus', source_url: 'javascript:alert(1)' },
    ])).toEqual([
      { src: '/a.webp', source: 'Gallica', kind: 'clipping', source_url: 'https://gallica.bnf.fr/x' },
      { src: '/b.webp' },
    ]);
  });
});

describe('runs of same-kind paragraphs', () => {
  it('groups consecutive same-kind, same-source clippings/letters; breaks on kind, source or plain text', () => {
    const runs = kindRuns<{ id: string; kind?: 'clipping' | 'letter' | 'rayé' | 'margin'; kindSource?: string }>([
      { id: 'a', kind: 'clipping', kindSource: 'Figaro' },
      { id: 'b', kind: 'clipping', kindSource: 'Figaro' },
      { id: 'c', kind: 'clipping', kindSource: 'Gaulois' },
      { id: 'd', kind: 'letter', kindSource: 'Gaulois' },
      { id: 'e' },
      { id: 'f', kind: 'letter' },
      { id: 'g', kind: 'letter' },
      { id: 'h', kind: 'rayé' },
      { id: 'i', kind: 'rayé' },
      { id: 'j', kind: 'margin' },
      { id: 'k', kind: 'margin' },
    ]);
    expect(runs.map(r => r.map(p => p.id).join(''))).toEqual(['ab', 'c', 'd', 'e', 'fg', 'h', 'i', 'j', 'k']);
  });

  it('labels a run once in content.ts, keeping each paragraph and its standalone block', () => {
    const body = [
      '%% 901.0010 %%',
      '# Mardi 13 février 1877',
      '',
      '%% 901.0011 %%',
      '%% kind: clipping source="journal anglais, décembre 1873" %%',
      '> Premier alinéa.',
      '',
      '%% 901.0012 %%',
      '%% kind: clipping source="journal anglais, décembre 1873" %%',
      '> Second alinéa.',
      '',
      '%% 901.0013 %%',
      '%% kind: clipping source="journal anglais, décembre 1873" %%',
      '> Troisième alinéa.',
      '',
      '%% 901.0014 %%',
      'Et moi je dis.',
      '',
      '%% 901.0015 %%',
      '%% kind: clipping source="journal anglais, décembre 1873" %%',
      '> Seul.',
    ].join('\n');
    write('_original', '901', '1877-02-13', '', body);
    write('cz', '901', '1877-02-13', '', body
      .replace('# Mardi 13 février 1877', '%% # Mardi 13 février 1877 %%\n# Úterý 13. února 1877')
      .replace(/^> (.+)$/gm, '%% > $1 %%\n> Český $1'));

    for (const lang of ['original', 'cz']) {
      const ps = getEntry('901', '1877-02-13', lang)!.paragraphs;
      const byId = new Map(ps.map(p => [p.id, p]));
      const first = byId.get('901.0011')!;
      expect(first.kindRun).toMatchObject({ size: 3, key: 'clipping', quoted: true });
      expect(first.kindRun!.labelHtml).toContain('journal anglais, décembre 1873');
      expect(first.kindRun!.labelText).toBe(
        `${lang === 'cz' ? 'Novinový výstřižek' : 'Coupure de presse'} · journal anglais, décembre 1873`,
      );
      for (const id of ['901.0011', '901.0012', '901.0013']) {
        const p = byId.get(id)!;
        expect(p.kindBodyHtml).toMatch(/^<div class="para-kind-body">/);
        expect(p.kindBodyHtml).not.toContain('para-kind-label');
        expect(p.html).toMatch(/^<blockquote class="para-kind para-kind-clipping"/); // standalone form kept
      }
      expect(byId.get('901.0012')!.kindRun).toBeUndefined();
      // A plain paragraph breaks the run: the lone clipping after it is not grouped.
      expect(byId.get('901.0015')!.kindRun).toBeUndefined();
      expect(byId.get('901.0015')!.kindBodyHtml).toBeUndefined();
    }
    const cz = getEntry('901', '1877-02-13', 'cz')!.paragraphs.find(p => p.id === '901.0012')!;
    expect(cz.kindBodyHtml).toContain('Český Second alinéa.');
    expect(cz.originalHtml).toBe('Second alinéa.');
  });
});

describe("a run's language in its label", () => {
  it('reads language-only notes in en, cz and uk, and nothing else', () => {
    expect(noteLanguage('In English in the original.')).toBe('en');
    expect(noteLanguage('<em>In English in the original.</em>')).toBe('en');
    expect(noteLanguage('Pozn. překl.: V originále anglicky: popis výzdoby kostela')).toBe('en');
    expect(noteLanguage('Pozn. překl.: V originále italsky')).toBe('it');
    expect(noteLanguage('В оригіналі англійською.')).toBe('en');
    expect(noteLanguage('*По-латині в оригіналі.*')).toBe('la');
    expect(noteLanguage('Italian: in haste.')).toBeNull();
    expect(noteLanguage('Pozn. překl.: *Miserere* – latinsky „Smiluj se“')).toBeNull();
  });

  it('keeps what a language note says besides its language', () => {
    expect(languageNoteRest('In English in the original.')).toBe('');
    expect(languageNoteRest('Pozn. překl.: V originále anglicky.')).toBe('');
    expect(languageNoteRest('<em>По-латині в оригіналі.</em>')).toBe('');
    expect(languageNoteRest('Pozn. překl.: V originále anglicky: popis výzdoby kostela'))
      .toBe('Pozn. překl.: popis výzdoby kostela');
    expect(languageNoteRest('Pozn. překl.: V originále anglicky: „MARRIAGE OF THE DUKE“'))
      .toBe('Pozn. překl.: „MARRIAGE OF THE DUKE“');
    expect(languageNoteRest('В оригіналі англійською; текст статті скорочено.')).toBe('текст статті скорочено.');
    // the phrase split by markup cannot be cut out: the note stays whole
    const split = 'Pozn. překl.: V originále <em>anglicky</em>: popis';
    expect(languageNoteRest(split)).toBe(split);
    expect(languageNoteRest('Italian: in haste.')).toBeNull();
  });

  const src = (i: number) => [
    `%% 902.00${i} %%`,
    '%% kind: clipping source="Galignani" %%',
    ...(i === 11 ? ['%% [#English](../_glossary/culture/languages/ENGLISH.md) %%'] : []),
    `> Paragraph ${i} of the article.`,
  ].join('\n');

  beforeAll(() => {
    write('_original', '902', '1873-12-14', '', [11, 12, 13].map(src).join('\n\n'));
    // en: every paragraph carries an inline language note
    write('en', '902', '1873-12-14', '', [11, 12, 13].map(i => [
      `%% 902.00${i} %%`, '%% kind: clipping source="Galignani" %%', `%% > Paragraph ${i} of the article. %%`,
      `> ==Paragraph ${i} of the article.==`, '', '> ^[In English in the original.]',
    ].join('\n')).join('\n\n'));
    // cz: every paragraph has a "V originále anglicky" footnote, 12 and 13 with a
    // summary after it; one other note stays
    write('cz', '902', '1873-12-14', '', [11, 12, 13].map(i => [
      `%% 902.00${i} %%`, '%% kind: clipping source="Galignani" %%', `%% > Paragraph ${i} of the article. %%`,
      `> Odstavec ${i} článku.[^${i}]${i === 12 ? '[^99]' : ''}`, '',
      `[^${i}]: Pozn. překl.: V originále anglicky${i === 11 ? '.' : `: popis ${i}`}`,
    ].join('\n')).join('\n\n') + '\n\n[^99]: Pozn. překl.: Galignani vycházel v Paříži.');
    // uk: only one paragraph has a note → it stays; the source tags name the language
    write('uk', '902', '1873-12-14', '', [11, 12, 13].map(i => [
      `%% 902.00${i} %%`, '%% kind: clipping source="Galignani" %%', `%% > Paragraph ${i} of the article. %%`,
      `> Абзац ${i}.${i === 12 ? '[^1]' : ''}`,
    ].join('\n')).join('\n\n') + '\n\n[^1]: В оригіналі англійською.');
    // fr: no notes, no language tags of its own
    write('fr', '902', '1873-12-14', '', [11, 12, 13].map(i => [
      `%% 902.00${i} %%`, '%% kind: clipping source="Galignani" %%', `> Paragraph ${i} of the article.`,
    ].join('\n')).join('\n\n'));
  });

  it('shows the tagged language once in the original', () => {
    const [first] = getEntry('902', '1873-12-14', 'original')!.paragraphs;
    expect(first.kindRun!.labelText).toBe('Coupure de presse · Galignani · en anglais');
    expect(first.kindRun!.labelHtml).toContain('<span class="para-kind-lang">en anglais</span>');
  });

  it('moves per-paragraph en inline notes into the label', () => {
    const ps = getEntry('902', '1873-12-14', 'en')!.paragraphs;
    expect(ps[0].kindRun!.labelText).toBe('Newspaper clipping · Galignani · in English');
    for (const p of ps) {
      expect(p.kindBodyHtml).not.toContain('original');
      expect(p.html).not.toContain('^[');
      expect(p.html).toContain('in English'); // the standalone block is labelled too
    }
  });

  it('moves per-paragraph cz language footnotes into the label, keeping their summaries', () => {
    const entry = getEntry('902', '1873-12-14', 'cz')!;
    expect(entry.paragraphs[0].kindRun!.labelText).toBe('Novinový výstřižek · Galignani · anglicky');
    // a note that only named the language goes
    expect(entry.paragraphs[0].kindBodyHtml).not.toContain('fn-11"');
    expect(entry.paragraphs[0].footnoteRefs).toBeUndefined();
    // a note with a summary stays, without the language
    expect(entry.paragraphs[1].kindBodyHtml).toContain('href="#fn-12"');
    expect(entry.paragraphs[1].kindBodyHtml).toContain('href="#fn-99"');
    expect(entry.paragraphs[1].footnoteRefs).toEqual(['12', '99']);
    // listed in order of first reference
    expect(entry.footnotes.map(f => f.id)).toEqual(['12', '99', '13']);
    expect(entry.footnotes[0].text).toBe('Pozn. překl.: popis 12');
    expect(entry.footnotes[2].text).toBe('Pozn. překl.: popis 13');
  });

  it('takes the language from the source tags when the translation has none', () => {
    expect(getEntry('902', '1873-12-14', 'fr')!.paragraphs[0].kindRun!.labelText)
      .toBe('Coupure de presse · Galignani · en anglais');
  });

  it('leaves the notes alone when not every paragraph has one', () => {
    const entry = getEntry('902', '1873-12-14', 'uk')!;
    expect(entry.paragraphs[0].kindRun!.labelText).toBe('Газетна вирізка · Galignani · англійською');
    expect(entry.paragraphs[1].kindBodyHtml).toContain('href="#fn-1"');
    expect(entry.footnotes.map(f => f.id)).toEqual(['1']);
  });
});

describe('run notes: one note for a paragraph and the N after it', () => {
  it('reads the count of a run note, and drops the run phrase from what the note says', () => {
    expect(noteRunLength('Pozn. překl.: V originále anglicky (tento a dva následující odstavce).')).toBe(2);
    expect(noteRunLength('Pozn. překl.: V originále anglicky (tento a následující odstavec).')).toBe(1);
    expect(noteRunLength('Pozn. překl.: V originále anglicky (tento a devatenáct následujících odstavců).')).toBe(19);
    expect(noteRunLength('Pozn. překl.: V originále italsky: program (tento a 4 následující odstavce).')).toBe(4);
    expect(noteRunLength('In Italian in the original (the printed concert programme, this and the next two paragraphs).')).toBe(2);
    expect(noteRunLength('Pozn. překl.: V originále anglicky.')).toBe(0);
    expect(languageNoteRest('Pozn. překl.: V originále anglicky (tento a pět následujících odstavců).')).toBe('');
    expect(languageNoteRest('Pozn. překl.: V originále italsky: tištěný program dostihů (tento a 4 následující odstavce).'))
      .toBe('Pozn. překl.: tištěný program dostihů.');
    expect(languageNoteRest('Pozn. překl.: V originále anglicky (tento a následující odstavec). „Mr Soucap“ je žert.'))
      .toBe('Pozn. překl.: „Mr Soucap“ je žert.');
    expect(noteLanguage('In Italian in the original (the printed concert programme, this and the next two paragraphs). Titles as printed.')).toBe('it');
    expect(languageNoteRest('In Italian in the original (the printed concert programme, this and the next two paragraphs). Titles as printed.'))
      .toBe('(the printed concert programme). Titles as printed.');
    expect(noteLanguage('In English in the original text, Marie writes')).toBeNull();
  });

  beforeAll(() => {
    // plain diary paragraphs: 21 opens a run of three, 24 is French again
    write('cz', '903', '1873-05-06', '', [
      '%% 903.0020 %%', 'Francouzsky.', '',
      '%% 903.0021 %%', 'Anglicky jedna.[^1]', '',
      '%% 903.0022 %%', 'Anglicky dvě.', '',
      '%% 903.0023 %%', 'Anglicky tři.', '',
      '%% 903.0024 %%', 'Zase francouzsky.', '',
      '%% 903.0025 %%', 'Věta a ==anglická pasáž==.[^2]', '',
      '[^1]: Pozn. překl.: V originále anglicky (tento a dva následující odstavce).',
      '[^2]: Pozn. překl.: V originále anglicky.',
    ].join('\n'));
    // a pasted programme: the run note on its first paragraph covers the whole block
    write('cz', '903', '1877-04-05', '', [31, 32, 33].map(i => [
      `%% 903.00${i} %%`, '%% kind: clipping source="programme" %%',
      `> Řádek ${i}.${i === 31 ? '[^1]' : ''}`,
    ].join('\n')).join('\n\n') + '\n\n[^1]: Pozn. překl.: V originále italsky: tištěný program (tento a 2 následující odstavce).');
    // the note covers more than the block: it stays
    write('cz', '903', '1877-04-06', '', [
      ...[41, 42].map(i => [`%% 903.00${i} %%`, '%% kind: letter %%', `> Dopis ${i}.${i === 41 ? '[^1]' : ''}`].join('\n')),
      '%% 903.0043 %%\nDál anglicky.',
    ].join('\n\n') + '\n\n[^1]: Pozn. překl.: V originále anglicky (tento a dva následující odstavce).');
  });

  it('marks the noted paragraph and the N after it as written in that language', () => {
    const ps = getEntry('903', '1873-05-06', 'cz')!.paragraphs;
    expect(ps.map(p => p.languages)).toEqual([['fr'], ['en'], ['en'], ['en'], ['fr'], ['fr', 'en']]);
  });

  it('names the language once in a block labelled from a run note, and drops the note', () => {
    const entry = getEntry('903', '1877-04-05', 'cz')!;
    expect(entry.paragraphs[0].kindRun!.labelText).toBe('Novinový výstřižek · programme · italsky');
    expect(entry.footnotes.map(f => f.text)).toEqual(['Pozn. překl.: tištěný program.']);
  });

  it('keeps a run note that also covers paragraphs after the block', () => {
    const entry = getEntry('903', '1877-04-06', 'cz')!;
    expect(entry.paragraphs[0].kindRun!.labelText).toContain('anglicky');
    expect(entry.footnotes.map(f => f.text)).toEqual(['Pozn. překl.: V originále anglicky (tento a dva následující odstavce).']);
    expect(entry.paragraphs[2].languages).toEqual(['en']);
  });
});

describe('manuscript markers (owner ruling 2026-10-03)', () => {
  const para = (id: string) => getEntry('902', '1875-10-09', 'cz')!.paragraphs.find(x => x.id === id)!;

  it('renders a short struck paragraph as plain strikethrough: no prefix, no visible label', () => {
    const html = para('902.0001').html;
    expect(html).toContain('<del class="para-kind-body para-kind-body-struck">Sobota 9. října 1875</del>');
    expect(html).toContain('para-kind-label sr-only');
    expect(html).not.toContain('Škrtnuto:');
    expect(html).not.toContain('para-kind-label-mini');
    expect(html).not.toContain('Přeškrtnutá pasáž');
  });

  it('titles an entry that opens with a struck date line without the marker', () => {
    expect(getEntry('902', '1875-10-09', 'cz')!.title).toBe('Sobota 9. října 1875');
  });

  it('gives a longer struck paragraph a small lowercase label instead of the heading', () => {
    const html = para('902.0002').html;
    expect(html).toContain('<span class="para-kind-label para-kind-label-mini"><span class="para-kind-name">škrtnuto</span></span>');
    expect(html).toMatch(/<del class="para-kind-body para-kind-body-struck">Má hlava/);
    expect(html).not.toContain('[');
    // the French face shows the same passage struck, without its prefix
    expect(para('902.0002').originalHtml).toMatch(/^<del class="mark mark-struck" data-mark="struck" title="rayé">Ma tête/);
  });

  it('labels a struck paragraph that has a source, even a short one, with the source', () => {
    const html = para('902.0003').html;
    expect(html).toContain('para-kind-label-mini');
    expect(html).toContain('<cite class="para-kind-source">brouillon rayé, fin du cahier 43</cite>');
    expect(html).toContain('>Měl jsem příbuzného</del>');
  });

  it('shows a marginal note under a small label, not struck', () => {
    const html = para('902.0004').html;
    expect(html).toContain('<span class="para-kind-name">na okraji</span>');
    expect(html).toContain('<div class="para-kind-body">Můj nos je jako dřív.</div>');
    expect(html).not.toContain('<del');
  });

  it('renders inline struck words as <del> alone, French prefixes included, and keeps margin notes labelled', () => {
    const html = para('902.0005').html;
    expect(html).toContain('<del class="mark mark-struck" data-mark="struck" title="škrtnuto"><span class="foreign-text">čin</span></del> skutek');
    expect(html).toContain('<del class="mark mark-struck" data-mark="struck" title="škrtnuto">exploit</del>');
    expect(html).toContain('<del class="mark mark-blacked" data-mark="blacked" title="začerněno">dva dny</del>');
    expect(html).toContain('<span class="mark mark-margin" data-mark="margin"><span class="mark-label">na okraji</span> poznámka</span>');
    expect(html).not.toMatch(/\[(Škrtnuto|Rayé|Začerněná slova|Na okraji):/);
  });

  it('treats a paragraph without a kind that is one marker like a kind block, footnote kept', () => {
    const html = para('902.0006').html;
    expect(html).toMatch(/^<div class="para-kind para-kind-margin para-kind-compact para-kind-mark-across"/);
    expect(html).toContain('<span class="para-kind-name">napříč stránkou</span>');
    expect(html).toContain('<div class="para-kind-body">Georges dal panu Prodgersovi políček.</div><sup>');
  });

  it('drops the prefix of a struck paragraph whose bracket was never closed', () => {
    const html = para('902.0007').html;
    expect(html).toContain('<del class="para-kind-body para-kind-body-struck">A vracím se k sobě, ztracený konec</del>');
    expect(html).not.toContain('Škrtnuto:');
  });
});

describe('a sentence split across the paragraphs of a run (C-36)', () => {
  it('joins when the first paragraph ends unfinished and the next opens in lowercase, in any script', () => {
    // 014.0061→0062 en/fr, cz, uk; 080.0422→0423 with its footnote ref
    expect(continuesSentence('the Earl of Gosford, the Hon. G. Fitzwilliam,', 'the Hon. A. Bourke, Colonel Steele.')).toBe(true);
    expect(continuesSentence('lorda Ossulstona, ctihodného G. Fitzwilliama,', 'ctihodného A. Bourkea, plukovníka Steela.')).toBe(true);
    expect(continuesSentence('<span class="foreign-text">високоповажного Дж. Фіцвільяма,</span>', '<span class="foreign-text">високоповажного А. Бурка.</span>')).toBe(true);
    expect(continuesSentence(
      'demande à la Chambre de vouloir<sup><a href="#fn-080.0422.1" id="fnref-080.0422.1" class="footnote-ref">1</a></sup>',
      'bien fixer à samedi la discussion du rapport.',
    )).toBe(true);
    // markup around the seam, an inline language note after it, entities
    expect(continuesSentence('<em>žádá sněmovnu, aby ráčila</em>', '<em>stanovit na sobotu</em>')).toBe(true);
    expect(continuesSentence('the Hon. G. Fitzwilliam,<br> ^[In English in the original.]', 'the Hon. A. Bourke.')).toBe(true);
    expect(continuesSentence('il fait&nbsp;', '&nbsp;beau.')).toBe(true);
  });

  it('keeps the break after a finished sentence or a closing quote, bracket or dash', () => {
    for (const end of ['.', '!', '?', '…', ':', ';', '»', '"', '”', ')', ']', ' —', '-']) {
      expect(continuesSentence(`Il fait beau${end}`, 'et nous sortons.'), end).toBe(false);
    }
    expect(continuesSentence('Il fait beau.<sup><a href="#fn-1" class="footnote-ref">1</a></sup>', 'et nous sortons.')).toBe(false);
    expect(continuesSentence('« Il fait beau » ^[Note.]', 'et nous sortons.')).toBe(false);
  });

  it('keeps the break before a capital: headlines, salutations, signatures, datelines', () => {
    expect(continuesSentence('MARRIAGE OF THE DUKE OF HAMILTON', 'The marriage of the Duke of Hamilton…')).toBe(false);
    expect(continuesSentence('Mon cher Périvier', 'A propos de l\'incident…')).toBe(false);
    expect(continuesSentence('Poignée de mains,', 'Paul de Cassagnac')).toBe(false);
    expect(continuesSentence('del 25 Marzo 1877', 'PARTE PRIMA')).toBe(false);
    expect(continuesSentence('of the Duke and Duchess of Manchester', 'The ceremony takes place…')).toBe(false);
    expect(continuesSentence('a cena,', '25 minutes past.')).toBe(false);
    expect(continuesSentence('a cena,', '« et puis »')).toBe(false);
  });

  it('never joins block paragraphs or empty ones', () => {
    expect(continuesSentence('<h3 class="entry-section-heading">Titre</h3>', 'et puis.')).toBe(false);
    expect(continuesSentence('il dit', '<ul><li>et puis</li></ul>')).toBe(false);
    expect(continuesSentence('', 'et puis.')).toBe(false);
    expect(continuesSentence('<sup><a class="footnote-ref">1</a></sup>', 'et puis.')).toBe(false);
  });

  it('visible text drops refs, inline notes and tags; runSentenceJoins never joins the first', () => {
    expect(visibleParagraphText(' <em>a</em> b<sup><a>2</a></sup> ^[Note.] ')).toBe('a b');
    expect(runSentenceJoins(['un,', 'deux,', 'Trois,', 'quatre.', 'cinq'])).toEqual([false, true, false, true, false]);
  });

  it('marks the continuation in content.ts only inside a same-kind, same-source run', () => {
    const body = [
      '%% 901.0030 %%',
      '# Jeudi 15 février 1877',
      '',
      '%% 901.0031 %%',
      '%% kind: clipping source="Morning Post" %%',
      '> The bridegroom entered, accompanied by the Earl of Sandwich,',
      '',
      '%% 901.0032 %%',
      '%% kind: clipping source="Morning Post" %%',
      '> the Hon. A. Bourke and Colonel Steele.',
      '',
      '%% 901.0033 %%',
      '%% kind: clipping source="Morning Post" %%',
      '> MARRIAGE OF THE DUKE',
      '',
      '%% 901.0034 %%',
      '%% kind: clipping source="Morning Post" %%',
      '> The marriage took place,',
      '',
      '%% 901.0035 %%',
      '%% kind: clipping source="Times" %%',
      '> and other papers say so,',
      '',
      '%% 901.0036 %%',
      '%% kind: letter source="Times" %%',
      '> and a letter too,',
      '',
      '%% 901.0037 %%',
      'and Marie writes on,',
      '',
      '%% 901.0040 %%',
      '%% kind: other source="Liste" %%',
      'gants 10',
      '',
      '%% 901.0041 %%',
      '%% kind: other source="Liste" %%',
      'porte-monnaie 22',
      '',
      '%% 901.0038 %%',
      'and on.',
    ].join('\n');
    write('_original', '901', '1877-02-15', '', body);
    write('cz', '901', '1877-02-15', '', [
      '%% 901.0031 %%',
      '%% kind: clipping source="Morning Post" %%',
      '> Ženich vstoupil v doprovodu hraběte ze Sandwiche,',
      '',
      '%% 901.0032 %%',
      '%% kind: clipping source="Morning Post" %%',
      '> ctihodného A. Bourkea a plukovníka Steela.',
    ].join('\n'));

    const ps = getEntry('901', '1877-02-15', 'original')!.paragraphs;
    const joins = Object.fromEntries(ps.map(p => [p.id, p.kindJoinsPrevious ?? false]));
    expect(joins).toEqual({
      '901.0030': false,
      '901.0031': false,
      '901.0032': true,   // unfinished sentence + lowercase: runs on
      '901.0033': false,  // after a full stop
      '901.0034': false,  // after a headline
      '901.0035': false,  // other source: a different block
      '901.0036': false,  // other kind
      '901.0037': false,  // plain diary text is never joined
      '901.0040': false,
      '901.0041': false,  // a list (kind other): its items never join
      '901.0038': false,
    });
    // the continuation keeps its own paragraph, body and standalone block
    const cont = ps.find(p => p.id === '901.0032')!;
    expect(cont.kindBodyHtml).toMatch(/^<div class="para-kind-body">the Hon\./);
    expect(cont.html).toMatch(/^<blockquote class="para-kind para-kind-clipping"/);

    const cz = getEntry('901', '1877-02-15', 'cz')!.paragraphs.find(p => p.id === '901.0032')!;
    expect(cz.kindJoinsPrevious).toBe(true);
  });
});
