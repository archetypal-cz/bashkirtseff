import json,re,difflib,os
B='/tmp/claude-1000/s/368619553563/scratchpad/cz-agy'
OUT='/home/coder/bk-cz-agy/.claude/reports/wave-2026-12-27/cz-agy/side-by-side'
os.makedirs(OUT,exist_ok=True)
it=json.load(open(f'{B}/items.json',encoding='utf-8'))
verd=json.load(open(f'{B}/verdicts.json',encoding='utf-8')) if os.path.exists(f'{B}/verdicts.json') else {}
NAME={'neon':'Gemini Neon (xhigh)','helium':'Gemini Helium (xhigh)'}
def tok(s): return re.findall(r'\s+|\w+|[^\w\s]',s,flags=re.U)
def hl(old,new):
    a,b=tok(old),tok(new); out=[]
    for op,i1,i2,j1,j2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
        seg=''.join(b[j1:j2])
        if op=='equal': out.append(seg)
        elif op in('replace','insert'):
            if seg.strip():
                lead=seg[:len(seg)-len(seg.lstrip())]; trail=seg[len(seg.rstrip()):]
                core=seg.strip().replace('\n','**\n**')
                out.append(f"{lead}**{core}**{trail}")
            else: out.append(seg)
            if op=='replace' and not seg.strip(): pass
        # deletions are visible by comparison with the current text above
    return ''.join(out)
def q(s): return '\n'.join('> '+l if l else '>' for l in s.split('\n'))
for ent,e in it.items():
    L=[f"# {e['entry']} — side by side\n",
       f"Current Czech: `content/cz/{e['entry']}.md` (redaction passes: {', '.join(e['passes']) or 'none'}). French: `content/_original/{e['entry']}.md`.",
       "Paragraphs that neither model touched are listed at the end. In the Gemini versions, **bold** marks words that are new or changed against the current text (deleted words are visible only by comparing with the current text). `klass`: `subst` = wording changed, `punct` = punctuation only, `dash` = only the dash glyph (— → –).\n"]
    for a in e['meta']:
        m=e['meta'][a]; c={}
        for r in e['rows']: c[r['arms'][a]['klass']]=c.get(r['arms'][a]['klass'],0)+1
        L.append(f"- **{NAME[a]}**: {m['dur']:.0f} s, {m['usage'].get('output_tokens')} output tokens (of which {m['usage'].get('thinking_tokens')} thinking); paragraphs: {c}")
    L.append("")
    same=[]
    for r in e['rows']:
        ch={a:v for a,v in r['arms'].items() if v['klass'] not in('same','missing')}
        notes={a:v for a,v in r['arms'].items() if v.get('pozn') or (v.get('hricka') and v['klass']=='same')}
        if not ch and not notes: same.append(r['id']);continue
        L.append(f"## {r['id']}\n")
        L.append("**French**\n\n"+q(r['fr'])+"\n")
        L.append("**Current Czech**\n\n"+q(r['cz'])+"\n")
        for a,v in r['arms'].items():
            vv=verd.get(r['id'],{}).get(a)
            if v['klass'] not in('same','missing'):
                L.append(f"**{NAME[a]}** — `{v['klass']}`"+(f" — verdict: **{vv['class']}**" if vv else '')+"\n\n"+q(hl(r['cz'],v['cz']))+"\n")
                for d in v['duvody']: L.append(f"- Reason: {d}")
                for h in v['hricka']: L.append(f"- Wordplay: {h}")
                for p in v['pozn']: L.append(f"- Editor's note: {p}")
                if v['mech']: L.append(f"- Mechanical flags: {', '.join(v['mech'])}")
                if vv and vv.get('why'): L.append(f"- Judges: {vv['why']}")
                L.append("")
            elif a in notes:
                L.append(f"**{NAME[a]}** — unchanged, with a note\n")
                for h in v['hricka']: L.append(f"- Wordplay: {h}")
                for p in v['pozn']: L.append(f"- Editor's note: {p}")
                L.append("")
    L.append("## Untouched by both models\n\n"+', '.join(same)+"\n")
    for a in e['meta']:
        L.append(f"## {NAME[a]} — editor's summary (verbatim)\n\n"+q(e['meta'][a]['summary'])+"\n")
    open(f"{OUT}/{ent}.md",'w',encoding='utf-8').write('\n'.join(L))
print('ok')
