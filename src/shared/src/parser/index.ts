// Patterns
export {
  PARAGRAPH_ID_PATTERN,
  NOTE_PATTERN,
  TIMESTAMP_PATTERN,
  GLOSSARY_PATTERN,
  FOOTNOTE_REF_PATTERN,
  FOOTNOTE_DEF_PATTERN,
  HEADER_PATTERN,
  VERSION_PATTERN,
  ORIGINAL_COMMENT_PATTERN,
  OLD_COMMENT_PATTERN,
  NEW_INLINE_PATTERN,
  DATE_FILENAME_PATTERN,
  SECTION_PATTERN,
  PARAGRAPH_ID_CONTENT_PATTERN,
  PARAGRAPH_ID_PARTS_PATTERN,
  LEGACY_PARAGRAPH_ID_PATTERN,
  VERSION_CONTENT_PATTERN,
  FOOTNOTE_CONTINUATION_PATTERN,
  SUMMARY_PARA_ID_PATTERN,
  HIGHLIGHT_PATTERN,
  ITALIC_STAR_PATTERN,
  ITALIC_UNDERSCORE_PATTERN,
  ROLE_CODES_SOURCE,
  UNTIMESTAMPED_ROLE_NOTE_PATTERN,
  EMBEDDED_ROLE_NOTE_PATTERN,
  PARAGRAPH_KINDS,
  KIND_CONTENT_PATTERN,
  KIND_LINE_PATTERN,
  parseKindMarker,
  parseKindAttributes,
  formatKindMarker,
  isCommentLine,
  stripCommentMarkers,
  stripAllComments,
  extractCommentContent,
  isParagraphId,
  isTimestampedNote,
  hasGlossaryLinks,
} from './patterns.js';
export type { ParagraphKind, ParagraphKindLayout, KindMarker } from './patterns.js';

// Comment scanner
export type { CommentSegment, ScannedLine, CommentScanResult } from './comment-scanner.js';
export { scanComments } from './comment-scanner.js';

// Frontmatter
export type {
  FrontmatterResult,
  MarieAge,
  WorkflowStatus,
  EntryMetrics,
  EntryEntities,
  EntryMetadata,
} from './frontmatter.js';
export {
  parseFrontmatter,
  createFrontmatter,
  calculateMarieAge,
  extractDateFromFilename,
  detectLanguage,
} from './frontmatter.js';

// Parser
export { ParagraphParser, extractLanguagesFromGlossary } from './paragraph-parser.js';

// Glossary Parser
export { GlossaryParser, parseGlossaryEntry, parseGlossaryCategory } from './glossary-parser.js';

// Summary Parser
export { SummaryParser, parseSummaryFile, summaryExists } from './summary-parser.js';
