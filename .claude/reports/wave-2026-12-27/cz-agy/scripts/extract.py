import re,json,sys,os
ROOT='/home/coder/bk-cz-agy/content'
OUT='/tmp/claude-1000/s/368619553563/scratchpad/cz-agy/data'
IDRE=re.compile(r'^%% (\d{3}\.\d{4}) %%\s*$')
def split_body(path):
    t=open(path,encoding='utf-8').read()
    m=re.match(r'^---\n.*?\n---\n',t,re.S)
    fm=m.group(0) if m else ''
    return fm,t[len(fm):]
def parse(path):
    fm,body=split_body(path)
    paras=[];cur=None
    incomment=False;buf=[]
    for line in body.split('\n'):
        m=IDRE.match(line)
        if m and not incomment:
            cur={'id':m.group(1),'text':[],'comments':[]};paras.append(cur);continue
        if cur is None: continue
        # comment handling: count %% occurrences
        if incomment:
            buf.append(line)
            if line.count('%%')%2==1:
                incomment=False;cur['comments'].append('\n'.join(buf));buf=[]
            continue
        if line.startswith('%%'):
            if line.count('%%')%2==1:
                incomment=True;buf=[line]
            else:
                cur['comments'].append(line)
            continue
        cur['text'].append(line)
    for p in paras:
        lines=p['text']
        while lines and not lines[-1].strip(): lines.pop()
        while lines and not lines[0].strip(): lines.pop(0)
        p['fn']=[l for l in lines if re.match(r'^\[\^[^\]]+\]:',l)]
        p['text']='\n'.join(l for l in lines if not re.match(r'^\[\^[^\]]+\]:',l)).strip()
    return fm,paras
def notes(comments):
    out=[]
    for c in comments:
        m=re.match(r'^%%\s*\d{4}-\d\d-\d\dT[\d:]+\s+(LAN|RSR):\s*(.*?)\s*%%\s*$',c,re.S)
        if m:
            txt=re.sub(r'\s+',' ',m.group(2))
            if m.group(1)=='RSR' and len(txt)>500: txt=txt[:500]+'…'
            out.append(f"{m.group(1)}: {txt}")
    return out
for ent in sys.argv[1:]:
    fo,po=parse(f'{ROOT}/_original/{ent}.md')
    fc,pc=parse(f'{ROOT}/cz/{ent}.md')
    od={p['id']:p for p in po}
    rows=[]
    for p in pc:
        o=od.get(p['id'])
        rows.append({'id':p['id'],'fr':o['text'] if o else '', 'fr_fn':o['fn'] if o else [], 'notes':notes(o['comments']) if o else [],'cz':p['text'],'cz_fn':p['fn']})
    missing=[i for i in od if i not in {p['id'] for p in pc}]
    passes=re.findall(r'- (fablelous \S+)',fc)
    d={'entry':ent,'passes':passes,'rows':rows,'orig_only':missing}
    json.dump(d,open(f"{OUT}/{ent.replace('/','-')}.json",'w'),ensure_ascii=False,indent=1)
    print(ent,len(rows),'paras; empty cz:',sum(1 for r in rows if not r['cz']),'empty fr:',sum(1 for r in rows if not r['fr']),'orig-only:',len(missing),'words:',sum(len(r['cz'].split()) for r in rows),'passes:',passes)
