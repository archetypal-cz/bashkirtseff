/**
 * Regex patterns used for parsing diary entries
 */

/**
 * Paragraph ID pattern: %% 00.03 %% or %% 001.0001 %% or %% GLO_VISCONTI.0001 %% or %% SUM.001.0001 %%
 * Supported prefixes:
 * - Numeric (2-3 digits): diary entries (e.g., 001.0001)
 * - GLO_: glossary entries (e.g., GLO_VISCONTI.0001)
 * - SUM.: carnet summaries (e.g., SUM.001.0001)
 * Note: GLO_ IDs use CAPITAL_ASCII format [A-Z0-9_]+ (no accents or special characters)
 */
export const PARAGRAPH_ID_PATTERN = /^%%\s*((?:\d{2,3}|GLO_[A-Z0-9_]+|SUM\.\d{3}))\.(\d+)\s*%%$/;

/** Note pattern: %% 2025-12-07T16:00:00 LAN: "A quoi bon" - idiomatic expression... %% */
/** Also handles ISO format with milliseconds and timezone: 2025-12-07T16:00:00.000Z */
export const NOTE_PATTERN =
  /^%%\s*(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:?\d{2})?)\s+([A-Z]+):\s*([\s\S]*?)\s*%%$/;

/** Timestamp pattern for notes (without %% markers) */
/** Also handles ISO format with milliseconds and timezone */
export const TIMESTAMP_PATTERN =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:?\d{2})?)\s+([A-Z]+):\s+([\s\S]+)$/;

/** Glossary pattern: [#Person](path/to/glossary.md) */
export const GLOSSARY_PATTERN = /\[#([^\]]+)\]\(([^)]+)\)/g;

/** Footnote reference pattern: [^1] */
export const FOOTNOTE_REF_PATTERN = /\[\^([^\]]+)\]/g;

/** Footnote definition pattern: [^1]: Definition text */
export const FOOTNOTE_DEF_PATTERN = /^\[\^([^\]]+)\]:\s*(.+)$/;

/** A footnote definition continues on any following indented, non-empty line */
export const FOOTNOTE_CONTINUATION_PATTERN = /^[ \t]+\S/;

/** Header pattern: # Header or ## Subheader */
export const HEADER_PATTERN = /^(#{1,6})\s+(.+)$/;

/** Translation version pattern: %% v1.2 translated text %% */
export const VERSION_PATTERN = /^%%\s*v([\d._-]+)\s+(.+)\s*%%$/;

/** Translation version, comment markers already stripped: v1.2 translated text */
export const VERSION_CONTENT_PATTERN = /^v([\d._-]+)\s+([\s\S]+)$/;

/** Original text in comment (no version prefix) */
export const ORIGINAL_COMMENT_PATTERN = /^%%\s*([^v].+|v[^0-9].*)\s*%%$/;

/**
 * Role codes that may open an annotation comment. Superset of NOTE_ROLES:
 * FRE and REV occur in older files. Kept in step with KNOWN_ROLE_CODES in
 * src/frontend/src/lib/content.ts.
 */
export const ROLE_CODES_SOURCE = '(?:RSR|LAN|TR|RED|CON|PA|GEM|PPX|OPS|FRE|REV|ED|FAB|VOX|KRR)';

/** Untimestamped role note, markers stripped: `TR: kept the telegram style` */
export const UNTIMESTAMPED_ROLE_NOTE_PATTERN = new RegExp(`^${ROLE_CODES_SOURCE}:`);

/**
 * A timestamped role marker anywhere in a comment body (`… ; 2026-05-30T12:00:00 TR: …`).
 * Diary source never contains one, so its presence marks the span as annotation.
 */
export const EMBEDDED_ROLE_NOTE_PATTERN = new RegExp(
  `\\d{4}-\\d{2}-\\d{2}T[\\d:]+\\s*${ROLE_CODES_SOURCE}:`
);

/**
 * Paragraph KIND marker (docs/REBUILD_CARNET.md, "Paragraph kinds"): what sort
 * of material the paragraph is, when it is not Marie's own running diary text.
 * One line directly after the paragraph ID, identical in every tree:
 *
 *   %% kind: clipping source="Le Figaro, 12 février 1877" %%
 *
 * Kinds: clipping (pasted newspaper/printed matter), letter (a letter copied or
 * pinned into the notebook), rayé (a whole struck-out paragraph; words struck
 * inside a paragraph stay inline as `[Rayé: …]`), margin (marginal text),
 * cover (what Marie wrote on the notebook's cover or front pages; lives in the
 * carnet's cover entry `<first-entry-date>-cover.md`), editorial (a bracketed
 * note by the edition's editors about the physical manuscript), verse (a poem
 * or song: every line break of the paragraph is kept), other.
 *
 * Attributes, all optional, in any order, each at most once, values without
 * a double quote (canonical order, as formatKindMarker writes them:
 * layout, source, group):
 *   source="…"     newspaper and date, letter writer, author of a poem…
 *   layout="verse" verse inside another kind (a letter or struck passage that
 *                  is a poem): line breaks kept, the kind stays what it is
 *   group="…"      splits two adjacent runs that share kind and source
 *                  (consecutive paragraphs form one block when kind, source
 *                  and group are all equal)
 *
 *   %% kind: verse source="Musset, « Rolla »" %%
 *   %% kind: letter layout="verse" source="Lettre de Paul" group="2" %%
 */
export const PARAGRAPH_KINDS = ['clipping', 'letter', 'rayé', 'margin', 'cover', 'editorial', 'verse', 'other'] as const;
export type ParagraphKind = (typeof PARAGRAPH_KINDS)[number];
export type ParagraphKindLayout = 'verse';

// Shared pieces of the two patterns below. An attribute name repeated on the
// line makes it no marker (lookaheads; a value cannot hold a double quote, so
// ` source="` inside a value is impossible).
const KIND_NAMES = 'clipping|letter|rayé|raye|margin|cover|editorial|verse|other';
const KIND_NO_DUPES = '(?!.*\\ssource=".*\\ssource=")(?!.*\\slayout=".*\\slayout=")(?!.*\\sgroup=".*\\sgroup=")';
const KIND_ATTRS = '((?:\\s+(?:source="[^"]*"|group="[^"]*"|layout="verse"))*)';

/** The marker's body, comment wrapper stripped: group 1 = kind, group 2 = attributes */
export const KIND_CONTENT_PATTERN = new RegExp(`^kind:\\s*(${KIND_NAMES})${KIND_NO_DUPES}${KIND_ATTRS}\\s*$`);

/** The whole marker line: group 1 = kind, group 2 = attributes */
export const KIND_LINE_PATTERN = new RegExp(`^\\s*%%\\s*kind:\\s*(${KIND_NAMES})${KIND_NO_DUPES}${KIND_ATTRS}\\s*%%\\s*$`);

export interface KindMarker {
  kind: ParagraphKind;
  source?: string;
  layout?: ParagraphKindLayout;
  group?: string;
}

/** Read the attribute string (group 2 of the patterns) of a marker */
export function parseKindAttributes(attrs: string): Omit<KindMarker, 'kind'> {
  const out: Omit<KindMarker, 'kind'> = {};
  for (const m of attrs.matchAll(/(source|layout|group)="([^"]*)"/g)) {
    const value = m[2].trim();
    if (!value) continue;
    if (m[1] === 'layout') out.layout = value as ParagraphKindLayout;
    else out[m[1] as 'source' | 'group'] = value;
  }
  return out;
}

/** Parse a marker body (`kind: clipping source="…"`); `raye` is read as `rayé`. */
export function parseKindMarker(content: string): KindMarker | null {
  const m = content.trim().match(KIND_CONTENT_PATTERN);
  if (!m) return null;
  const kind = (m[1] === 'raye' ? 'rayé' : m[1]) as ParagraphKind;
  return { kind, ...parseKindAttributes(m[2] ?? '') };
}

/** Render the marker line for a kind, its source and other attributes (canonical order) */
export function formatKindMarker(
  kind: ParagraphKind, source?: string, attrs: { layout?: ParagraphKindLayout; group?: string } = {},
): string {
  const parts = [`kind: ${kind}`];
  if (attrs.layout) parts.push(`layout="${attrs.layout}"`);
  if (source) parts.push(`source="${source}"`);
  if (attrs.group) parts.push(`group="${attrs.group}"`);
  return `%% ${parts.join(' ')} %%`;
}

/** Old comment format: [//]: # ( comment content ) */
export const OLD_COMMENT_PATTERN = /^\[\/\/\]: # \((.*?)\)$/s;

/** New Obsidian inline format: %% comment content %% */
export const NEW_INLINE_PATTERN = /^%%\s*([^%\n]+?)\s*%%$/;

/** ISO date pattern in filenames: YYYY-MM-DD */
export const DATE_FILENAME_PATTERN = /^\d{4}-\d{2}-\d{2}/;

/** Section pattern for Carnet 000: 000-01.md */
export const SECTION_PATTERN = /^\d{2}-\d{2}\.md$/;

/**
 * Paragraph ID pattern (content only, no %% markers): 00.01 or GLO_VISCONTI.0001 or SUM.001.0001
 * Note: GLO_ IDs use CAPITAL_ASCII format [A-Z0-9_]+ (no accents or special characters)
 */
export const PARAGRAPH_ID_CONTENT_PATTERN = /^(?:\d+|GLO_[A-Z0-9_]+|SUM\.\d{3})\.\d+$/;

/** Same, capturing the carnet part and the sequence part separately */
export const PARAGRAPH_ID_PARTS_PATTERN =
  /^((?:\d{2,3}|GLO_[A-Z0-9_]+|SUM\.\d{3}))\.(\d+)$/;

/** Legacy paragraph ID line: [//]: # (081.0340) */
export const LEGACY_PARAGRAPH_ID_PATTERN =
  /^\[\/\/\]: # \(\s*((?:\d{2,3}|GLO_[A-Z0-9_]+|SUM\.\d{3}))\.(\d+)\s*\)$/;

/**
 * Summary paragraph ID pattern: %% SUM.001.0001 %%
 * Format: SUM.{3-digit carnet}.{4-digit sequence}
 */
export const SUMMARY_PARA_ID_PATTERN = /^%%\s*(SUM\.\d{3})\.(\d+)\s*%%$/;

/** Highlight pattern: ==highlighted text== */
export const HIGHLIGHT_PATTERN = /==([^=]+)==/g;

/** Italic pattern: *text* or _text_ */
export const ITALIC_STAR_PATTERN = /\*([^*]+)\*/g;
export const ITALIC_UNDERSCORE_PATTERN = /(?<!\w)_([^_]+)_(?!\w)/g;

/**
 * Check if a line is a comment line (starts with %% or is a footnote definition)
 */
export function isCommentLine(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.startsWith('%%')) return true;
  if (trimmed.startsWith('[^')) return true;
  return false;
}

/**
 * Remove all %% comment markers from text, leaving clean content
 */
export function stripCommentMarkers(text: string): string {
  // Remove entire %%...%% inline comments
  let result = text.replace(/%%[^%]*%%/g, '');
  // Remove any remaining %% markers
  result = result.replace(/%%/g, '');
  return result.trim();
}

/**
 * Strip all comments (both old and new format) from content
 */
export function stripAllComments(content: string): string {
  // Strip old format comments
  let result = content.replace(/\[\/\/\]: # \(.*?\)/gs, '');

  // Strip new inline comments: %% ... %% (with optional spaces)
  result = result.replace(/%%\s*[^%\n]+?\s*%%/g, '');

  // Strip new block comments: %%\n...\n%%
  result = result.replace(/%%\n.*?\n%%/gs, '');

  return result;
}

/**
 * Extract comment content from a line (either old or new format)
 * Returns [content, format] or null if not a comment
 */
export function extractCommentContent(
  line: string
): [string, 'old' | 'new'] | null {
  const trimmed = line.trim();

  // Try old format: [//]: # ( ... )
  const oldMatch = OLD_COMMENT_PATTERN.exec(trimmed);
  if (oldMatch) {
    return [oldMatch[1].trim(), 'old'];
  }

  // Try new format: %%...%%
  const newMatch = NEW_INLINE_PATTERN.exec(trimmed);
  if (newMatch) {
    return [newMatch[1].trim(), 'new'];
  }

  return null;
}

/**
 * Check if content is a paragraph ID (e.g., "01.23")
 */
export function isParagraphId(content: string): boolean {
  return PARAGRAPH_ID_CONTENT_PATTERN.test(content.trim());
}

/**
 * Check if content is a timestamped note
 */
export function isTimestampedNote(content: string): boolean {
  return TIMESTAMP_PATTERN.test(content.trim());
}

/**
 * Check if content contains glossary links
 */
export function hasGlossaryLinks(content: string): boolean {
  return /#\w+/.test(content);
}
