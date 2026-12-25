"""Write every letter of the name a dozen times with the pen and export the strokes.

Usage, from studio/: python3 pen/letters.py SEED ../app/stitch/letters.json   (needs numpy, scipy, pillow)

The studio composes rings from this pool in the browser, so the letter shapes are exactly the pen's: each
stroke is a ribbon swept by the nib, stored as its two edges (ax, ay, bx, by per point, units x100, x-height 500).
Per letter there are two sets: plain, and with the tall stems and hairline sweeps used on the outer ring."""
import sys, json

import numpy as np
from hand import G, Letter

TAKES=12

def thin(P,tol=.012,gap=.3):
    """Drop points a straight line already covers; corners stay exactly where the pen turned."""
    keep=np.zeros(len(P),bool); keep[[0,-1]]=True; todo=[(0,len(P)-1)]
    while todo:
        a,b=todo.pop()
        if b<=a+1: continue
        d=P[b]-P[a]; n=d@d; q=P[a+1:b]-P[a]
        t=np.clip(q@d/n,0,1) if n>1e-12 else np.zeros(len(q)); e=np.linalg.norm(q-t[:,None]*d,axis=1); i=int(e.argmax())
        if e[i]>tol or np.hypot(*(d[:2]+d[2:]))/2>gap:
            j=a+1+(i if e[i]>tol else len(q)//2); keep[j]=True; todo+=[(a,j),(j,b)]
    return P[keep]

pack=lambda A,B: np.round(thin(np.c_[A,B])*100).astype(int).ravel().tolist()
rng=np.random.default_rng(int(sys.argv[1])); pool={}; pts=0
for ch,write in G.items():
    pool[ch]=[]
    for outer in (0,1):
        takes=[]
        for v in range(TAKES):
            k=Letter(rng,1.,True); write(k,v,outer)
            takes.append({'h':[pack(A,B) for A,B in k.heavy],'f':[pack(A,B) for A,B in k.hair]}); pts+=sum(len(s)//4 for s in takes[-1]['h']+takes[-1]['f'])
        pool[ch].append(takes)
json.dump(pool,open(sys.argv[2],'w'),separators=(',',':')); print('letters',len(pool)*2*TAKES,'points',pts)
