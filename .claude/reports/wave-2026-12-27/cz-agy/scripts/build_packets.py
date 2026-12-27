import json,re,random
B='/tmp/claude-1000/s/368619553563/scratchpad/cz-agy'
def ndash(s): return re.sub(r'[ \t]*[—–][ \t]*',' – ',s)
it=json.load(open(f'{B}/items.json',encoding='utf-8'))
keys={}
tot=0
for ent,e in it.items():
    rnd=random.Random('bk-'+ent)
    out=[f"# Judging packet — entry {e['entry']}\n","Paragraphs in diary order. Where a paragraph has two or three Czech versions (A/B/C) it is an ITEM to judge; where it has a single `CZ` it is context only.\n"]
    keys[ent]={}
    n=0
    for r in e['rows']:
        vers={'current':ndash(r['cz'])}
        for a,v in r['arms'].items():
            if v['klass'] in('subst','punct'): vers[a]=ndash(v['cz'])
        out.append(f"## {r['id']}")
        out.append("FR:\n"+r['fr'])
        if r['notes']: out.append("NOTES (editorial, on the French):\n"+'\n'.join('- '+x for x in r['notes']))
        if len(vers)==1:
            out.append("CZ (context, not judged):\n"+vers['current']+"\n");continue
        # collapse identical
        groups={}
        for k,t in vers.items(): groups.setdefault(t,[]).append(k)
        gl=list(groups.items()); rnd.shuffle(gl)
        if len(gl)==1:
            out.append("CZ (context, not judged):\n"+vers['current']+"\n");continue
        km={}
        out.append("**ITEM**")
        for lab,(t,ks) in zip('ABC',gl):
            km[lab]=ks; out.append(f"Version {lab}:\n{t}")
        if r['cz_fn']: out.append("Footnotes attached to this paragraph (fixed, same for all versions):\n"+'\n'.join(r['cz_fn']))
        out.append("")
        keys[ent][r['id']]=km; n+=1
    open(f'{B}/packets/{ent}.md','w',encoding='utf-8').write('\n'.join(out))
    print(ent,'items',n); tot+=n
json.dump(keys,open(f'{B}/keys/k.json','w'),ensure_ascii=False,indent=1)
print('total',tot)
