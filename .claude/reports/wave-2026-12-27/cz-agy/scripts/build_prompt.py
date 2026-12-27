import json,sys
B='/tmp/claude-1000/s/368619553563/scratchpad/cz-agy'
brief=open(f'{B}/brief_cz.md',encoding='utf-8').read()
for ent in sys.argv[1:]:
    d=json.load(open(f'{B}/data/{ent}.json',encoding='utf-8'))
    out=[brief,f"Záznam: {d['entry']} (sešit {d['entry'][:3]})\n"]
    for r in d['rows']:
        out.append(f"### {r['id']}")
        out.append("FR:\n"+r['fr'])
        if r['fr_fn']: out.append("FR POZN. POD ČAROU:\n"+'\n'.join(r['fr_fn']))
        if r['notes']: out.append("POZN:\n"+'\n'.join('- '+n for n in r['notes']))
        out.append("CZ:\n"+r['cz'])
        if r['cz_fn']: out.append("POZN. POD ČAROU (neměnit):\n"+'\n'.join(r['cz_fn']))
        out.append("")
    s='\n'.join(out)
    open(f'{B}/prompts/{ent}.txt','w',encoding='utf-8').write(s)
    print(ent,len(s.encode()),'bytes')
