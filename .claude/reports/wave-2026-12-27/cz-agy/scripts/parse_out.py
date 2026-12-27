import json,re,sys,os
B='/tmp/claude-1000/s/368619553563/scratchpad/cz-agy'
def parse_response(resp):
    blocks=re.split(r'^###\s+',resp,flags=re.M)[1:]
    res={};summary=''
    for b in blocks:
        head,_,rest=b.partition('\n')
        head=head.strip()
        if head.upper().startswith('SOUHRN'):
            summary=rest.strip();continue
        m=re.match(r'(\d{3}\.\d{4})',head)
        if not m: continue
        pid=m.group(1)
        d={'stav':None,'cz':None,'duvody':[],'hricka':[],'pozn':[]}
        key=None;buf={'CZ':[]}
        for line in rest.split('\n'):
            mm=re.match(r'^(STAV|CZ|DŮVOD|HŘÍČKA|POZN\. RED\.)\s*:\s?(.*)$',line)
            if mm:
                key=mm.group(1);v=mm.group(2)
                if key=='STAV': d['stav']=v.strip().lower()
                elif key=='CZ': buf['CZ']=[v]
                elif key=='DŮVOD': d['duvody'].append(v)
                elif key=='HŘÍČKA': d['hricka'].append(v)
                else: d['pozn'].append(v)
            else:
                if key=='CZ': buf['CZ'].append(line)
                elif key=='DŮVOD' and line.strip(): d['duvody'][-1]+=' '+line.strip()
                elif key=='HŘÍČKA' and line.strip(): d['hricka'][-1]+=' '+line.strip()
                elif key=='POZN. RED.' and line.strip(): d['pozn'][-1]+=' '+line.strip()
        cz='\n'.join(buf['CZ']).strip()
        cz=re.sub(r'\n?```\s*$','',cz).strip()
        d['cz']=cz or None
        res[pid]=d
    return res,summary
def load(model,ent):
    raw=json.load(open(f'{B}/raw/{model}/{ent}.json',encoding='utf-8'))
    return raw,parse_response(raw.get('response',''))
if __name__=='__main__':
    model=sys.argv[1]
    for ent in sys.argv[2:]:
        p=f'{B}/raw/{model}/{ent}.json'
        if not os.path.exists(p) or os.path.getsize(p)==0: print(ent,'MISSING');continue
        raw,(res,summ)=load(model,ent)
        d=json.load(open(f'{B}/data/{ent}.json',encoding='utf-8'))
        ids=[r['id'] for r in d['rows']]
        cur={r['id']:r['cz'] for r in d['rows']}
        miss=[i for i in ids if i not in res]; extra=[i for i in res if i not in ids]
        ch=[i for i in ids if i in res and res[i]['stav'] and res[i]['stav'].startswith('zm') and res[i]['cz'] and res[i]['cz']!=cur[i]]
        fake=[i for i in ids if i in res and res[i]['stav'] and res[i]['stav'].startswith('zm') and (not res[i]['cz'] or res[i]['cz']==cur[i])]
        u=raw.get('usage',{})
        print(f"{model} {ent}: status={raw.get('status')} dur={raw.get('duration_seconds',0):.0f}s turns={raw.get('num_turns')} tok in/out/think={u.get('input_tokens')}/{u.get('output_tokens')}/{u.get('thinking_tokens')} paras={len(ids)} parsed={len(res)} missing={miss} extra={extra} changed={len(ch)} fake-change={fake} puns={sum(1 for i in res if res[i]['hricka'])} notes={sum(1 for i in res if res[i]['pozn'])} summary={'y' if summ else 'n'}")
