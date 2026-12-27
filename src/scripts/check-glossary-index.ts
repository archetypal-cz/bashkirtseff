/**
 * Fails when a glossary entry's name would create an A–Z index letter outside
 * the alphabet of an edition (a quote, a bracket, a stray script…). Second half
 * of `just check-links-repo`, so CI runs it on content-only changes.
 * Needs no installed packages beyond tsx.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIARY_LANGUAGES } from '../frontend/src/lib/diary-lang-config';
import { describeOddEntries, oddIndexEntries, readGlossaryName } from '../frontend/src/lib/glossary-index-check';
import { readRetirementInfo } from '../frontend/src/lib/glossary-retirement';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/** Live entries of one tree by id; `_` files and folders are not entries. */
function readTree(tree: string): Map<string, { name: string; file: string }> {
  const out = new Map<string, { name: string; file: string }>();
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      if (item.name.startsWith('_')) continue;
      const full = path.join(dir, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.name.endsWith('.md')) {
        const id = item.name.slice(0, -3);
        const text = fs.readFileSync(full, 'utf-8');
        if (!readRetirementInfo(id, text).retired) out.set(id, { name: readGlossaryName(id, text), file: path.relative(ROOT, full) });
      }
    }
  };
  walk(path.join(ROOT, 'content', tree, '_glossary'));
  return out;
}

const original = readTree('_original');
if (original.size === 0) {
  console.error('Glossary index: no entries found in content/_original/_glossary');
  process.exit(1);
}
let failed = false;
for (const lang of DIARY_LANGUAGES) {
  const entries = [...new Map([...original, ...(lang.isTranslation ? readTree(lang.contentPath) : [])]).values()];
  const odd = oddIndexEntries(entries, lang.uiLocale);
  if (odd.length === 0) continue;
  failed = true;
  console.error(describeOddEntries(lang.urlPath, odd));
}
if (failed) process.exit(1);
console.log(`OK: all ${original.size} glossary names fall under a letter of the index alphabet in every edition.`);
