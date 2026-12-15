/**
 * Paragraph kinds: material Marie put in her notebooks that is not her running
 * diary text — pasted newspaper clippings, copied letters, struck-out passages,
 * marginal notes, notebook covers, the editors' notes on the physical
 * manuscript. In content files a kind is one marker line directly under the
 * paragraph ID, identical in every tree (docs/REBUILD_CARNET.md, "Paragraph kinds"):
 *
 *   %% 068.0456 %%
 *   %% kind: clipping source="Le Figaro, 12 février 1877" %%
 *   > Hier soir, à l'Opéra, …
 *
 * Clippings and letters are block quotations (`> ` lines). The page shows each
 * kind as its own block with a small label in the reading language.
 * Optional attributes, in any order: source="…", layout="verse" (verse inside
 * another kind: a letter or struck passage that is a poem), group="…" (splits
 * two adjacent runs of the same kind and source). In a `verse` paragraph, or
 * one with layout="verse", every line break is kept (issue #6).
 * Parsing mirrors KIND_CONTENT_PATTERN in src/shared/src/parser/patterns.ts.
 */
import { createT, contentPathToLocale } from '../i18n/astro';
import { escapeHtml } from './original-html';
import { markLabel, unclosedOpening, unwrapWholeMark, type MarkType } from './text-markers';

export type ParagraphKind = 'clipping' | 'letter' | 'rayé' | 'margin' | 'cover' | 'editorial' | 'verse' | 'other';
export type ParagraphKindLayout = 'verse';

export interface KindMarker {
  kind: ParagraphKind;
  source?: string;
  layout?: ParagraphKindLayout;
  group?: string;
}

/**
 * The whole marker line, `%%` wrapper included: group 1 = kind, group 2 = the
 * attributes (source/layout/group in any order, each at most once).
 */
export const KIND_LINE_PATTERN =
  /^\s*%%\s*kind:\s*(clipping|letter|rayé|raye|margin|cover|editorial|verse|other)(?!.*\ssource=".*\ssource=")(?!.*\slayout=".*\slayout=")(?!.*\sgroup=".*\sgroup=")((?:\s+(?:source="[^"]*"|group="[^"]*"|layout="verse"))*)\s*%%\s*$/;

/** Read a kind marker line; `raye` is accepted for `rayé`. */
export function parseKindLine(line: string): KindMarker | null {
  const m = line.match(KIND_LINE_PATTERN);
  if (!m) return null;
  const out: KindMarker = { kind: (m[1] === 'raye' ? 'rayé' : m[1]) as ParagraphKind };
  for (const a of (m[2] ?? '').matchAll(/(source|layout|group)="([^"]*)"/g)) {
    const value = a[2].trim();
    if (!value) continue;
    if (a[1] === 'layout') out.layout = value as ParagraphKindLayout;
    else out[a[1] as 'source' | 'group'] = value;
  }
  return out;
}

/** The Paragraph fields of a marker (kind, kindSource, kindLayout, kindGroup), unset ones left out */
export function kindFields(k: KindMarker | null): {
  kind?: ParagraphKind; kindSource?: string; kindLayout?: ParagraphKindLayout; kindGroup?: string;
} {
  if (!k) return {};
  return {
    kind: k.kind,
    ...(k.source ? { kindSource: k.source } : {}),
    ...(k.layout ? { kindLayout: k.layout } : {}),
    ...(k.group ? { kindGroup: k.group } : {}),
  };
}

/** Whether a paragraph keeps every line break: kind verse, or layout="verse" */
export function isVerse(kind: ParagraphKind | undefined, layout?: ParagraphKindLayout): boolean {
  return kind === 'verse' || layout === 'verse';
}

/** First kind marker among a cluster's lines, if any */
export function findKind(lines: string[]): KindMarker | null {
  for (const line of lines) {
    const k = parseKindLine(line);
    if (k) return k;
  }
  return null;
}

/**
 * Drop the blockquote markers (`> `) from the start of each line; the kind
 * wrapper draws the quotation instead. Diary prose never starts a line with `>`.
 */
export function stripQuoteMarkers(text: string): string {
  return text.replace(/^[ \t]*>[ \t]?/gm, '');
}

/** CSS-safe class suffix (rayé → raye) and i18n key */
const KEY: Record<ParagraphKind, string> = {
  clipping: 'clipping',
  letter: 'letter',
  'rayé': 'raye',
  margin: 'margin',
  cover: 'cover',
  editorial: 'editorial',
  verse: 'verse',
  other: 'other',
};

/** UI locale whose labels match a content tree: the label is part of the text's language. */
function labelLocale(contentPath: string) {
  if (contentPath === 'original' || contentPath === '_original') return 'fr' as const;
  return contentPathToLocale(contentPath);
}

/**
 * Kinds whose consecutive paragraphs from the same source form one block: a
 * clipping or letter pasted or copied over several paragraphs is one document,
 * a poem laid out one line per paragraph is one poem. Struck-out passages,
 * marginal notes and editors' notes each belong to their own spot in the
 * text, so they stay per paragraph, unless they are verse (layout="verse").
 */
const GROUPED_KINDS = new Set<ParagraphKind>(['clipping', 'letter', 'cover', 'verse', 'other']);

/** The block's label (kind name, the source as a citation, the language of a
 * foreign run: "Coupure de presse · Le Figaro · en anglais"), without its outer span */
export function kindLabelInnerHtml(kind: ParagraphKind, source: string | undefined, contentPath: string, lang?: string): string {
  const t = createT(labelLocale(contentPath));
  const label = escapeHtml(t(`paragraph.kind.${KEY[kind]}`));
  const sep = '<span class="para-kind-sep" aria-hidden="true"> · </span>';
  const cite = source ? `${sep}<cite class="para-kind-source">${escapeHtml(source)}</cite>` : '';
  const langName = lang ? kindLanguageName(lang, contentPath) : null;
  const langHtml = langName ? `${sep}<span class="para-kind-lang">${escapeHtml(langName)}</span>` : '';
  return `<span class="para-kind-name">${label}</span>${cite}${langHtml}`;
}

/** Plain-text label for aria-label and the like: "Coupure de presse · Le Figaro" */
export function kindLabelText(kind: ParagraphKind, source: string | undefined, contentPath: string, lang?: string): string {
  const t = createT(labelLocale(contentPath));
  const langName = lang ? kindLanguageName(lang, contentPath) : null;
  return [t(`paragraph.kind.${KEY[kind]}`), source, langName].filter(Boolean).join(' · ');
}

/** "anglicky" / "in English" / "en anglais" … for the label, or null when not listed */
function kindLanguageName(lang: string, contentPath: string): string | null {
  const key = `paragraph.kindLanguage.${lang}`;
  const name = createT(labelLocale(contentPath))(key);
  return name && name !== key ? name : null;
}

// Stems of language names in the notes translators put on a foreign passage
const NOTE_LANGUAGE_STEMS: Array<[RegExp, string]> = [
  [/^(?:english|angl|англ)/i, 'en'],
  [/^(?:italian|ital|італ|итал)/i, 'it'],
  [/^(?:latin|латин)/i, 'la'],
  [/^(?:russian|rus|рос)/i, 'ru'],
  [/^(?:german|něm|нім)/i, 'de'],
];

// A note that only says which language the original passage is in:
//   en `^[In English in the original.]`, `^[Newspaper clipping in English in the original.]`
//   cz `Pozn. překl.: V originále anglicky: popis …`
//   uk `В оригіналі англійською.`, `Англійською в оригіналі.`, `По-латині в оригіналі.`
//   a run note covers the paragraphs after its own (cz/CLAUDE.md, KRR 2026-10-01):
//   cz `Pozn. překl.: V originále anglicky (tento a dva následující odstavce).`
//   en `In Italian in the original (the printed concert programme, this and the next two paragraphs).`
const LANGUAGE_NOTE_PATTERNS: RegExp[] = [
  /^(?:newspaper clipping |letter )?in (\p{L}+) in the original(?=\s*[.:;(]|\s*$)/iu,
  /^Pozn\. překl\.: V originále (\p{L}+)(?=[\s:.,]|$)/u,
  /^В оригіналі (\p{L}+)/u,
  /^(?:По-)?(\p{L}+) в оригіналі/u,
];

/** The language phrase a note opens with, and its language ('en', 'it', …) */
function matchLanguageNote(note: string): { phrase: string; lang: string } | null {
  const text = note.replace(/<[^>]*>/g, '').replace(/^[\s*_]+|[\s*_]+$/g, '');
  for (const pattern of LANGUAGE_NOTE_PATTERNS) {
    const m = text.match(pattern);
    if (!m) continue;
    for (const [stem, code] of NOTE_LANGUAGE_STEMS) if (stem.test(m[1])) return { phrase: m[0], lang: code };
  }
  return null;
}

// Number words of run notes, by value
const RUN_COUNT_WORDS: Record<string, number> = Object.fromEntries([
  ['jeden', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset', 'jedenáct', 'dvanáct',
    'třináct', 'čtrnáct', 'patnáct', 'šestnáct', 'sedmnáct', 'osmnáct', 'devatenáct', 'dvacet'],
  ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'],
].flatMap(words => words.map((w, i) => [w, i + 1])));

// The run phrase of a note: „tento a (N) následující(ch) odstav…", "this and the next (N) paragraph(s)"
const RUN_PHRASE_PATTERNS: RegExp[] = [
  /tento a (?:(\d+|\p{L}+) )?následující(?:ch)? odstav\p{L}*/u,
  /this and the (?:next|following) (?:(\d+|\p{L}+) )?paragraphs?/iu,
];

/**
 * How many paragraphs after its own a language note covers: 2 for „(tento a dva
 * následující odstavce)", 1 for „(tento a následující odstavec)", 0 for a note
 * on one paragraph (or a count it cannot read). `note` is plain text or HTML.
 */
export function noteRunLength(note: string): number {
  const text = note.replace(/<[^>]*>/g, '');
  for (const pattern of RUN_PHRASE_PATTERNS) {
    const m = text.match(pattern);
    if (!m) continue;
    if (!m[1]) return 1;
    return /^\d+$/.test(m[1]) ? Number(m[1]) : RUN_COUNT_WORDS[m[1].toLowerCase()] ?? 0;
  }
  return 0;
}

/** A note without its run phrase: „…: program (tento a 4 následující odstavce)." → „…: program." */
function dropRunPhrase(note: string): string {
  let out = note;
  // the phrase alone in brackets, or the last item in them ("(the programme, this and the next two paragraphs)")
  for (const { source, flags } of RUN_PHRASE_PATTERNS) {
    out = out
      .replace(new RegExp(`\\s*\\(\\s*${source}\\s*\\)`, flags), '')
      .replace(new RegExp(`\\s*[,;]\\s*${source}(?=\\s*\\))`, flags), '');
  }
  return out;
}

/**
 * The language a note says its passage is in ('en', 'it', …), or null when the
 * note says something else. `note` is plain text or rendered HTML.
 */
export function noteLanguage(note: string): string | null {
  return matchLanguageNote(note)?.lang ?? null;
}

/**
 * What a language note says besides its language, for when a label names the
 * language instead: '' when nothing (the note can go), the note without its
 * language phrase ("Pozn. překl.: popis výzdoby kostela"), or the whole note
 * when the phrase cannot be cut out cleanly (it spans markup). `note` is
 * rendered HTML; null when it is not a language note.
 */
export function languageNoteRest(note: string): string | null {
  const match = matchLanguageNote(note);
  if (!match) return null;
  const at = note.indexOf(match.phrase);
  if (at < 0) return note;
  const rest = dropRunPhrase(note.slice(at + match.phrase.length)).replace(/^[\s:.,;–—-]+/, '');
  const restText = rest.replace(/<[^>]*>/g, '').replace(/[\s*_.,;:–—-]+/g, '');
  if (!restText) return '';
  const prefix = /^Pozn\. překl\.:/.test(match.phrase) ? 'Pozn. překl.: ' : '';
  return note.slice(0, at) + prefix + rest;
}

/** Rendered inline notes (`^[…]`, left as literal text by the renderer), with any breaks before them */
const INLINE_NOTE_HTML = /(?:\s*<br>)*\s*\^\[((?:(?!\]).)*)\]/gs;

/** The texts of a paragraph's rendered inline notes */
export function inlineNotes(html: string): string[] {
  return [...html.matchAll(INLINE_NOTE_HTML)].map(m => m[1]);
}

/** Languages named by a paragraph's inline language notes */
export function inlineNoteLanguages(html: string): string[] {
  return inlineNotes(html).map(noteLanguage).filter((lang): lang is string => lang !== null);
}

/**
 * Take the language out of a paragraph's language notes: an inline
 * `^[In English in the original.]` that says nothing else goes, one that says
 * more keeps the rest; the refs of the footnotes in `footnoteIds` go.
 */
export function stripLanguageNotes(html: string, footnoteIds: Set<string>): string {
  let out = html.replace(INLINE_NOTE_HTML, (whole, note) => {
    const rest = languageNoteRest(note);
    if (rest === null) return whole;
    return rest ? whole.replace(note, rest) : '';
  });
  for (const id of footnoteIds) {
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`<sup><a href="#fn-${escaped}"[^>]*>[^<]*</a></sup>`, 'g'), '');
  }
  return out.trim();
}

// Characters that close a sentence or a block of text: stops, colon and
// semicolon, closing (and stray opening) quotes and brackets, dashes. A
// paragraph that ends on anything else (a letter, a digit, a comma) leaves its
// sentence open.
const SENTENCE_CLOSERS = new Set([...'.!?…:;»«"”“„’‘›‹)]}–—―-']);

// Elements that make a paragraph a block of its own (headings, lists, tables):
// such a paragraph never flows into its neighbour.
const BLOCK_HTML = /<(?:h[1-6]|p|div|ul|ol|li|table|blockquote|figure|hr)\b/i;

const HTML_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/**
 * The text a reader sees in a paragraph's rendered HTML, trimmed: footnote
 * refs (`<sup>…</sup>`) and inline notes (`^[…]`) dropped, tags stripped,
 * entities decoded.
 */
export function visibleParagraphText(html: string): string {
  return html
    .replace(/<sup\b[^>]*>.*?<\/sup>/gs, '')
    .replace(INLINE_NOTE_HTML, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
      if (name[0] === '#') {
        const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
      }
      return HTML_ENTITIES[name.toLowerCase()] ?? whole;
    })
    .replace(/^[\s   ]+|[\s   ]+$/g, '');
}

/**
 * Whether paragraph `next` carries on the sentence that paragraph `prev`
 * leaves unfinished (open item C-36: a clipping or letter split mid-sentence
 * across paragraph IDs, 014.0061→0062 «…the Hon. G. Fitzwilliam, / the Hon.
 * A. Bourke…»). Both are rendered paragraph bodies, in any language. True only
 * when `prev` ends without a sentence closer (no stop, colon, closing quote,
 * bracket or dash after its last word, footnote refs and inline notes aside)
 * AND `next` opens with a lowercase letter: a headline, salutation, signature
 * or dateline also ends without a stop, but what follows it starts a new
 * sentence with a capital, so it keeps its break.
 */
export function continuesSentence(prevHtml: string, nextHtml: string): boolean {
  if (BLOCK_HTML.test(prevHtml) || BLOCK_HTML.test(nextHtml)) return false;
  const prev = visibleParagraphText(prevHtml);
  const next = visibleParagraphText(nextHtml);
  if (!prev || !next) return false;
  const last = [...prev].pop()!;
  if (SENTENCE_CLOSERS.has(last)) return false;
  return /^\p{Ll}/u.test(next);
}

/**
 * For each paragraph of a kind run (rendered bodies, in order), whether it
 * continues the previous one's sentence; the first never does.
 */
export function runSentenceJoins(bodies: string[]): boolean[] {
  return bodies.map((html, i) => i > 0 && continuesSentence(bodies[i - 1], html));
}

/** The paragraph's own text inside a kind block (struck through for rayé; verse lines kept) */
export function kindBodyHtml(html: string, kind: ParagraphKind, layout?: ParagraphKindLayout): string {
  const cls = isVerse(kind, layout) ? 'para-kind-body para-verse' : 'para-kind-body';
  return kind === 'rayé' ? `<del class="${cls}">${html}</del>` : `<div class="${cls}">${html}</div>`;
}

/** CSS class suffix / data-kind value of a kind (rayé → raye) */
export function kindKey(kind: ParagraphKind): string {
  return KEY[kind];
}

/** Clippings and letters are quotations: a blockquote; the rest a plain block */
export function isQuotedKind(kind: ParagraphKind): boolean {
  return kind === 'clipping' || kind === 'letter';
}

/**
 * Split paragraphs into runs that render as one block: consecutive paragraphs
 * of the same grouped kind (or verse layout), the same source and the same
 * group (both unset counts as the same). Everything else, including a lone
 * kind paragraph, is a run of one.
 */
export function kindRuns<T extends {
  kind?: ParagraphKind; kindSource?: string; kindLayout?: ParagraphKindLayout; kindGroup?: string;
}>(paragraphs: T[]): T[][] {
  const groups = (p: T) => !!p.kind && (GROUPED_KINDS.has(p.kind) || p.kindLayout === 'verse');
  const runs: T[][] = [];
  for (const p of paragraphs) {
    const run = runs[runs.length - 1];
    const prev = run?.[run.length - 1];
    if (prev && groups(p) && groups(prev) && prev.kind === p.kind && prev.kindSource === p.kindSource
      && prev.kindGroup === p.kindGroup) {
      run.push(p);
    } else {
      runs.push([p]);
    }
  }
  return runs;
}

/**
 * Wrap a paragraph's rendered HTML in its kind block: a blockquote for
 * clippings and letters, a plain block for the rest; a label (kind name, then
 * the source as a citation) opens it. `labelInner` overrides the label content
 * (content.ts passes it with the language's typography applied).
 */
export function wrapKindHtml(
  html: string, kind: ParagraphKind, source: string | undefined, contentPath: string,
  labelInner: string = kindLabelInnerHtml(kind, source, contentPath),
  layout?: ParagraphKindLayout,
): string {
  const key = KEY[kind];
  // An editors' note is already bracketed in the text; its label is for screen readers only.
  const labelClass = kind === 'editorial' ? 'para-kind-label sr-only' : 'para-kind-label';
  const head = `<span class="${labelClass}">${labelInner}</span>`;
  const tag = isQuotedKind(kind) ? 'blockquote' : 'div';
  const verse = layout === 'verse' ? ' para-layout-verse' : '';
  return `<${tag} class="para-kind para-kind-${key}${verse}" data-kind="${key}">${head}${kindBodyHtml(html, kind, layout)}</${tag}>`;
}

/** Up to this many words on one line, a struck passage is just struck: no label at all */
export const SHORT_MARK_MAX_WORDS = 5;
const SHORT_MARK_MAX_CHARS = 40;

/** Whether a block body is short enough to need no label (a word, a struck date line) */
export function isShortMarkBody(html: string): boolean {
  if (/<br\b|<h[1-6]\b/.test(html)) return false;
  const text = html.replace(/<sup\b[^>]*>.*?<\/sup>/gs, '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  return text.length <= SHORT_MARK_MAX_CHARS && text.split(' ').filter(Boolean).length <= SHORT_MARK_MAX_WORDS;
}

/**
 * A struck-out passage or a marginal note as a compact block (owner ruling
 * 2026-10-03): the text's own `[Rayé: …]` / `[Na okraji: …]` wrapper is
 * dropped (it repeated the block label), a short struck passage is simply
 * struck through with no label, and anything longer, and every marginal or
 * across-the-page note, gets a small lowercase label ("škrtnuto · brouillon
 * rayé, fin du cahier 43") instead of the kind heading.
 *
 * Applies to `rayé` and `margin` paragraphs, and to a paragraph without a kind
 * whose whole text is one such marker. Returns null for anything else.
 * `typo` applies the language's typography to the label.
 */
export function wrapMarkBlock(
  html: string, kind: ParagraphKind | undefined, source: string | undefined, contentPath: string,
  typo: (html: string) => string = h => h, layout?: ParagraphKindLayout,
): string | null {
  if (kind && kind !== 'rayé' && kind !== 'margin') return null;
  const whole = unwrapWholeMark(html);
  if (!kind && !whole) return null;
  const unclosed = whole || !kind ? null : unclosedOpening(html);
  const type: MarkType = whole?.type ?? unclosed?.type ?? (kind === 'rayé' ? 'struck' : 'margin');
  const struck = type === 'struck' || type === 'blacked';
  const inner = whole ? whole.inner : unclosed ? unclosed.rest : html;
  const key = kind ? KEY[kind] : struck ? 'raye' : 'margin';

  const short = struck && !source && isShortMarkBody(inner);
  const sep = '<span class="para-kind-sep" aria-hidden="true"> · </span>';
  const cite = source ? `${sep}<cite class="para-kind-source">${escapeHtml(source)}</cite>` : '';
  const labelClass = short ? 'para-kind-label sr-only' : 'para-kind-label para-kind-label-mini';
  const label = `<span class="${labelClass}">${typo(`<span class="para-kind-name">${escapeHtml(markLabel(type, contentPath))}</span>${cite}`)}</span>`;
  const verse = layout === 'verse' ? ' para-verse' : '';
  const body = struck
    ? `<del class="para-kind-body para-kind-body-${type}${verse}">${inner}</del>`
    : `<div class="para-kind-body${verse}">${inner}</div>`;
  const classes = ['para-kind', `para-kind-${key}`, 'para-kind-compact', `para-kind-mark-${type}`];
  if (verse) classes.push('para-layout-verse');
  return `<div class="${classes.join(' ')}" data-kind="${key}">${label}${body}${whole?.rest ?? ''}</div>`;
}
