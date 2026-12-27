# Glossary open points, carnets 000–047 (gloss-a, 2026-12-27)

Branch `wave/2026-12-27-gloss-a`. Tag changes were made per paragraph in `_original` and in cz/uk/en/fr by explicit ID; no carnet-wide or repo-wide tag union was run.

## Done

- **B-58 (4)**, commit deac871034. The eight flagged passages (002.0199, 005.0275, 005.0278, 007.0397, 008.0232, 011.0328, 013.0145, 013.0279) are printed between stars on the Tome1/Tome2 scans; each was checked on the page image. Converted from italics to `==…==[^ID.r1]` with the standard footnote in `_original` and all trees. In fr 005, 007 and 008 the paragraph is not translated, so only the embedded French changed. The rest of B-58 was already done. The other tome 1–2 runs stay with C-17.
- **B-72 (1)**, commit d4f3355813. The empress at Monte Carlo is Maria Alexandrovna of Russia. *Journal de Monaco* no. 866 (2 Feb 1875) reports her incognito visit: train at 1.04, lunch at the Hôtel de Paris, walk in the Casino gardens, departure for Menton towards 3. The paper says «vendredi dernier» (29 Jan), Marie Thursday 28 Jan; the difference is noted, not resolved. 029.0094 and 029.0095 retagged IMPERATRICE_EUGENIE → RUSSIAN_EMPRESS; RUSSIAN_EMPRESS.md extended; uk footnote 029.0094 reworded (it said «probably»). B-72 (2)–(4) were already done.
- **B-68 (1) 007.0119**, commit b951ab95a7. «La fête d'Olga» = Olga Anitchkoff (0.85): the Anitchkoffs are with the family that day and evening, the Sapogenikoffs are in Geneva. Tagged; OLGA_ANITCHKOFF.md extended.
- **B-09**, commit 99c0ced2e9.
  - SOLOMINKA.md rewritten. The stub guessed at a paid companion of unknown sex; Marie explains the nickname herself in 102.0060: Mme Markevitch, later Baroness Derschau, «affreusement maigre».
  - TIBET merged into TEBBITT (0.85), TIBET kept as a retired redirect. «Tibet» stops on 15 Jan 1874 and «Tebbitt» starts on 19 Jan, among the same boys. The t.2/t.3 indexes make him a Barter, but 014.0213–0214 has Tibet present on an evening when «les Barter ne vinrent pas».
  - TORMOSOFF moved from culture/theater to people/mentioned (he is a person). This changes one tag line in 051/1876-01-03 in `_original` and each tree, inside the 049–077 slice; the link would break otherwise.
  - Checked, already done: the stubs SOROKA, HECTOR, PIETRO, STIOPA, GRITSIA, FIOULOULOU, GIRO, EMPEREUR, GORPINTCHENKO, DUMAS and RAVEL are retired redirects with no diary references; COCO is split.
- **B-50 (6), «la grande marquise»**, commit 9a5676f729. Most probably the marquise Viviani (0.85): in all ~30 passages of June–November 1874 (020–025) the bare «la marquise» is her, she is Polish, her husband an Italian marquis. 030.0139 and 030.0182 tagged; VIVIANI.md rewritten and states that the 1875 passages do not name her.

## No change needed

- **B-57 (1)**: the flagged paragraphs carry the Russian mark; 021.0417 has no starred run (the t.4 scan prints it plain, per the RSR note there). Can be ticked.
- **B-50 (4)**: every flagged paragraph I checked in 028, 030 and 032 carries the mark, 030.0206 included. Can be ticked.
- **B-08**: nothing left in 000–047 (LOUBA is tagged in 032, 045 and 059; ALEXIS.md is a full entry).

## Left open

| Point | State | What would settle it |
| --- | --- | --- |
| B-68 «à Millet» (014.0108, 014.0116) | Unidentified; a Nice meeting place (0.7), RSR note added | A Nice guide or directory of 1873–74 |
| B-50 Bottóne (028.0196, 030.0409) | Unidentified; web search found nothing | Nice directory or doctors' list, 1875 |
| B-50 «La fille du Balland» (030.0450) | *La Fille de Roland* still 0.55 | Nice theatre notices, 2 April 1875 |
| B-50 «mon oncle» (030.0186), «Mercator» (032.0371) | Not worked on again; 0.6–0.7 and 0.3 as before | — |
| B-57 (3) L'Obélisque | Not worked on again; uncertain-identity note is in the entry | Mouchy household, 1874 |
| B-28 (3) Figaro joke ad | Gallica returned 403 from this workspace | Le Figaro, 1–2 July 1875 |
| B-28 (4) «deux fenêtres ouvertes sur l'enfer» (035.0157) | Searched again, no source | — |
| B-28 (5) Saint-Pierre (035.0178) | Not worked on again; 0.75 | — |
| B-13 «pelotes jockey» (008.0308) | Not worked on again; 0.7 | — |
| B-11 catalogue readings 13, 30, 50 | Not worked on: not in carnets 000–047 | The catalogue scan |

## Owner decision

- **B-86**: Should the Jan–Apr 1875 Promenade man («le diable») stay tagged SIR_FREDERIC_JOHNSTONE, or move to OLLIVER, the name Marie gives him in her later margin note? Nothing retagged. Recommendation: keep SIR_FREDERIC_JOHNSTONE, because Marie goes on calling him Johnstone and both entries explain the mix-up.

## Met on the way, not fixed

- 014.0108 has broken italics, `dan*s la boutique* orientale`; the t.2 scan (PDF p. 240) prints «dans *la boutique* orientale», italic, no stars. 007/1873-07-23 has a similar `*dans un salon nat*urellement` (scan not checked).
- Solominka's first name is most probably Barbe (her signature, 011.0208). The indexes' «Marie Bogdanovna» comes from 006.0195, written while she was away from Nice; that woman is untagged, perhaps Mlle Marie Bogdanovna Anitchkoff (0.7).
- `just setup` rewrites `package-lock.json` (`dev` → `devOptional`); reverted here.
- The glossary skill describes `glossary-merge` without `--retire`, `--no-body` and `--clean`, which the script has and which keep old links alive.
