# Gemini as Czech chief editor — comparison pilot (cz-agy)

**Date:** 2026-12-27 · **Branch:** `wave/2026-12-27-cz-agy` · **Scope:** reports only, nothing under `content/` was changed.
**Lead:** Claude Fable 5.2 · **Editors under test:** Gemini Neon (xhigh) and Gemini Helium (xhigh) through `agy` 1.6.4 · **Blind judges:** Claude Fable 5.2 (all items) and Claude Opus (60 % of items).

## 1. Answer in short

**Mixed, leaning clearly positive: worth adding, but as a proposing reader, not as an editor with write access.**

- On 11 entries (247 paragraphs) Gemini Neon proposed a change in 59 of every 100 paragraphs, Helium in 53. Blind judges preferred the Gemini version to the current text in 85 % (Neon) and 82 % (Helium) of the changed paragraphs, called 11–15 % equal, and found it worse in 2 % (Neon 3 of 144, Helium 2 of 132).
- The value is not polish. Both models found **real defects that TR, RED, CON and one or two FAB passes had left**: a false friend against an explicit LAN note (*somnambule* → „náměsíčná“), a silent fact-correction of Marie (*la Paix et la guerre* → „Válku a mír“), non-words („neomrzte se“), calques that are not Czech („snít o žádném dobytí … jako provdaná a módní“), wrong prepositions („blahopřát za“), and three weak pun solutions for which both models independently found the same better one.
- The risk is equally real and of a specific kind: **about one changed paragraph in seven carries a new flaw** next to its gains (a sharpened word, a flattened repetition, an added „mnohem“, a wrong verb form), and the model defends every edit with the same confident one-line reason whether it is right or wrong. Volume is far above the brief's "most paragraphs stay unchanged".
- **No human native speaker has judged anything here.** The judges are LLMs; the owner's own reading of `side-by-side/` is the real test, and section 9 says where I expect him to disagree with the judges.

## 2. Setup

### 2.1 Tool behaviour (run log)

`agy` 1.6.4, print mode only: `agy -p "$(cat prompt.txt)" --model <id> --output-format json --print-timeout 1500s`, one call per entry, each call self-contained (brief + conventions + French + notes + current Czech), no `--continue`, no edit mode, no permission skipping, working directory an empty scratch folder outside the repository. The prompt is read from a file into one quoted argument (largest 29 KB, far below the per-argument limit); no shell interpretation touches it.

| Check | Result |
|---|---|
| Calls | 24 (22 sample runs + 2 extra bake-off runs), all `status: SUCCESS`, exit code 0, one turn each |
| Retries / failures / timeouts | 0 / 0 / 0 |
| Paragraph IDs in = IDs out | 24 of 24 runs complete, no extra IDs, no merged or split paragraphs |
| Output format obeyed | every run parseable by a strict parser; summary block present in all |
| Encoding | diacritics, „…“, ‚…‘, `==…==`, `[^…]` intact in every output; no replacement characters |
| French left in / commentary mixed into the Czech | none found |
| Footnote markers, `==` marks, italics, heading lines | intact in all 277 changed paragraphs |
| Line breaks inside a paragraph | 1 dropped (011.0212, a break before „Ach!“) |
| Files written by `agy` | none; scratch directory stayed empty; `git status` in the worktree shows only this report directory |
| Quota | 5-hour window 100 % → 30 %; weekly 100 % → 82 % for the whole pilot (1.33 M output tokens, over 90 % of them thinking tokens) |

Raw log (`model entry rc wall-time`):

```
gemini-helium-xhigh 080-1878-05-19 rc=0 wall=152s
gemini-4-hydrogen-xhigh 080-1878-05-19 rc=0 wall=266s
gemini-4-neon-xhigh 080-1878-05-19 rc=0 wall=335s
gemini-helium-xhigh 014-1873-12-27 rc=0 wall=164s
gemini-4-carbon-high 080-1878-05-19 rc=0 wall=609s
gemini-4-neon-xhigh 014-1873-12-27 rc=0 wall=349s
gemini-helium-xhigh 058-1876-04-16 rc=0 wall=215s
gemini-4-neon-xhigh 011-1873-10-23 rc=0 wall=492s
gemini-helium-xhigh 071-1877-05-09 rc=0 wall=196s
gemini-helium-xhigh 099-1883-05-17 rc=0 wall=160s
gemini-4-neon-xhigh 066-1876-10-07 rc=0 wall=434s
gemini-4-neon-xhigh 058-1876-04-16 rc=0 wall=633s
gemini-helium-xhigh 105-1884-07-15 rc=0 wall=263s
gemini-helium-xhigh 011-1873-10-23 rc=0 wall=185s
gemini-4-neon-xhigh 086-1879-09-14 rc=0 wall=299s
gemini-helium-xhigh 066-1876-10-07 rc=0 wall=208s
gemini-4-neon-xhigh 071-1877-05-09 rc=0 wall=449s
gemini-helium-xhigh 086-1879-09-14 rc=0 wall=145s
gemini-helium-xhigh 100-1883-08-07 rc=0 wall=202s
gemini-4-neon-xhigh 100-1883-08-07 rc=0 wall=564s
gemini-4-neon-xhigh 099-1883-05-17 rc=0 wall=393s
gemini-helium-xhigh 106-1884-10-01 rc=0 wall=208s
gemini-4-neon-xhigh 106-1884-10-01 rc=0 wall=442s
gemini-4-neon-xhigh 105-1884-07-15 rc=0 wall=489s
```

Mean wall time per entry: **Neon 442 s** (297–631 s), **Helium 189 s** (143–263 s). Mean output per entry: Neon 62 k tokens, Helium 48 k (about 2,800 and 2,100 per paragraph). Three to four calls in parallel ran without throttling.

### 2.2 Which model, and how it was decided

`agy models` lists four Google families (Neon, Carbon, Helium, Hydrogen) with effort tiers; the changelog says nothing about their ranking. I did ask each model what it is, and discarded the answers: they only repeat the product label. The decision rests on three observable things:

1. **Listing and orchestrator.** Neon is listed first; the two "Orchestrator" entries are built on Neon and Carbon, so those two are the planner-grade tier.
2. **Throughput on the same 12.8 KB prompt.** Hydrogen and Helium emit about 240 tokens/s, Neon about 135, Carbon about 100: Hydrogen and Helium behave like the fast tier, Neon and Carbon like the heavy one. Carbon tops out at `high` and took 607 s for 17 paragraphs.
3. **A quality probe on one real entry** (080/1878-05-19, 17 paragraphs, all four families at their top effort). All four independently flagged the same real defects (*somnambule*, *non content de*, „blahopřát za“, „níže“ for *ci-attaché*), which is itself a finding. Neon was the only one to repair the dash convention and to argue its pun decision both ways; Helium was the only one to attempt a new pun; Hydrogen was the most conservative (8 changes) and caught *Si !* ≠ „Ba!“; Carbon found the same defects and tried a pun of its own („zbaven způsobilosti / nezpůsobilý“), at twice Neon's time.

**Chief editor: `gemini-4-neon-xhigh`. Comparison arm: `gemini-helium-xhigh`** (different family, less than half the time, visibly bolder). Hydrogen and Carbon ran only on the probe entry; their outputs are in `raw/`.

### 2.3 Sample

Eleven entries, 247 paragraphs, about 7,200 Czech words, chosen through the WORDPLAY/pun LAN notes in `_original` (191 entries carry one) and spread over years and registers:

| Entry | Why |
|---|---|
| 011/1873-10-23 | Nice, age 14; the duke's wedding; English code-switching; pun *engagement … d'âne* |
| 014/1873-12-27 | Nice; long satirical society panorama (1,000 words in 21 paragraphs), mock titles, biblical echo |
| 058/1876-04-16 | Naples/Rome; dialogue with Pietro; bilingual slip *buggia / bougie* |
| 066/1876-10-07 | Russian journey (Gavrontsi); address to the reader; *ennuyeux / ennuyés*, *maîtresse* twice |
| 071/1877-05-09 | Florence; *brouillé* in two senses, song lyric, Blanche / *blanche* |
| 080/1878-05-19 | Paris studio year; gossip, anonymous bawdy letter, *invalidé / invalide* |
| 086/1879-09-14 | Paris; the satirical republican menu (*Gibier à la séminariste*, *Bombe à l'Amnistie*) |
| 099/1883-05-17 | Paris; long reflective entry on Bastien-Lepage; joke on her own deafness |
| 100/1883-08-07 | Deafness, despair, God who "does not hear"; Raphael and the Louvre |
| 105/1884-07-15 | Long reflective entry: Maupassant's portrait, movement in painting, Tolstoy and Zola |
| 106/1884-10-01 | Last notebook; illness, the family, *lady Man-quée* |

Five entries are from 000–077 and six from 078–106. **Correction to the premise:** the frontmatter `redaction_passes` does not follow the 000–077 / 078–106 line. 011 and 014 record one FAB pass, 058–086 two, 099–106 one. The tables below therefore report both splits.

### 2.4 The editor prompt (exact)

One prompt per entry: the brief below, then for every paragraph `### ID`, `FR:`, `POZN:` (LAN notes in full, RSR notes cut at 500 characters), `CZ:` and the Czech footnotes as read-only context. A complete example is in `prompts/example-full-prompt-080-1878-05-19.txt`. The brief was written in Czech, tested on 080/1878-05-19, and used unchanged afterwards.

````markdown
Jsi šéfredaktor(ka) nakladatelství, které vydává český literární překlad úplného, necenzurovaného deníku Marie Bashkirtseffové (psán francouzsky 1873–1884; Marie je rusko-ukrajinská šlechtična, později malířka v Paříži, zemřela v pětadvaceti). Dostáváš jeden deníkový záznam: po odstavcích francouzský originál (FR), redakční poznámky k originálu (POZN — LAN = jazykové, RSR = věcné; jsou anglicky) a současné české znění (CZ). Překlad už prošel překladatelem, redaktorem, závěrečným čtením a jedním až dvěma koly stylistického leštění — je tedy slušný. Tvým úkolem je poslední, šéfredaktorské čtení.

## Co hledáme

Češtinu **češtější a plynulejší**, aniž by utrpěl Mariin styl a přesnost překladu. Text má znít, jako by jej psala česky česká autorka 19. století — ne jako chytrý přepis z francouzštiny. Zasahuj tam, kde:

- věta kopíruje francouzskou stavbu (vytýkací *c'est … que* → „je to … co“, jmenný styl místo slovesa, nadbytečná přivlastňovací zájmena, „mít/dělat“ jako kalk za *avoir/faire*, francouzský slovosled, špatně postavené příklonky, předložkové kalky, falešní přátelé);
- existuje přirozenější, výstižnější nebo živější české slovo či obrat, které říká **totéž** ve **stejném rejstříku**;
- překlad je nepřesný, něco změkčuje, přiostřuje, vynechává nebo přidává;
- rytmus věty drhne, ačkoli Mariina francouzská věta plyne (a naopak: kde je Marie úsečná, překotná, neuhlazená, **nech ji takovou**).

**Slovní hříčky, dvojsmysly, rýmy, ozvěny slov:** nepřekládej je doslova. Hledej českou hříčku obdobnou nebo analogickou; nejde-li to na témže místě, kompenzuj ji o kousek vedle v tomtéž záznamu (jiný vtip, zvuková hra, dvojsmysl tam, kde ho čeština nabízí). Každou takovou věc výslovně označ řádkem `HŘÍČKA:`. Pokud současné řešení hříčky obstojí, řekni to a nech ho být. Pokud žádné dobré řešení není, řekni to poctivě — vynucená hříčka je horší než žádná.

**Nechat dobrou větu na pokoji je ctnost.** Neměříme, kolik toho změníš, ale tvůj úsudek. Neměň slovo za synonymum jen proto, že bys to napsal(a) jinak. Každá změna musí být obhajitelná před autorkou i před čtenářem. Očekáváme, že většina odstavců zůstane beze změny.

## Závazné konvence (neporušit)

1. **Nic nepřidávat, nic nevypouštět.** Každý odstavec vrať pod stejným ID, jeden k jednomu; nespojuj, nerozděluj, nepřesouvej věty mezi odstavci (kompenzovaná hříčka smí být v jiném odstavci, ale obsah odstavců zůstává).
2. **Marii věcně neopravuj.** Její omyly, pravopis jmen, nedokončené věty, neuzavřené závorky, opakování, výpustky (…) zůstávají, jak jsou.
3. **Vlastní jména, přezdívky, tituly a ustálené termíny** ponech přesně v té podobě, v jaké jsou v současném českém znění (jsou zamčené překladovou pamětí) — včetně skloňování či neskloňování.
4. **Rejstřík:** psaná, lehce starobylá čeština 19. století, čtivá pro dnešního čtenáře. Mimo přímou řeč *nemohu / mohu / lépe*, ne „nemůžu / můžu / líp“. Žádný dnešní slang ani modernismy; „moc“ nepřidávat jako zesilovač. Přechodníky a starší tvary jen s mírou.
5. **Přímá řeč** v českých uvozovkách „…“ (zavírací je “ U+201C), uvozovací věta mimo uvozovky; citát uvnitř ‚…‘. Ne pomlčkami po francouzsku. Polopřímá řeč a Mariino oslovování sebe či čtenáře bez uvozovek.
6. **Bohu, Kristu, Panně Marii se tyká**, zájmena velkým písmenem (Ty, Tě, Tvůj), i když Marie francouzsky vyká.
7. **Cizojazyčné pasáže** (angličtina, italština, ruština…, i ponechaná francouzská slovíčka) jsou v češtině přeloženy a označeny `==…==`, originál je v poznámce pod čarou. Značky `==…==`, odkazy na poznámky `[^…]`, kurzivu `*…*`, nadpis `# …` a řádkování uvnitř odstavce (verše, jídelní lístek) zachovej; text uvnitř `==…==` smíš zlepšit. Texty poznámek pod čarou (POZN. POD ČAROU) jsou jen pro kontext — neměň je; pokud by tvá změna poznámku znepřesnila, upozorni na to v důvodu.
8. Česká interpunkce: pomlčka s mezerami ( – ), data „11. ledna 1873“, desetinná čárka.
9. Marie je žena: 1. osoba v ženském rodě. Pozor na osobu v podmínkových větách (*si je* → kdybych, *si on/il* → kdyby).
10. *sans doute* posuď pokaždé zvlášť (často „jistě, bezpochyby“, jen někdy „nejspíš“).

## Formát odpovědi (přesně dodrž — zpracovává se strojově)

Pro **každý** odstavec vstupu, ve stejném pořadí, jeden blok:

```
### 086.0279
STAV: beze změny
```

nebo

```
### 086.0279
STAV: změna
CZ: <celé nové znění odstavce, se vším všudy — včetně nadpisu, značek, řádkování>
DŮVOD: <jedna řádka na každou změnu: „původní“ → „nové“ — proč>
DŮVOD: <další změna…>
HŘÍČKA: <jen pokud se odstavec týká slovní hry: co dělá originál, co dělá tvé řešení, případně kde je kompenzace>
```

Smíš přidat řádek `POZN. RED.: …` k odstavci beze změny, pokud v něm vidíš skutečný problém, který neumíš uspokojivě vyřešit (nebo hříčku, jejíž současné řešení výslovně schvaluješ). Na konec připoj blok:

```
### SOUHRN
<3–6 vět: celkový dojem z češtiny záznamu, nejzávažnější nálezy, co bys doporučil(a) překladatelskému týmu.>
```

Nic dalšího nepiš — žádný úvod, žádné soubory, žádné nástroje; odpověz jen textem v tomto formátu.

## Záznam k redakci
````

Not given to Gemini: the Translation Memory, the glossary, neighbouring entries, and the earlier TR/RED/CON/FAB comments in the Czech files. That last omission matters and is discussed in section 9.

### 2.5 Evaluation method

1. **Mechanical** (scripts in `scripts/`): IDs, markers, quotes, line breaks, banned colloquial forms, length ratio, capitalised names lost, French left in, commentary in text, encoding.
2. **Blind judging.** For each paragraph changed by at least one model, a fresh-context judge saw the French, the editorial notes and two or three Czech versions (current, Neon, Helium; identical versions collapsed) under labels A/B/C shuffled per paragraph, with dashes normalised in all versions so that the glyph could not betray the current text. The judge scored accuracy, naturalness and voice (1–5), listed concrete defects per version, and ranked the versions in tiers ("equal" explicitly encouraged). Judge 1 (Fable) judged all 161 items; Judge 2 (Opus) independently judged the six entries 011, 058, 080, 099, 105, 106 (97 items, 60 %). Brief: `prompts/judge-brief.md`; packets, key and raw verdicts: `judges/`.
3. **Classification** (derived after unblinding): *improvement* = ranked above the current text, no defect named; *improvement with flaw* = ranked above, but a judge named a defect in it; *neutral* = same tier; *split* = two judges on opposite sides of equal; *worse* = ranked below, no named defect; *error* = ranked below with a named defect.
4. **Lead's own reading** of every wordplay case and of every item not classed as a clean improvement, against the French.

## 3. Numbers

### 3.1 Volume

| | Paragraphs | Changed | per 100 | of which wording / punctuation only / dash glyph only |
|---|---|---|---|---|
| Neon | 247 | 145 | **59** | 140 / 4 / 1 |
| Helium | 247 | 132 | **53** | 129 / 3 / 0 |

Early carnets (011–071, 117 paragraphs): Neon 56, Helium 50 per 100. Late carnets (080–106, 130 paragraphs): Neon 61, Helium 56 per 100.

### 3.2 Judged quality of the changed paragraphs

| Arm | Judged | Improvement | Improvement with flaw | Neutral | Neutral with flaw | Split | Worse | Error |
|---|---|---|---|---|---|---|---|---|
| **Neon** | 144 | 107 (74 %) | 16 (11 %) | 12 (8 %) | 4 (3 %) | 2 (1 %) | 0 | 3 (2 %) |
| **Helium** | 132 | 86 (65 %) | 22 (17 %) | 14 (11 %) | 5 (4 %) | 3 (2 %) | 1 (1 %) | 1 (1 %) |

| Arm × period | Judged | Improvement | Impr. with flaw | Neutral (incl. flawed) | Split | Worse + error |
|---|---|---|---|---|---|---|
| Neon, early 011–071 | 66 | 50 (76 %) | 6 (9 %) | 8 (12 %) | 1 | 1 (2 %) |
| Neon, late 080–106 | 78 | 57 (73 %) | 10 (13 %) | 8 (10 %) | 1 | 2 (3 %) |
| Helium, early 011–071 | 59 | 40 (68 %) | 7 (12 %) | 10 (17 %) | 1 | 1 (2 %) |
| Helium, late 080–106 | 73 | 46 (63 %) | 15 (21 %) | 9 (12 %) | 2 | 1 (1 %) |

By recorded FAB passes: entries with one pass (146 paragraphs): Neon changed 60 per 100 and 51 per 100 were judged improved; entries with two passes (101 paragraphs): 57 changed, 48 improved. Helium: 53 / 42 and 54 / 46. **A second FAB pass made no measurable difference to what Gemini still found**, and neither did early versus late.

Mean judge scores on the changed paragraphs (1–5):

| | accuracy | naturalness | voice |
|---|---|---|---|
| Current text (Judge 1 / Judge 2) | 4.2 / 3.9 | 3.8 / 3.5 | 4.1 / 3.7 |
| Neon (Judge 1 / Judge 2) | 4.8 / 4.8 | 4.9 / 4.7 | 4.9 / 4.7 |
| Helium (Judge 1 / Judge 2) | 4.7 / 4.7 | 4.6 / 4.5 | 4.7 / 4.6 |

Defect types the judges named in Gemini versions (some inherited from the current text, see 014.0243 below): Neon 29 (softened 5, convention 5, omission 4, grammar 4, lost wordplay 4, mistranslation 4, addition 3); Helium 42 (mistranslation 9, addition 8, convention 6, softened 5, omission 4, register 3, sharpened 3). **Helium's characteristic fault is adding and sharpening; Neon's is smoothing.**

### 3.3 Judge agreement

167 arm-items were judged twice. Same verdict (better / equal / worse) in 132 (**79 %**); opposite verdicts (one better, one worse) in 5 (3 %); the remaining 30 are better-versus-equal. Cohen's κ = 0.38, modest because nearly everything sits in one category (Judge 1: 77 % better; Judge 2: 83 % better), so chance agreement is already high. The judges disagree on *how often a change is merely equal*, almost never on direction.

### 3.4 Per entry

| Entry | Paras | FAB passes | Arm | Changed | Time | Output tok. | Impr. | Impr.+flaw | Neutral | Neutral+flaw | Split | Worse | Error | Judges |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 011/1873-10-23 | 22 | 1 | Neon | 13 | 491 s | 68k | 9 | 2 | 1 | 0 | 0 | 0 | 1 | 2 |
| 011/1873-10-23 | 22 | 1 | Helium | 10 | 183 s | 46k | 8 | 1 | 1 | 0 | 0 | 0 | 0 | 2 |
| 014/1873-12-27 | 21 | 1 | Neon | 11 | 348 s | 50k | 7 | 1 | 3 | 0 | 0 | 0 | 0 | 1 |
| 014/1873-12-27 | 21 | 1 | Helium | 9 | 162 s | 43k | 4 | 1 | 3 | 0 | 0 | 0 | 1 | 1 |
| 058/1876-04-16 | 32 | 2 | Neon | 18 | 631 s | 88k | 13 | 2 | 2 | 0 | 1 | 0 | 0 | 2 |
| 058/1876-04-16 | 32 | 2 | Helium | 17 | 213 s | 51k | 12 | 3 | 1 | 0 | 1 | 0 | 0 | 2 |
| 066/1876-10-07 | 23 | 2 | Neon | 12 | 432 s | 61k | 11 | 0 | 1 | 0 | 0 | 0 | 0 | 1 |
| 066/1876-10-07 | 23 | 2 | Helium | 15 | 205 s | 53k | 11 | 1 | 2 | 1 | 0 | 0 | 0 | 1 |
| 071/1877-05-09 | 19 | 2 | Neon | 12 | 446 s | 61k | 10 | 1 | 0 | 1 | 0 | 0 | 0 | 1 |
| 071/1877-05-09 | 19 | 2 | Helium | 8 | 194 s | 48k | 5 | 1 | 0 | 2 | 0 | 0 | 0 | 1 |
| 080/1878-05-19 | 17 | 2 | Neon | 11 | 333 s | 45k | 6 | 2 | 1 | 0 | 1 | 0 | 0 | 2 |
| 080/1878-05-19 | 17 | 2 | Helium | 10 | 150 s | 35k | 6 | 2 | 1 | 0 | 1 | 0 | 0 | 2 |
| 086/1879-09-14 | 10 | 2 | Neon | 5 | 297 s | 41k | 3 | 0 | 0 | 2 | 0 | 0 | 0 | 1 |
| 086/1879-09-14 | 10 | 2 | Helium | 5 | 143 s | 36k | 4 | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| 099/1883-05-17 | 12 | 1 | Neon | 8 | 392 s | 55k | 7 | 1 | 0 | 0 | 0 | 0 | 0 | 2 |
| 099/1883-05-17 | 12 | 1 | Helium | 7 | 158 s | 41k | 3 | 3 | 1 | 0 | 0 | 0 | 0 | 2 |
| 100/1883-08-07 | 28 | 1 | Neon | 17 | 562 s | 79k | 12 | 1 | 1 | 1 | 0 | 0 | 2 | 1 |
| 100/1883-08-07 | 28 | 1 | Helium | 15 | 200 s | 49k | 9 | 3 | 2 | 0 | 0 | 1 | 0 | 1 |
| 105/1884-07-15 | 36 | 1 | Neon | 28 | 487 s | 71k | 23 | 3 | 2 | 0 | 0 | 0 | 0 | 2 |
| 105/1884-07-15 | 36 | 1 | Helium | 25 | 261 s | 68k | 20 | 4 | 1 | 0 | 0 | 0 | 0 | 2 |
| 106/1884-10-01 | 27 | 1 | Neon | 10 | 441 s | 60k | 6 | 3 | 1 | 0 | 0 | 0 | 0 | 2 |
| 106/1884-10-01 | 27 | 1 | Helium | 11 | 206 s | 48k | 4 | 2 | 2 | 2 | 1 | 0 | 0 | 2 |

"Changed" includes punctuation-only and dash-only paragraphs; the class columns cover judged paragraphs only.

### 3.5 Mechanical

- IDs one-to-one, nothing dropped or added at paragraph level, in every run.
- Names and locked terms: the automatic check raised 15 flags, all false positives or intended (inflected forms, „Mac-Nezdaří“ → „Man-ko“). No locked name was altered. Nobody addressed God with *vy*.
- Quotes: no French dialogue dashes introduced, no wrong closing glyph. Both models corrected „…“. → „….“ in 011.0196. Neon moved Marie's own gloss out of Pietro's quotation marks (058.0103).
- Register: no „nemůžu / můžu / líp“ introduced; Neon in particular moved „co nejdřív“ → „co nejdříve“, „Dřív“ → „Dříve“, „snáz“ → „snáze“.
- Never-fact-correct: respected, and enforced against the current text (105.0207). Breaches of the "leave her rough" side: Neon changed *Ah misère.* to „Ach, bído!“ (105.0203); Helium joined a sentence Marie left broken (106.0130). (The „!“ for Marie's final „?“ in 105.0206, which Judge 2 booked against both versions, is in the current text already.)
- **Dashes.** The house rule is „ – “. The Czech tree has „ — “ on about 14,200 lines and „ – “ on about 2,900 (in the sample: 080 has 1,164 em dashes in the carnet, 105 has 6). Both models removed every em dash from every paragraph they touched (42 and 40 occurrences → 0), often replacing a dash that has no counterpart in the French by a comma. Every model's summary names "too many dashes where Marie has a comma" as the tree's most visible habit.

## 4. Examples

All wordplay cases of the sample come first, then the most instructive other edits. "Judges" gives the blind preference for that version against the current text (Judge 1, Judge 2 where there were two). Full paragraphs are in `side-by-side/`.

**011.0198**

- French: Ce mariage a fait une si grande sensation que même "Le Derby" en parle entre ses engagements de chevaux. Mais n'est-ce pas un engagement ? - d'âne.
- Current: Tahle svatba způsobila takovou senzaci, že o ní píše dokonce i „Le Derby“, mezi koňskými závazky. Ale copak to není závazek? — oslí.
- Neon: Ten sňatek vzbudil takovou senzaci, že o něm píše dokonce i „Le Derby“ mezi koňskými přihláškami. Ale copak to nejsou ohlášky? – oslí. — judges: better, better
- Helium: Ten sňatek způsobil takovou senzaci, že o něm píše dokonce i „Le Derby“, mezi přihláškami koní. Ale copak to nejsou ohlášky? – oslí. — judges: better, better
- Verdict: **Real improvement, the best edit of the pilot.** *Engagement* = race entry and betrothal. The current „závazky / závazek“ means neither in Czech. Both models independently built the pun on the „odhlášky a přihlášky“ of 011.0196: horse *přihlášky* → wedding *ohlášky* – oslí. Neon's adjective pair koňskými/oslí lands better.

**106.0138**

- French: Mme Mac-Kay est à Paris; Je dis lady Mac-Kay et Bojidar dit: lady Man-quée.[^3]
- Current: Paní Mac-Kay je v Paříži. Já říkám lady Mac-Kay a Bojidar říká: „lady Mac-Nezdaří.“[^106.138.1]
- Neon: Paní Mac-Kay je v Paříži. Já říkám lady Mac-Kay a Bojidar říká: „Lady Man-ko.“[^106.138.1] — judges: better, better
- Helium: Paní Mac-Kay je v Paříži. Já říkám lady Mac-Kay a Bojidar říká: „lady Man-ko.“[^106.138.1] — judges: better, better
- Verdict: **Real improvement** (both models, independently). „Man-ko“ sounds like *Man-quée* and means a shortfall; „Mac-Nezdaří“ explains instead of punning. Guardrail case: the footnote quotes the old form and must be edited with it — neither model could (footnotes were read-only), and only Neon's reason mentioned it.

**080.0189**

- French: > Popaul vous m'entendez bien. Savez-vous honorable que l'eau me vient à la bouche car bien qu'invalidé vous n'êtes pas invalide complètement. Si !
- Current: > *Popaule — dobře mě slyšíte. Víte, vážený, že se mi sbíhají sliny — neboť ačkoli jste byl zneplatněn, neplatný docela nejste. Ba!*
- Neon: > *Popaule, dobře mi rozumíte. Víte, ctihodný, že se mi sbíhají sliny, neboť ačkoli jste byl zneplatněn, neplatný docela nejste. Ba!* — judges: better, better
- Helium: > *Popaule, dobře mě slyšíte. Víte, ctihodný, že se mi sbíhají sliny, neboť ačkoli jste byl invalidován, úplný invalida nejste. Ba!* — judges: better, better
- Verdict: **Split between the arms.** Helium's „invalidován / úplný invalida“ restores the bawdy sense (both judges prefer it for the pun) but keeps the mistranslated „dobře mě slyšíte“; Neon fixes *vous m'entendez bien* → „dobře mi rozumíte“ and *honorable* → „ctihodný“ but explicitly defends the bloodless „zneplatněn / neplatný“. The right text is a hybrid; neither model produced it alone.

**080.0190**

- French: > Votre jour sera le mien, votre heure la mienne, vos armes... les nôtres.
- Current: > *Váš den bude mým, vaše hodina mou, vaše zbraně... naše.*
- Neon: > *Váš den bude můj, vaše hodina má, vaše zbraně... naše.* — judges: equal, better
- Helium: unchanged
- Verdict: Neutral-to-better: „můj / má“ runs into „naše“ more cleanly than the instrumentals; the double sense of „zbraně“ was already right and both models said so.

**011.0210**

- French: On va au Français. Pourvu que le duc de Hamilton se marie plus vite ! Je suis suspendue, et c'est pire que de tomber au diable.
- Current: Jdeme do Francouzského divadla. Kéž se vévoda z Hamiltonu ožení co nejdřív! Visím v nejistotě a je to horší než spadnout k čertu.
- Neon: Jdeme do Francouzského divadla. Kéž se vévoda z Hamiltonu ožení co nejdříve! Visím ve vzduchu a je to horší než spadnout k čertu. — judges: better, better
- Helium: unchanged
- Verdict: **Real improvement** (Neon): „Visím ve vzduchu“ keeps the physical image that „spadnout k čertu“ answers; „visím v nejistotě“ explained the joke away.

**014.0257**

- French: Enfin moi, Marie, je finis la longue série de bêtises et je vais me coucher. Que ceux qui ont des oreilles écoutent ce que je dirai en rêvant à mon oreiller.
- Current: Nakonec já, Marie, končím tuhle dlouhou řadu hloupostí a jdu spát. Kdo má uši, slyš, co budu říkat ve snu svému polštáři.
- Neon: Nakonec já, Marie, končím tu dlouhou řadu hloupostí a jdu spát. Kdo má uši, slyš, co budu ve snu říkat své podušce. — judges: equal
- Helium: Nakonec já, Marie, končím tuhle dlouhou řadu hloupostí a jdu spát. Kdo má uši, slyš, co budu říkat ve snu své podušce. — judges: equal
- Verdict: Neutral restyle with a nice idea: *oreilles / oreiller* → „uši / podušce“ (both models). The judge calls it equal; the lead finds the echo real but faint. Owner's taste.

**058.0103**

- French: — Oh ! dit-il, je ne vous croirai pas, vous ne dites que des bougies, (buggia[^8] , en italien mensonge ).
- Current: „Ach!“ řekl, „nevěřím vám — říkáte jen svíčky[^058.103.1] (*buggia* — v italštině lež).“
- Neon: „Ach!“ řekl, „neuvěřím vám, říkáte samé svíčky“[^058.103.1] (*buggia*, v italštině lež). — judges: better, better
- Helium: „Ach!“ řekl. „Neuvěřím vám – říkáte samé svíčky[^058.103.1] (*buggia* – v italštině lež).“ — judges: better, better
- Verdict: Wordplay left as is by both (Marie glosses *buggia* herself, so the pun cannot be naturalised) — correct restraint. Neon also noticed that Marie's gloss sat inside Pietro's quotation marks and moved it out; Helium left it in.

**058.0106**

- French: Cela nous a fait rire et pendant deux jours je n'ai fait que répéter: quand on prend quelqu'un à Rome et qu'il n'y a pas de correspondance, on dit toujours des bougies .
- Current: To nás rozesmálo a dva dny jsem jen opakovala: když si v Římě někoho chytíte a není spojení, říká se vždy svíčky.
- Neon: To nás rozesmálo a dva dny jsem jen opakovala: když v Římě někoho chytíte a není žádná odezva, říkáte vždy svíčky. — judges: worse, better
- Helium: To nás rozesmálo a dva dny jsem jen opakovala: když si v Římě někoho chytíte a není spojení, říkají se vždy svíčky. — judges: better, better
- Verdict: **Neon worse on the pun, judges split.** *Prendre … correspondance* is a railway double sense; Neon's „není žádná odezva“ explains it and loses it. Helium keeps „chytíte … není spojení“ and only repairs the number („říkají se“).

**066.0708**

- French: Chers et fichus-lecteurs, ne vous lassez pas, sûrement je vous dirai quelque bonne histoire dans la suite. Vivez de ma vie, ennuyez-vous, attendez avec moi, je vous promets de tout faire pour m'amuser. Hé ! après tout, si vous aimiez mieux lire quelque roman crasseux, lisez ! Je suis d'avance persuadée que tous vous êtes des pédants, ou des ignorants, des ennuyeux ou des ennuyés, en un mot un troupeau de canailles qui en masse peut flatter ma vanité, mais, chacun à part, ne sont bons à rien.
- Current: Drazí a proklatí-čtenáři, neomrzte se, jistě vám časem povím nějakou pěknou historku. Žijte mým životem, nuďte se, čekejte se mnou, slibuji vám, že udělám všechno, abych se bavila. Ech! Koneckonců, jestli byste raději četli nějaký špinavý román, tak čtěte! Už předem jsem přesvědčena, že jste všichni pedanti nebo nevzdělanci, nudní nebo znudění, jedním slovem stádo lůzy, které jako celek může lichotit mé ješitnosti, ale jednotlivě nestojí za nic.
- Neon: Drazí a proklatí-čtenáři, neztrácejte trpělivost, jistě vám časem povím nějakou pěknou historku. Žijte mým životem, nuďte se, čekejte se mnou, slibuji vám, že udělám všechno, abych se bavila. Ech! Koneckonců, kdybyste raději četli nějaký špinavý román, jen čtěte! Už předem jsem přesvědčena, že jste všichni pedanti nebo nevzdělanci, nudní nebo znudění, jedním slovem stádo lůzy, které jako celek může lichotit mé ješitnosti, ale jednotlivě nestojí za nic. — judges: better
- Helium: Drazí a proklatí-čtenáři, ať vás to neomrzí, jistě vám časem povím nějakou pěknou historku. Žijte mým životem, nuďte se, čekejte se mnou, slibuji vám, že udělám všechno, abych se bavila. Ech! Koneckonců, kdybyste raději četli nějaký špinavý román, čtěte! Už předem jsem přesvědčena, že jste všichni pedanti nebo nevzdělanci, nudní nebo znudění, jedním slovem stádo lůzy, které jako celek může lichotit mé ješitnosti, ale každý z nich zvlášť nestojí za nic. — judges: better
- Verdict: Pun pair *ennuyeux / ennuyés* = „nudní nebo znudění“ kept by both (good restraint). Both remove „neomrzte se“, which is not Czech; Helium's „ať vás to neomrzí“ is the exact fix.

**066.0710**

- French: Enfin, avec l'aide de Dieu, je suis parvenue à tout ce que je désirais ici. Je suis la maîtresse, on me respecte, on m'obéit, je suis ce que je [Mots noircis: deviens pourtant] au bout d'un certain temps. Mon père est à mon service autant que le lui permettent ses *engagements.* Vous pensez bien que moi, la fille, je n'ai pas la prétention ridicule de supplanter la maîtresse. J'attends Mme Tutcheff, elle m'est très nécessaire. J'attends Pacha. Il télégraphie à la Princesse, lui demandant ce qu'i […]
- Current: Konečně jsem s Boží pomocí dosáhla všeho, co jsem si tu přála. Jsem tu paní, respektují mě, poslouchají mě, jsem tím, čím se [Začerněná slova: přece stávám] po jisté době. Otec je mi k službám, nakolik mu to jeho *závazky* dovolují. Jistě chápete, že já, dcera, nemám ten směšný nárok vytlačit paní jeho srdce. Čekám paní Tutcheffovou, velmi ji potřebuji. Čekám Pašu. Telegrafuje Kněžně a ptá se, čím si zasloužil takovou nelibost.
- Neon: Konečně jsem s Boží pomocí dosáhla všeho, co jsem si tu přála. Jsem paní domu, respektují mě, poslouchají mě, jsem tím, čím se [Začerněná slova: přece stávám] po jisté době. Otec je mi k službám, nakolik mu to jeho *závazky* dovolují. Jistě chápete, že já, dcera, nemám tu směšnou ctižádost vytlačit paní jeho srdce. Čekám paní Tutcheffovou, velmi ji potřebuji. Čekám Pašu. Telegrafuje Kněžně a ptá se, čím si zasloužil takovou nelibost. — judges: better
- Helium: Konečně jsem s Boží pomocí dosáhla všeho, co jsem si tu přála. Jsem tu paní, respektují mě, poslouchají mě, jsem tím, čím se [Začerněná slova: přece stávám] po jisté době. Otec je mi k službám, nakolik mu to jeho *závazky* dovolují. Jistě chápete, že já, dcera, nemám tu směšnou troufalost vytlačit paní jeho srdce. Čekám paní Tutcheffovou, velmi ji potřebuji. Čekám Pašu. Telegrafuje Kněžně a ptá se, čím si zasloužil takovou nelibost. — judges: better
- Verdict: *Maîtresse* twice: the existing „paní … paní jeho srdce“ is kept; Neon sharpens the echo with „Jsem paní domu“. Small real improvement; „ctižádost“ for *prétention* is better than „nárok“.

**071.0206**

- French: # Mercredi 9 mai 1877 / Vous vous souvenez que Larderel avait porté pendant deux jours mon petit peigne ? Eh bien c'est cela qui a tout brouillé. D'ailleurs, nous ne sommes pas brouillés parce que je lui ai donné ce peigne, mais je lui ai donné ce peigne parce que nous devions nous brouiller... tout de même... voyez ce que c'est... Sur le premier papier sur lequel je lui avais donné mon adresse était peint... un oiseau bleu très pâle s'envolant dans les nuages et laissant derrière lui un cœur plus […]
- Current: # Středa 9. května 1877 / Vzpomínáte si, že Larderel nosil dva dny můj hřebínek? Nuže, právě to všechno pokazilo. Ostatně jsme se nerozkmotřili proto, že jsem mu ten hřebínek dala, ale dala jsem mu ten hřebínek, protože jsme se rozkmotřit měli… a přece… vidíte, jak to chodí… Na prvním papíře, na kterém jsem mu dala svou adresu, byl namalován… velmi bledě modrý pták, vzlétající do oblak a zanechávající za sebou srdce ještě bledší, napůl smazané, s těmito verši z „Pavla a Virginie“:
- Neon: # Středa 9. května 1877 / Vzpomínáte si, že Larderel nosil dva dny můj hřebínek? Nuže, právě to všechno pokazilo. Ostatně jsme se nerozkmotřili proto, že jsem mu ten hřebínek dala, ale dala jsem mu ten hřebínek, protože jsme se rozkmotřit měli… a přece… vidíte, jak to chodí… Na prvním papíře, na němž jsem mu dala svou adresu, byl namalován… velmi bledý modrý pták, jak vzlétá do oblak a zanechává za sebou srdce ještě bledší, napůl smazané, s těmito verši z „Pavla a Virginie“: — judges: equal
- Helium: # Středa 9. května 1877 / Vzpomínáte si, že Larderel nosil dva dny můj hřebínek? Nuže, právě to všechno rozházelo. Ostatně jsme se nerozházeli proto, že jsem mu ten hřebínek dala, ale dala jsem mu ten hřebínek, protože jsme se rozházet měli… a přece… vidíte, jak to chodí… Na prvním papíře, na kterém jsem mu dala svou adresu, byl namalován… velmi bledě modrý pták, vzlétající do oblak a zanechávající za sebou srdce ještě bledší, napůl smazané, s těmito verši z „Pavla a Virginie“: — judges: better
- Verdict: **Helium bolder and (judge 1) better:** *brouillé* in two senses → one verb „rozházelo / nerozházeli / rozházet“. Neon declares the pun untranslatable, keeps „pokazilo / rozkmotřili“ and adds an error of its own („velmi bledý modrý pták“ for *bleu très pâle*).

**071.0207**

- French: “L'oiseau s'envole / Là-bas, là-bas, / L'oiseau s'envole / Et ne revient pas.”
- Current: „Ptáček odlétá / tam, tam daleko, / ptáček odlétá / a už se nevrací.“
- Neon: „Ptáček odlétá / v dál, tam do dáli, / ptáček odlétá / a už se nevrátí.“ — judges: better
- Helium: unchanged
- Verdict: **Mixed.** Neon rhymes the song (dáli / nevrátí) at the cost of varying what the French simply repeats and of the tense. Defensible for a lyric, but it is an addition.

**071.0218**

- French: Comme exprès et par hasard nous avons trouvé des places à côté d'elle ce soir. Le comte de Mirafiore étant absent, elle y est venue avec sa fille Blanche, blanche de peau, blanche de caractère, blanche de conduite. Avec ses beaux yeux candides et capricieux et ses superbes cheveux blonds qui tombent jusqu'à terre, à ce qu'a dit Madame Gaston de Larderel dont j'ai entendu la conversation avec une dame. Je vous dis que nous nous trouvions au milieu d'eux. La vieille comtesse m'examinait sans se gê […]
- Current: Jako schválně a náhodou jsme dnes večer našly místa vedle ní. Protože hrabě de Mirafiore nebyl ve městě, přišla tam se svou dcerou Blanche, bílou pletí, bílou povahou, bílou chováním.[^071.218.1] S krásnýma očima, bezelstnýma a rozmarnýma, a nádhernými plavými vlasy, které jí sahají až na zem, jak říkala manželka Gastona de Larderela, jejíž rozhovor s jednou dámou jsem zaslechla. Říkám vám, že jsme se ocitly přímo uprostřed nich. Stará hraběnka si mě bez ostychu prohlížela, a s takovou dobrotou, že mě to dojalo.
- Neon: unchanged
- Helium: Jako schválně a náhodou jsme dnes večer našly místa vedle ní. Protože hrabě de Mirafiore nebyl přítomen, přišla tam se svou dcerou Blanche, která je bílá pletí, bílá povahou, bílá chováním.[^071.218.1] S krásnýma očima, bezelstnýma a rozmarnýma, a nádhernými plavými vlasy, které jí sahají až na zem, jak říkala manželka Gastona de Larderela, jejíž rozhovor s jednou dámou jsem zaslechla. Říkám vám, že jsme se ocitly přímo uprostřed nich. Stará hraběnka si mě bez ostychu prohlížela, a s takovou dobrotou, že mě to dojalo. — judges: equal
- Verdict: Blanche / *blanche* ×3: Neon leaves it (right); Helium's „která je bílá…“ slackens the triple. Neutral at best.

**086.0283**

- French: *Gibier à la séminariste* (dernièrement de jeunes séminaristes se promenant dans le Bois de Meudon ont été atteints par du plomb n° 4 parti d'un fusil invisible et jusqu'à présent inconnu.
- Current: *Zvěřina po seminaristicku* (nedávno byli mladí seminaristé, kteří se procházeli v meudonském lese, zasaženi broky číslo 4 z neviditelné a dosud neznámé pušky.
- Neon: *Zvěřina po seminaristicku* (když se nedávno mladí seminaristé procházeli v meudonském lese, zasáhly je broky číslo 4 z neviditelné a dosud neznámé pušky. — judges: better
- Helium: *Zvěřina po seminaristicku* (nedávno mladé seminaristy při procházce v Meudonském lese zasáhly broky číslo 4 z neviditelné a dosud neznámé pušky. — judges: better
- Verdict: Menu pun *gibier* = „Zvěřina“ kept by both; both turn the French passive into natural active Czech. Small real improvement.

**099.0466**

- French: Naturellement c'est le maréchal qui me donne le bras pour aller à la salle à manger et je tâche d'être aimable. Il est sourd de sorte que je ne le suis presque pas et j'écoute avec complaisance des anecdotes historiques sues par cœur.
- Current: Rámě do jídelny mi samozřejmě nabízí maršál a já se snažím být roztomilá. Je hluchý, takže já vedle něj skoro hluchá nejsem, a s ochotou poslouchám historické anekdoty, které zná nazpaměť.
- Neon: Do jídelny mi samozřejmě nabízí rámě maršál a já se snažím být milá. Je hluchý, takže já skoro ne, a ochotně poslouchám historické anekdoty, které zná nazpaměť. — judges: better, better
- Helium: Do jídelny mi samozřejmě nabízí rámě maršál a já se snažím být milá. Je hluchý, takže já vedle něj skoro hluchá nejsem, a s ochotou poslouchám historické anekdoty, které zná nazpaměť. — judges: better, better
- Verdict: **Judges agree, with a caveat.** Neon's „Je hluchý, takže já skoro ne“ keeps Marie's dry ellipsis; the current „vedle něj skoro hluchá nejsem“ explains the joke. Judge 2 notes the ellipsis is brisk but a little cryptic.

**100.0539**

- French: C'est à s'asseoir et à pleurer. Je me demande si je vais prier ou dire que Dieu n'existe pas. S'il existe il est comme moi, il n'entend pas !
- Current: Člověk by si sedl a plakal. Přemítám, zda se mám modlit, nebo říci, že Bůh neexistuje. Existuje-li, je jako já – neslyší!
- Neon: unchanged (note: „il n'entend pas“ hraje na dvojí význam – tělesnou hluchotu (ozvěna „je n'entends pas bien“ / „špatně slyším“ z 100.0529) i nevyslyšení modliteb; české „neslyší!“ zachovává oba významy i lexikální vazbu na 100.0529 a plně obstojí.…)
- Helium: unchanged
- Verdict: *Il n'entend pas* (hears / heeds): both leave „neslyší!“ alone and Neon says why. Correct restraint.

**105.0204**

- French: Si je meurs jamais ce sera d'indignation devant la bêtise humaine qui est infinie comme dit Flaubert, feu le patron de cette vache de, non de ce taureau de Maupassant.
- Current: Zemřu-li kdy, zemřu rozhořčením nad lidskou hloupostí, která je nekonečná, jak říká Flaubert, zesnulý mistr té krávy – ne, toho býka Maupassanta.
- Neon: Zemřu-li kdy, zemřu rozhořčením nad lidskou hloupostí, která je nekonečná, jak říká Flaubert, zesnulý mistr toho vola – ne, toho býka Maupassanta. — judges: equal, equal
- Helium: unchanged
- Verdict: **Neutral, a matter of taste** (both judges: equal). „toho vola – ne, toho býka“ is the natural Czech insult but changes cow → ox and drops the sex change that makes Marie's self-correction funny.

**080.0179**

- French: Mouzay et sa fille à dîner. La fille me raconte qu'il y a une Mme Presseq, une petite bourgeoise de Vauban, laide, commune, aux grands pieds, mais somnambule, que Popaul croit inspirée sans laquelle il ne fait rien, à laquelle il donne tout son argent, qui lui procure des maîtresses, raccommode ses chaussettes, tient ses comptes et que tant que cette femme l'aura il ne se mariera jamais, il paraît qu'il a dit que :
- Current: Mouzayová a její dcera k večeři. Dcera mi vypráví, že je jakási paní Presseqová — nějaká maloměšťačka z Vaubanu, ošklivá, obyčejná, s velkýma nohama, ale náměsíčná — o níž Popaul věří, že je inspirovaná; bez ní nedělá nic, dává jí všechny peníze — obstarává mu milenky, spravuje mu ponožky, vede jeho účty — a dokud ho tato žena bude mít, nikdy se neožení; prý řekl:
- Neon: Mouzayová a její dcera k večeři. Dcera mi vypráví, že existuje jakási paní Presseqová, maloměšťačka z Vaubanu, ošklivá, obyčejná, s velkýma nohama, ale jasnovidka, kterou Popaul pokládá za osvícenou, bez níž nic nedělá, jíž dává všechny peníze, která mu obstarává milenky, spravuje ponožky, vede účty, a že dokud ho ta žena bude mít, nikdy se neožení; prý řekl: — judges: better, better
- Helium: Mouzayová a její dcera k večeři. Dcera mi vypráví, že je jakási paní Presseqová, maloměšťačka z Vaubanu, ošklivá, obyčejná, s velkýma nohama, ale jasnovidná, o níž Popaul věří, že má vnuknutí, bez níž nic nedělá, které dává všechny peníze, která mu obstarává milenky, látá ponožky, vede účty, a že dokud ho ta žena bude mít v hrsti, nikdy se neožení; prý řekl: — judges: better, better
- Verdict: **Real improvement; both caught an error four review passes missed:** *somnambule* is a clairvoyant medium (the LAN note says so), not „náměsíčná“. Both also restore the breathless chain of relatives. Each adds a flaw: Neon „existuje“ (flat), Helium „mít v hrsti“ (sharpens plain *l'aura*).

**080.0187**

- French: > Non content de faire des visites à Passy et à Chaillot vous faites des fêtes de nuit chez vous. Où peut-on avoir des billets de faveur pour vos orgies ???
- Current: > *Nespokojen s návštěvami v Passy a Chaillot pořádáte u sebe noční slavnosti. Kde lze sehnat volné vstupenky na vaše orgie???*
- Neon: > *Nestačí vám, že chodíte na návštěvy do Passy a do Chaillot, ještě u sebe pořádáte noční slavnosti. Kde lze dostat volné vstupenky na vaše orgie???* — judges: better, better
- Helium: > *Nestačí vám návštěvy v Passy a v Chaillot, ještě u sebe pořádáte noční slavnosti. Kde lze dostat volné vstupenky na vaše orgie???* — judges: better, better
- Verdict: **Real improvement:** *Non content de* = „Nestačí vám…“, not „Nespokojen s návštěvami“.

**105.0207**

- French: En lisant il y a quelques années la Paix et la guerre du Comte Tolstoïj'en ai été frappée au point de m'écrier: mais c'est comme Zola ! Et c'est vrai, on consacre une étude dans la Revue des "Deux mondes" à notre Tolstoï aujourd'hui et mon cœur de Russe en bondit d'allégresse.
- Current: Když jsem před několika lety četla Válku a mír hraběte Tolstého, tak mě to zasáhlo, že jsem zvolala: „Ale to je jako Zola!“ A je to pravda – dnes věnuje Revue des Deux Mondes studii našemu Tolstému a mé ruské srdce poskakuje radostí.
- Neon: Když jsem před několika lety četla Mír a válku hraběte Tolstého, tak mě to ohromilo, že jsem zvolala: „Ale to je jako Zola!“ A je to pravda – v Revue des Deux Mondes dnes věnují studii našemu Tolstému a mé ruské srdce z toho poskakuje radostí. — judges: better, better
- Helium: Když jsem před několika lety četla Mír a válku hraběte Tolstého, tak mě to ohromilo, že jsem zvolala: „Ale to je jako Zola!“ A je to pravda – Revue des Deux Mondes dnes věnuje studii našemu Tolstému a mé ruské srdce z toho poskakuje radostí. — judges: better, better
- Verdict: **Real improvement, policy-relevant:** Marie wrote *la Paix et la guerre*; the current Czech silently corrects her to „Válku a mír“. Both models restore her order, citing the never-fact-correct rule.

**100.0534**

- French: Bojidar alors ? Ça m'est égal, mais... Car il ne faut rêver aucune conquête, j'en aurai marié et à la mode, autrement non... Mariage d'amour, c'est introuvable... Enfin d'ici un an ça se décidera.
- Current: Bojidar tedy? Je mi to jedno, ale... Neboť nesmím snít o žádném dobytí – budu je mít jako provdaná a módní, jinak ne... Sňatek z lásky – to je k nenalezení... Ostatně, do roka se to rozhodne.
- Neon: Bojidar tedy? Je mi to jedno, ale... Neboť nesmím snít o žádných milostných úspěších – ty budu mít, až budu vdaná a v módě, jinak ne... Sňatek z lásky – to je k nenalezení... Koneckonců do roka se to rozhodne. — judges: better
- Helium: Bojidar tedy? Je mi to jedno, ale... Neboť o žádných výbojích nesmím snít – budu je mít, až se vdám a budu v módě, jinak ne... Sňatek z lásky – to je k nenalezení... Ostatně do roka se to rozhodne. — judges: better
- Verdict: **Real improvement (Neon).** „snít o žádném dobytí … jako provdaná a módní“ is not Czech; Neon's „milostných úspěších … až budu vdaná a v módě“ is. Helium's „výbojích“ is military and half-opaque.

**011.0211**

- French: Vraiment je ne pensais pas il y a un an que je le regretterais sérieusement, mais je le regrette très sérieusement, plus sérieusement qu'on pense. Je l'aimais, que dis-je je l'aime encore; et lorsqu'on perd celui qu'on aime ce n'est pas perdre cent francs à Monaco.
- Current: Opravdu jsem si před rokem nemyslela, že se mi po něm bude vážně stýskat, ale stýská se mi po něm velmi vážně, vážněji, než by kdo řekl. Milovala jsem ho, co to říkám, pořád ho miluji; a když člověk ztratí toho, koho miluje, není to jako ztratit sto franků v Monaku.
- Neon: Skutečně jsem si před rokem nemyslela, že se mi po něm bude doopravdy stýskat, ale stýská se mi po něm doopravdy, mnohem více, než by kdo řekl. Milovala jsem ho, co to říkám, stále ho miluji; a když člověk ztratí toho, koho miluje, není to jako ztratit sto franků v Monaku. — judges: worse, worse
- Verdict: **Error (both judges: worse).** Marie hammers *sérieusement* three times; Neon dissolves it into „doopravdy … doopravdy, mnohem více“, dropping *très* and adding „mnohem“. Exactly the smoothing the brief forbade.

**100.0543**

- French: Divin, divin,... divin, est-il divin ? Le caractère du Divin est de nous ravir et de transporter nos pensées en des régions célestes. Raphaël me fatigue.
- Current: Božský, božský... božský – je skutečně božský? Božské se vyznačuje tím, že nás uchvacuje a přenáší naše myšlenky do nebeských oblastí. Rafael mě unavuje.
- Neon: Božský, božský... božský – je skutečně božský? Podstatou Božského je, že nás uchvacuje a unáší naše myšlenky do nebeských sfér. Rafael mě unavuje. — judges: worse
- Helium: Božský, božský... božský – je skutečně božský? Znakem Božského je uchvacovat nás a přenášet naše myšlenky do nebeských sfér. Rafael mě unavuje. — judges: equal
- Verdict: **Error (Neon):** *le caractère du Divin* is its mark, not its essence („Podstatou“). Helium's „Znakem Božského je…“ is right.

**100.0536**

- French: J'en deviendrai folle et mes cheveux blanchiront.
- Current: Z toho se zblázním a zbělí mi vlasy.
- Neon: Zblázním se z toho a vlasy mi zbělají. — judges: worse
- Helium: Z toho se zblázním a zbělejí mi vlasy. — judges: equal
- Verdict: **Error (Neon):** „zbělají“ is not a standard form (zbělejí / zbělí); a five-word sentence that needed no editing.

**100.0547**

- French: Mais que peuvent me faire ces grandes machines absurdes pleine de science et de correction ou même les amas de chair de Rubens ! Mais ça m'ennuie ! Mais que voulez-vous que je fasse des noces de Cana ! Ou des Vierges de Raphaël.
- Current: Ale co je mi po těch velkých absurdních plátnech plných učenosti a správnosti – nebo dokonce po Rubensových hromadách masa! Vždyť mě to nudí! Co si mám, prosím vás, počít se Svatbou v Káni![^100.547.1] Nebo s Rafaelovými Pannami.
- Neon: Ale co je mi po těch absurdních velkých plátnech plných učenosti a bezchybnosti, nebo dokonce po Rubensových hromadách masa! Vždyť mě to nudí! Co si mám, prosím vás, počít se Svatbou v Káni![^100.547.1] Nebo s Rafaelovými Pannami. — judges: equal
- Helium: Ale co je mi po těch absurdních velkých mašinách plných učenosti a správnosti – nebo dokonce po Rubensových hromadách masa! Vždyť mě to nudí! Co si mám, prosím vás, počít se Svatbou v Káni![^100.547.1] Nebo s Rafaelovými Pannami. — judges: worse
- Verdict: **Worse (Helium):** „velkých mašinách“ for the studio term *grandes machines* — in Czech a mašina is an engine.

**014.0250**

- French: Mais revenons à nos moutons, je vais chercher Hitchcock et nous marchons, je mets le manteau conspirateur et les Wellington boots. J'avais chaud après avoir marché jusqu'à Laïs, je voulais l'ôter mais apercevant Lambertye je veux qu'il le voie. Les Galve toutes les deux en grandes toilettes bleu ciel sont aux fenêtres avec des messieurs. Je n'ai pas reconnu la petite, tant l'a changé la toilette et le nœud bleu devant. Je prends la voiture pour aller jusqu'au n° 17 et retourner voir les Galve. E […]
- Current: Ale zpět k věci[^14], jdu pro Hitchcockovou a vyrazíme pěšky, obléknu si spiklenecký plášť[^15] a ==holínky==[^16]. Když jsem došla až k Laïs, bylo mi horko a chtěla jsem ho sundat, ale když zahlédnu Lambertyeho, chci, aby ho viděl. Obě Galveovy stojí ve velkých nebesky modrých toaletách u oken s nějakými pány. Tu malou jsem nepoznala, tolik ji změnila toaleta a modrá mašle vpředu. Vezmu si kočár, dojedu až k č. 17 a vrátím se podívat na Galveovy. Takhle nevypadají zrovna ==jak se sluší==[^014.0250.1], *princ* tu není, a tak mají ošklivého černého vévodu de La Conquista.
- Helium: Ale zpět k věci[^14], jdu pro Hitchcockovou a vyrazíme pěšky, obléknu si spiklenecký plášť[^15] a ==holínky==[^16]. Když jsem došla až k Laïs, bylo mi horko a chtěla jsem ho sundat, ale jak zahlédnu Lambertyeho, chci, aby ho viděl. Obě Galveovy stojí ve velkých nebesky modrých toaletách u oken s nějakými pány. Tu malou jsem nepoznala, tolik ji změnila toaleta a modrá mašle vpředu. Vezmu si kočár, dojedu až k č. 17 a vrátím se podívat na Galveovy. Takhle nevypadají zrovna ==přístojně==[^014.0250.1], *princ* tu není, a tak mají ošklivého černého vévodu de La Conquista. — judges: worse
- Verdict: **Error (Helium):** „přístojně“ is a dead archaism, and „obléknu si … holínky“ (boots are put on with *obout*); also a tense slip.

**014.0243** (long satirical paragraph; excerpt)

- French: […] il se jette dans sa voiture du diable [Rayé: traînée] emportée par un rat […]
- Current: […] už se vrhá do svého ďábelského vozu [Škrtnuto: taženého] unášeného šedkou […]
- Neon: […] unášeného šedkou […] (unchanged here; many good small touches elsewhere in the paragraph: „hájku“, „Anebo“, „nebo zas“) — judge: better
- Helium: […] unášeného krysou […] — judge: better
- Verdict: **A flaw the judges booked against Neon is inherited.** The current text had already tamed Marie's grotesque *rat* into a grey horse; Neon left it, Helium restored the rat. This is why "improvement with a flaw" in the tables overstates what Gemini itself broke: judges saw only the texts, not who introduced what.

**105.0212**

- French: Mais direz-vous en votre qualité de vierge ça doit vous préoccuper... Mais je ne dis pas non, seulement chez Maupassant il en est tellement parlé que j'en suis lasse et dégoûtée et que si j'avais de mauvaises idées, les livres de cet animal-là me rendraient sage.
- Current: Ale vás jakožto pannu, řeknete, to musí zaměstnávat... Ale neříkám ne – jenže u Maupassanta se o tom mluví tak hojně, že jsem z toho unavená a znechucená, a kdybych měla špatné myšlenky, knížky toho zvířete by mě přivedly k rozumu.
- Neon: Ale, řeknete, vás jakožto pannu to musí znepokojovat... Ale neříkám ne – jenže u Maupassanta se o tom mluví tolik, že jsem z toho unavená a znechucená, a kdybych měla hříšné myšlenky, knihy toho zvířete by mě přivedly k počestnosti. — judges: better, better
- Helium: Ale – řeknete – vám to jakožto panně musí zaměstnávat mysl... Ale neříkám ne – jenže u Maupassanta se o tom mluví tak hojně, že jsem z toho unavená a znechucená, a kdybych měla špatné myšlenky, knížky toho zvířete by mě učinily ctnostnou. — judges: better, better
- Verdict: **Improvement with flaws (Neon):** „znepokojovat“ for *préoccuper* (occupy the mind) and „hříšné myšlenky“ for *mauvaises idées* sharpen; Helium's „zaměstnávat mysl … učinily ctnostnou“ is the cleaner version.


## 5. What Gemini's reasons reveal about the current text

Independent of whether its fix is the best one, these are defects in `content/cz/` that the reasons exposed and that I verified against the French:

| Paragraph | Defect in the current Czech |
|---|---|
| 080.0179 | *somnambule* translated „náměsíčná“ although the LAN note says "clairvoyant medium, not a sleepwalker" |
| 080.0187 | *Non content de* → „Nespokojen s návštěvami“ |
| 080.0184 | „blahopřejí za“; *ci-attaché* → „níže“ |
| 080.0189 | *vous m'entendez bien* → „dobře mě slyšíte“; *honorable* → „vážený“; *Si !* → „Ba!“ |
| 105.0207 | Marie's *la Paix et la guerre* silently corrected to „Válku a mír“ |
| 105.0214 | *aussi* (therefore) translated „ale“; *en* narrowed to „o mně“ |
| 100.0534 | *aucune conquête … mariée et à la mode* → „o žádném dobytí … jako provdaná a módní“ |
| 100.0548 | *même Buonarroti* → „sám – Buonarroti“ |
| 066.0708 | „neomrzte se“ (not a Czech form) |
| 011.0206 | *des faces de pendus* softened to „zkroušené tváře“ |
| 011.0204 | *écrasé* (cowed) → „zdrcený“ (grief-stricken) |
| 011.0202 | „Jdeme na promenádu“ though they ride |
| 011.0198, 080.0189, 106.0138 | weak pun solutions („koňskými závazky“, „zneplatněn / neplatný“, „Mac-Nezdaří“) |
| 014.0243 | Marie's *rat* pulling the devil's carriage rendered „šedkou“ |
| 099.0471 | case error („možnost, sama o sobě lhostejnou“) |
| 106.0125 | the broken-off *elles ne* lost its negation („pak—“) |
| 058.0103 | Marie's parenthetical gloss placed inside Pietro's quotation marks |
| 058.0088 | „Navštívily jsme“ with two men in the party (and „Dali jsme si“ two sentences later) |
| tree-wide | em dashes against the house rule, many of them not in the French at all |

That list, from 247 paragraphs of text that is `conductor_approved` and FAB-polished, is the strongest argument of the pilot.

## 6. Recommendation

**Add a Gemini reading to the Czech pipeline as an opposing second reader after FAB (the VOX position), in propose-only mode; do not give it the pen.**

- **As what.** Gemini Neon (xhigh) reads one entry per call and returns proposals with reasons, exactly as in this pilot. A Claude Opus-or-better arbiter then accepts, rejects or rewrites each proposal against the French and the earlier TR/RED/CON/FAB comments, and writes the accepted ones with a comment. Roughly: Gemini proposes on 55–60 paragraphs per 100, an arbiter of the judges' strictness would take 40–50 of them, and one in seven of those needs a correction on the way in.
- **Not a full autonomous pass.** A 2–3 % rate of plain errors and an 11–17 % rate of flawed improvements, each defended as confidently as the good ones, is too high for unsupervised writing into approved text; and the models over-edit (53–59 per 100 against a brief that asked for restraint).
- **Not a pun specialist only**, although wordplay is where it shone: 27 paragraphs were flagged as wordplay by a model or a judge. In nine of them a model re-solved the pun itself: seven were judged better (*engagement*, *suspendue*, *brouillé*, the song rhyme, *invalidé*, *sourd*, *Man-quée*), two equal (*oreilles / oreiller*, *vache / taureau*). In one, Neon lost a pun that the current text had (*correspondance*). Everywhere else the models kept the existing solution and said why, which was the right call each time I checked. Helium is the bolder punster („invalidován / invalida“, „rozházelo / rozházeli“), Neon the safer judge of when not to try. For puns, running both and letting the arbiter choose is worth the extra three minutes.
- **Which model.** Neon as the reader. Helium at less than half the time is nearly as useful and makes *different* mistakes (adds, sharpens) from Neon (smooths); the best finds of this sample („přihlášky / ohlášky“, „Man-ko“, the clairvoyant, „Mír a válku“) were made by both independently.

**Guardrails**

1. Propose-only; print mode from an empty directory; one entry (≤ 40 paragraphs) per call; mechanical validation of every output before anyone reads it (the scripts here do it).
2. The arbiter must see the French, the LAN/RSR notes **and the existing review comments**, and must check every accepted change for: repetitions and parallelisms flattened; intensifiers added or dropped; a plain word sharpened; Marie's broken syntax or punctuation tidied; verb forms.
3. Footnotes: a change to a pun or to a `==…==` passage must carry its footnote edit in the same commit (106.0138).
4. Dash policy must be ruled before any wave, or every run will rewrite dashes in every paragraph it touches.
5. Locked terms: give the model the relevant Translation Memory lines; here nothing was broken, but the sample contains few locked terms beyond names.
6. No change is applied where the arbiter cannot say in one sentence why it is better (the FAB bar).

**Cost and time for the whole tree.** About 440 s and 62 k output tokens per entry for Neon. The pilot's 1.33 M output tokens cost 18 % of the weekly Gemini quota, so one week holds roughly 7 M tokens, about 2,600 paragraphs of Neon reading. The Czech tree has on the order of 35–40 thousand paragraphs: **a full Neon pass is about three to four months of the subscription's weekly quota** (Helium: about ten weeks), plus the arbiter's time. A targeted wave (entries with WORDPLAY notes: 191; or the carnets with only one recorded FAB pass) fits in one to three weeks.

## 7. Owner questions

1. **Dashes:** is „ — “ (14,200 lines) to be normalised to „ – “ tree-wide, and should dashes that have no counterpart in the French go back to commas? Gemini does both by default.
2. **Pun policy:** may a deliberate repetition be replaced by a paronomasia when Czech has no single word for both senses („přihlášky / ohlášky“)? May a name-pun be replaced by a real Czech word („Man-ko“)?
3. **„invalidován / invalida“** (080.0189): acceptable period Czech for an annulled election?
4. **„vola / býka“ or „krávy / býka“** for Maupassant (105.0204)?
5. **„Mír a válku“:** keep Marie's inverted title in the text (with a note), as the never-fact-correct rule implies?
6. **Comment code** for accepted Gemini proposals: `GEM` is retired; reuse it, or a new code?
7. Should the 49 candidates in `APPLY-CANDIDATES.md` be applied now (they touch 6 entries)?

## 8. Deliverables

- `REPORT.md` — this file.
- `APPLY-CANDIDATES.md` — 49 changes that both judges preferred without reservation and the lead agrees with, plus 6 wordplay/policy cases for a ruling and 4 the lead dropped. Not applied.
- `side-by-side/<carnet>-<date>.md` — for each entry, per paragraph: French, current Czech, each model's version with the changed words in bold, its reasons and wordplay notes, mechanical flags, the unblinded verdict and the judges' reasons; then each model's own summary of the entry.
- `raw/<model>/<entry>.md` — raw Gemini outputs (all 24 runs, with duration and token usage in the first line); `raw/runlog.txt`.
- `judges/packets/` (what the judges saw, and `KEY-unblinding.json`), `judges/judge1-fable/`, `judges/judge2-opus/` (raw verdicts), `judges/analysis-unblinded.json`.
- `prompts/` — editor brief, judge brief, one complete prompt.
- `scripts/` — extraction, prompt building, runner, parser, mechanical checks, packet builder, analysis (paths point at the session scratch directory).

## 9. Limits of this pilot — read before trusting section 3

- **LLM judges, no native reader.** Fable and Opus may share with Gemini a taste for a certain smooth literary Czech. The 85 % is "two Claude models prefer it", not "it is better". Where I expect the owner to be stricter than the judges: bookish swaps („co nejdřív“ → „co nejdříve“, „tuhle“ → „tu“, „víc“ → „více“) that make a fourteen-year-old's diary a shade stiffer; archaisms („podušce“, „převeliký“, „přístojně“); and tidied punctuation.
- **Reviser's advantage.** Gemini saw the current text and rewrote it; a judge comparing a base with its revision will usually prefer the revision. The control that would measure this (a second Claude FAB pass judged the same way) was not run.
- **Three-way packets.** Two of the three versions were often close to each other, which may have made the current text look like the outlier.
- **"With flaw" overstates Gemini's own faults** in some cases: judges booked defects that the current text already had (014.0243 „šedkou“, 058.0088 „Navštívily“, 099.0473 „Takřka“).
- **Gemini did not see earlier review comments.** FAB and CON read them first; some of Gemini's changes may reverse decisions that were argued and settled. I did not check each change against the comment history.
- **Small sample chosen for wordplay** (11 of about 3,740 entries): the rate of findings in plain entries may be lower.
- **Paragraph-level judging.** Nobody read an edited entry from top to bottom for cohesion and voice across paragraphs.
- Judge 2 covered 60 % of items, not all.
