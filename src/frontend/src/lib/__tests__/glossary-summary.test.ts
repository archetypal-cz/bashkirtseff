import { describe, it, expect } from 'vitest';
import { isGlossaryMetadataLine } from '../content';

describe('isGlossaryMetadataLine', () => {
  it('flags the metadata bullets a stub entry opens with', () => {
    expect(isGlossaryMetadataLine('- Type: people - mentioned')).toBe(true);
    expect(isGlossaryMetadataLine('- Status: Stub entry (automatically generated)')).toBe(true);
    expect(isGlossaryMetadataLine('- **First mentioned**: 1873-01-11')).toBe(true);
    expect(isGlossaryMetadataLine('  - Key entries: 001.0004')).toBe(true);
  });

  it('flags whole-line bracketed placeholders', () => {
    expect(isGlossaryMetadataLine('[No description available - stub entry created from diary references]')).toBe(true);
    expect(isGlossaryMetadataLine('[Research needed]')).toBe(true);
  });

  it('leaves prose, content bullets and links alone', () => {
    expect(isGlossaryMetadataLine('Nice (Occitan: *Nissa*) was Marie’s primary home.')).toBe(false);
    expect(isGlossaryMetadataLine('- The diary: she mentions it twice')).toBe(false);
    expect(isGlossaryMetadataLine('[Art Practice](../culture/ART_PRACTICE.md) describes her training.')).toBe(false);
    expect(isGlossaryMetadataLine('[#Nice](../places/cities/NICE.md)')).toBe(false);
  });
});
