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

