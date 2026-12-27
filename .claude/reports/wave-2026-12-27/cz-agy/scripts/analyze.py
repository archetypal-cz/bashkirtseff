import json,os,collections
B='/tmp/claude-1000/s/368619553563/scratchpad/cz-agy'
it=json.load(open(f'{B}/items.json')); keys=json.load(open(f'{B}/keys/k.json'))
SER={'mistranslation','softened','sharpened','addition','omission','register','modernism','lost-ambiguity','lost-wordplay','grammar','convention'}
def jload(j,ent):
    p=f'{B}/judge/{j}/{ent}.json'
    if not os.path.exists(p): return {}
    return {x['id']:x for x in json.load(open(p))['items']}
verd={}; rows=[]
for ent,e in it.items():
    J={j:jload(j,ent) for j in('j1','j2')}
    for r in e['rows']:
        pid=r['id']; km=keys[ent].get(pid)
        if not km: continue
        lab={k:l for l,ks in km.items() for k in ks}
        for a in('neon','helium'):
            if a not in lab: continue
            rec={'entry':ent,'id':pid,'arm':a,'klass':r['arms'][a]['klass'],'j':{}}
            for j,d in J.items():
                x=d.get(pid)
                if not x: continue
                tier={l:i for i,t in enumerate(x['ranking']) for l in t}
                la,lc=lab[a],lab['current']
                if la==lc: continue
                if la not in tier or lc not in tier: print('BAD ranking',j,pid);continue
                pref='better' if tier[la]<tier[lc] else 'worse' if tier[la]>tier[lc] else 'equal'
                va,vc=x['versions'][la],x['versions'][lc]
                rec['j'][j]={'pref':pref,'errs':[er for er in va.get('errors',[])],'cur_errs':vc.get('errors',[]),
                    'sc':[va['accuracy'],va['natural'],va['voice']],'csc':[vc['accuracy'],vc['natural'],vc['voice']],'reason':x.get('reason',''),'wordplay':x.get('wordplay',False)}
            if not rec['j']: continue
            s=sum({'better':1,'equal':0,'worse':-1}[v['pref']] for v in rec['j'].values())
            ser=[er for v in rec['j'].values() for er in v['errs'] if er.get('type') in SER]
            if s>0: c='improvement' if not ser else 'improvement-with-flaw'
            elif s<0: c='error' if ser else 'worse'
            else:
                prefs={v['pref'] for v in rec['j'].values()}
                c='neutral' if prefs=={'equal'} else 'split'
                if ser and c=='neutral': c='neutral-with-flaw'
            rec['class']=c; rec['ser']=ser
            rec['why']=' | '.join(f"{j}: {v['pref']} — {v['reason']}" for j,v in rec['j'].items())
            rows.append(rec); verd.setdefault(pid,{})[a]={'class':c,'why':rec['why']}
json.dump(verd,open(f'{B}/verdicts.json','w'),ensure_ascii=False,indent=1)
json.dump(rows,open(f'{B}/analysis.json','w'),ensure_ascii=False,indent=1)
C=['improvement','improvement-with-flaw','neutral','neutral-with-flaw','split','worse','error']
def tab(f,title):
    print('\n##',title)
    g=collections.defaultdict(collections.Counter)
    for r in rows: g[f(r)][r['class']]+=1
    print('group | n | '+' | '.join(C))
    for k in sorted(g):
        n=sum(g[k].values()); print(k,'|',n,'|',' | '.join(f"{g[k][c]} ({100*g[k][c]/n:.0f}%)" for c in C))
tab(lambda r:r['arm'],'by arm')
tab(lambda r:(r['arm'],'early 011-071' if int(r['entry'][:3])<78 else 'late 080-106'),'by arm x period')
tab(lambda r:(r['entry'],r['arm']),'by entry x arm')
# per 100 paragraphs
for a in('neon','helium'):
    n=sum(len(e['rows']) for e in it.values()); c=collections.Counter(r['arms'][a]['klass'] for e in it.values() for r in e['rows'])
    print(a,'paras',n,dict(c),'changed/100=%.0f'%(100*(n-c['same'])/n),'subst/100=%.0f'%(100*c['subst']/n))
    for per,fn in(('early',lambda e:int(e[:3])<78),('late',lambda e:int(e[:3])>=78)):
        n=sum(len(e['rows']) for k,e in it.items() if fn(k)); c=collections.Counter(r['arms'][a]['klass'] for k,e in it.items() if fn(k) for r in e['rows'])
        print('  ',per,n,dict(c),'changed/100=%.0f'%(100*(n-c['same'])/n))
# agreement
pairs=[(r['j']['j1']['pref'],r['j']['j2']['pref']) for r in rows if len(r['j'])==2]
n=len(pairs); ag=sum(a==b for a,b in pairs); opp=sum({a,b}=={'better','worse'} for a,b in pairs)
print('\nagreement: n=%d exact=%d (%.0f%%) opposite=%d (%.0f%%)'%(n,ag,100*ag/n,opp,100*opp/n)); print(collections.Counter(pairs))
cats=['better','equal','worse']; import itertools
p1=collections.Counter(a for a,b in pairs);p2=collections.Counter(b for a,b in pairs)
pe=sum(p1[c]*p2[c] for c in cats)/n/n; print('kappa=%.2f'%((ag/n-pe)/(1-pe)))
for j in('j1','j2'):
    c=collections.Counter(r['j'][j]['pref'] for r in rows if j in r['j']); print(j,dict(c))
# mean scores
import statistics as st
for a in('neon','helium'):
    for j in('j1','j2'):
        rr=[r['j'][j] for r in rows if r['arm']==a and j in r['j']]
        print(a,j,'gemini acc/nat/voice',[round(st.mean(x['sc'][i] for x in rr),2) for i in range(3)],'current',[round(st.mean(x['csc'][i] for x in rr),2) for i in range(3)])
# error types
print(collections.Counter((r['arm'],er['type']) for r in rows for er in r['ser']))
print('current errors named by judges (items):',sum(1 for r in rows if r['arm']=='neon' and any(v['cur_errs'] for v in r['j'].values())))
