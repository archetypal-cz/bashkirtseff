import json,re,sys,os,random,hashlib
from parse_out import load
B='/tmp/claude-1000/s/368619553563/scratchpad/cz-agy'
ARMS={'neon':'gemini-4-neon-xhigh','helium':'gemini-helium-xhigh'}
ENTRIES='011-1873-10-23 014-1873-12-27 058-1876-04-16 066-1876-10-07 071-1877-05-09 080-1878-05-19 086-1879-09-14 099-1883-05-17 100-1883-08-07 105-1884-07-15 106-1884-10-01'.split()
def ndash(s): return re.sub(r'\s*[—–]\s*',' – ',s)
def letters(s): return re.sub(r'[\W_]+','',s,flags=re.U).lower()
def klass(cur,new):
    if new is None or new==cur: return 'same'
    if re.sub(r'\s+',' ',ndash(cur)).strip()==re.sub(r'\s+',' ',ndash(new)).strip(): return 'dash'
    if letters(cur)==letters(new): return 'punct'
    return 'subst'
def mech(cur,new):
    f=[]
    fn=lambda s: sorted(re.findall(r'\[\^[^\]]+\]',s))
    if fn(cur)!=fn(new): f.append('footnote-markers')
    if cur.count('==')!=new.count('=='): f.append('==marks')
    if cur.count('*')!=new.count('*'): f.append('italics')
    if cur.count('\n')!=new.count('\n'): f.append('linebreaks')
    if cur.startswith('# ')!=new.startswith('# ') or (cur.startswith('# ') and cur.split('\n')[0]!=new.split('\n')[0]): f.append('heading')
    if ('”' in new and '”' not in cur) or (new.count('"')>cur.count('"')): f.append('quote-glyph')
    if new.count('„')!=new.count('“'): f.append('quote-balance')
    if re.search(r'^[—–-] ',new,re.M) and not re.search(r'^[—–-] ',cur,re.M): f.append('dialogue-dash')
    for w in ['nemůžu','můžu','líp','nemůžeš','můžeš']:
        if re.search(r'\b'+w+r'\b',new) and not re.search(r'\b'+w+r'\b',cur): f.append('colloq:'+w)
    FRW=r"\b(le|la|les|une|des|est|et|je|il|elle|que|qui|dans|pour|pas|avec|sur|mais|vous|nous)\b"
    frn=len(re.findall(FRW,new)); frc=len(re.findall(FRW,cur))
    if frn>frc+2: f.append(f'french-left-in {frc}->{frn}')
    if re.search(r'(DŮVOD|HŘÍČKA|STAV|POZN\. RED\.)\s*:|→|```',new): f.append('commentary-in-text')
    if '\ufffd' in new or 'Ã' in new or 'Å' in new: f.append('encoding')
    wc=len(cur.split()); wn=len(new.split())
    if wc>=8 and not (0.75<=wn/wc<=1.3): f.append(f'length {wc}->{wn}')
    caps=lambda s:set(re.findall(r'(?<![.!?…„“\n] )(?<!^)\b[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][\w’\'-]+',s,flags=re.M))
    lost=caps(cur)-caps(new)
    stem=lambda w:w[:max(4,len(w)-3)].lower()
    newst={stem(w) for w in re.findall(r'\w+',new)}
    lost={w for w in lost if stem(w) not in newst}
    if lost: f.append('names-lost:'+','.join(sorted(lost)))
    return f
def build():
    allitems={}
    for ent in ENTRIES:
        d=json.load(open(f'{B}/data/{ent}.json',encoding='utf-8'))
        arms={}
        for a,m in ARMS.items():
            p=f'{B}/raw/{m}/{ent}.json'
            if os.path.exists(p) and os.path.getsize(p)>0:
                raw,(res,summ)=load(m,ent); arms[a]=(raw,res,summ)
        rows=[]
        for r in d['rows']:
            row=dict(r); row['arms']={}
            for a,(raw,res,summ) in arms.items():
                g=res.get(r['id'])
                if g is None: row['arms'][a]={'missing':True,'klass':'missing'};continue
                new=g['cz'] if (g['stav'] or '').startswith('zm') and g['cz'] else None
                k=klass(r['cz'],new)
                row['arms'][a]={'cz':new if k!='same' else None,'klass':k,'duvody':g['duvody'],'hricka':g['hricka'],'pozn':g['pozn'],'mech':mech(r['cz'],new) if k!='same' else []}
            rows.append(row)
        allitems[ent]={'entry':d['entry'],'passes':d['passes'],'rows':rows,'meta':{a:{'dur':arms[a][0].get('duration_seconds'),'usage':arms[a][0].get('usage'),'summary':arms[a][2],'extra':[i for i in arms[a][1] if i not in {r['id'] for r in d['rows']}]} for a in arms}}
    json.dump(allitems,open(f'{B}/items.json','w'),ensure_ascii=False,indent=1)
    return allitems
if __name__=='__main__':
    it=build()
    for ent,e in it.items():
        n=len(e['rows'])
        for a in e['meta']:
            c={}
            for r in e['rows']:
                k=r['arms'][a]['klass']; c[k]=c.get(k,0)+1
            fl=[(r['id'],r['arms'][a]['mech']) for r in e['rows'] if r['arms'][a].get('mech')]
            print(ent,a,n,c,f"dur={e['meta'][a]['dur']:.0f}s", 'extra',e['meta'][a]['extra'])
            for x in fl: print('    ',x)
