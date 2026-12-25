"""Gesture pen. A letter is a few continuous movements; the nib turns and rolls onto its corner inside a movement.
Units: x-height 5, full nib about 1.3. y up. Nodes are (x, y, width, nib angle in degrees)."""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

class Drift:
    """Slowly wandering value: neighbouring letters share a mood, unlike white noise."""
    def __init__(s,rng,sd,keep=.72): s.r=rng; s.sd=sd; s.k=keep; s.v=rng.normal(0,sd)
    def __call__(s): s.v=s.k*s.v+np.sqrt(1-s.k**2)*s.r.normal(0,s.sd); return s.v

def spline(P,step=.05):
    """Smooth curve through every point (centripetal Catmull-Rom): no flat facets between nodes."""
    P=np.asarray(P,float)
    if len(P)==2: t=np.linspace(0,1,max(2,int(np.hypot(*(P[1]-P[0]))/step)))[:,None]; return P[0]*(1-t)+P[1]*t
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]; d=lambda a,b: max(np.hypot(*(b-a))**.5,1e-4)
    for i in range(1,len(Q)-2):
        p0,p1,p2,p3=Q[i-1:i+3]; t0=0; t1=t0+d(p0,p1); t2=t1+d(p1,p2); t3=t2+d(p2,p3); t=np.linspace(t1,t2,max(3,int(np.hypot(*(p2-p1))/step)),endpoint=False)[:,None]
        A1=(t1-t)/(t1-t0)*p0+(t-t0)/(t1-t0)*p1; A2=(t2-t)/(t2-t1)*p1+(t-t1)/(t2-t1)*p2; A3=(t3-t)/(t3-t2)*p2+(t-t2)/(t3-t2)*p3
        B1=(t2-t)/(t2-t0)*A1+(t-t0)/(t2-t0)*A2; B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3; out.append((t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2)
    return np.vstack(out+[P[-1:]])
def move(q,sharp=()):
    """Nodes -> one pen movement. The path curves through its nodes and only breaks direction at the `sharp` ones."""
    q=np.asarray(q,float); cuts=[0]+sorted(i for i in sharp if 0<i<len(q)-1)+[len(q)-1]
    xy=np.vstack([spline(q[a:b+1,:2])[:None if b==cuts[-1] else -1] for a,b in zip(cuts[:-1],cuts[1:])])
    L=np.r_[0,np.cumsum(np.hypot(*np.diff(xy,axis=0).T))]; at=np.maximum.accumulate([L[np.argmin(np.hypot(*(xy-n).T))] for n in q[:,:2]])
    w=np.maximum(nd.gaussian_filter1d(np.interp(L,at,q[:,2]),.12*len(L)/L[-1],mode='nearest'),.05); return np.c_[xy,w,np.interp(L,at,q[:,3])]

ANGV,WAIST=.3,.07
class Letter:
    def __init__(s,rng,energy,first=False): s.r=rng; s.e=energy; s.first=first; s.heavy=[]; s.hair=[]
    def nib(s,nodes,sharp=(),bow=0.):
        r=s.r; q=np.array([(n+(40,))[:4] if len(n)<4 else n for n in nodes],float)
        # each stroke is a fresh arm movement: it lands a little turned and a little long or short, not just shaken
        ro=r.normal(0,.04)*s.e; sc=1+r.normal(0,.05)*s.e; o=q[len(q)//2,:2].copy(); d0=(q[:,:2]-o)*sc; q[:,:2]=o+np.stack([d0[:,0]*np.cos(ro)-d0[:,1]*np.sin(ro),d0[:,0]*np.sin(ro)+d0[:,1]*np.cos(ro)],1)
        q[:,:2]+=r.normal(0,.045,(len(q),2))*s.e; q[:,3]=40+(q[:,3]-40)*ANGV+r.normal(0,1.6)+np.linspace(-1,1,len(q))*r.normal(0,1.5); q[:,2]*=1+r.normal(0,.04)
        p=move(q,sharp); d=p[-1,:2]-p[0,:2]; m=np.hypot(*d)+1e-6
        # a pulled stroke swings on the wrist, so it bows the same way every time; pressure eases mid-stroke
        b=bow+(.045*np.clip(-d[1]/m,0,1)*m/4+r.normal(0,.03))*s.e; t=np.linspace(0,1,len(p)); p[:,:2]+=np.sin(t*np.pi)[:,None]*b*np.array([-d[1],d[0]])/m; p[:,2]*=1-WAIST*r.uniform(.4,1.3)*np.sin(t*np.pi)**2*min(1,m/3)
        a=np.radians(p[:,3]); N=np.stack([np.cos(a),np.sin(a)],1)*p[:,2:3]/2; s.heavy.append((p[:,:2]+N,p[:,:2]-N)); return p[:,:2]+N,p[:,:2]-N
    def flick(s,at,deg,length,curl,root=.3):
        """Hairline pulled out of a stroke's corner: curvature builds along it, like a wrist turning."""
        r=s.r
        if r.random()<.28: return # not every exit leaves the pen; no two tall stems finish alike
        length*=r.uniform(1.2,2.2); curl*=r.uniform(.15,.75); p=r.uniform(1.,2.4); n=max(24,int(length/.05)); t=np.linspace(0,1,n)
        th=np.radians(deg+r.normal(0,5)+curl*t**p); st=length/n; P=np.array(at)+np.c_[np.r_[0,np.cumsum(np.cos(th))[:-1]],np.r_[0,np.cumsum(np.sin(th))[:-1]]]*st
        w=(root-.1)*np.exp(-t*length/.2)+.085*(1-t)**.45+.035
        T=np.gradient(P,axis=0); T/=np.hypot(*T.T)[:,None]; N=np.stack([-T[:,1],T[:,0]],1)*w[:,None]/2; s.hair.append((P+N,P-N))

# ---- letters. o = 1 on the outer ring, where there is room for hairline sweeps; inner rings carry none.
# Stroke ends stay at least half a nib wide: thinner ends read as barbs. Short hairline stubs are never drawn for the same reason.
W=1.34
def L_i(k,v,o):
    k.nib([(-.5,4.95,W*.8,44),(.02,4.4,W,40),(-.04,2.7,W*.94,38),(.02,1.05,W,40),(.5,.42,W*.75,44)],(1,3))
    if v%2: k.nib([(-.28,6.6,W*.5,44),(.05,6.35,W*.8,40),(.4,6.0,W*.5,40)])
    else: k.nib([(-.3,6.75,W*.6,40),(.1,6.4,W*.78,40),(.45,6.05,W*.5,40)]) # always a real dot: without it the word reads 'stutch'
def L_t(k,v,o):
    top=6.5+.5*(v%3)+.8*o*(v%2)
    A,B=k.nib([(.3,top,.14,55),(.1,top-.7,W*.8,44),(-.05,4.2,W,40),(-.04,1.5,W*.96,40),(.38,.45,W*.95,40),(1.05,.5,W*.7,40)],(),.05)
    if v%3==0: k.nib([(-.95,4.5,W*.6,40),(.1,4.7,W*.74,40),(.95,4.78,W*.66,40)])
    elif v%3==1: k.nib([(-.85,4.82,W*.66,40),(.15,4.64,W*.72,40),(1.0,4.5,W*.72,40)])
    else: k.nib([(-1.0,4.78,W*.56,40),(-.2,4.6,W*.74,40),(.95,4.86,W*.62,40)])
    if o and v%2: k.flick([.3,top],112,1.8,95,.16)
def L_c(k,v,o):
    # long heavy foot and a short flag keep the mouth open, or it reads as r
    k.nib([(.5,4.95,W*.5,44),(.06,4.2,W*.96,40),(-.05,2.7,W*.95,38),(.03,1.4,W,40),(.6,.38,W,40),(1.3,.5,W*.8,40),(1.85,.95,W*.6,40)],(1,))
    k.nib([(.3,4.55,W*.5,40),(.85,5.0,W*.85,40),(1.4,4.5,W*.85,40)],(1,))
def L_h(k,v,o):
    top=7.6+.45*(v%3)+1.5*o*(1 if v%2 else .35)
    k.nib([(.34,top,.14,58),(.14,top-.9,W*.82,46),(-.08,5.0,W,40),(-.02,2.6,W*.93,38),(.0,1.0,W,40),(.42,.42,W*.65,44)],(4,),.06)
    if o: k.flick([.33,top-.05],98 if v%2 else 70,2.6 if v%2 else 1.7,[-150,140][v%2],.2)
    # the arch starts inside the stem so the join shows no nick; the leg never swings back under the stem, or it reads as b
    if v%2:
        k.nib([(.15,3.75,.3,42),(.95,4.92,W*.85,42),(1.82,4.25,W,40),(1.95,2.6,W*.95,40),(1.95,.7,W*.9,40),(1.72,-.55,W*.5,40),(1.38,-1.3,.1,40)],(1,),-.06)
        if o: k.flick([1.4,-1.25],235,1.3,-70,.16)
    else: k.nib([(.15,3.75,.3,42),(.95,4.92,W*.85,42),(1.82,4.25,W,40),(1.92,2.6,W*.95,40),(1.95,1.05,W,40),(2.42,.42,W*.7,44)],(1,4))
def L_a(k,v,o):
    k.nib([(.0,3.95,W*.4,44),(.5,4.75,W*.75,42),(1.25,4.85,W*.8,40),(1.72,4.05,W,40),(1.66,2.5,W*.94,38),(1.7,1.0,W,40),(2.2,.42,W*.7,44)],(5,))
    if o and v%2: k.flick([-.05,3.9],190,1.5,-110,.24)
    k.nib([(1.5,3.15,.2,40),(.55,2.75,W*.55,38),(.02,2.05,W*.92,40),(.05,1.15,W*.98,40),(.62,.35,W*.8,40),(1.45,1.15,.2,42)])
def L_s(k,v,o):
    k.nib([(1.85,4.35,W*.55,44),(1.3,4.95,W*.62,40),(.42,4.75,W*.8,40),(.05,3.85,W*.98,40),(.75,2.95,W*1.04,40),(1.6,2.2,W*1.02,40),(1.68,1.2,W*.95,40),(.95,.28,W*.8,40),(-.2,.62,W*.5,40)])
    if o and k.first and v%2: k.flick([-.35,.6],205,1.5,95,.3) # entry sweep only where the word starts; mid-word it would cut through the neighbour
def L_and(k,v,o):
    if v%2:
        k.nib([(2.75,2.65,.12,30),(2.0,1.35,W*.5,36),(1.15,.32,W*.8,38),(.15,.75,W*.9,40),(.15,1.85,W*.72,42),(1.05,3.0,W*.42,46),(1.75,4.2,W*.55,46),(1.35,5.45,W*.72,42),(.5,5.35,W*.8,38),(.45,4.3,W*.92,36),(1.3,2.7,W*1.02,38),(2.35,1.1,W,40),(3.0,.35,W*.6,46)])
        if o: k.flick([2.72,2.6],62,2.2,-125,.18)
    else: # written the other way round: tail first, taller loop, arm left open
        k.nib([(3.1,.25,W*.55,40),(2.3,1.25,W,40),(1.2,3.0,W*1.02,40),(.62,4.5,W*.9,40),(.95,5.75,W*.75,40),(1.75,5.5,W*.6,40),(1.7,4.3,W*.5,40),(.85,2.95,W*.45,40),(.1,1.75,W*.78,40),(.3,.65,W*.9,40),(1.25,.3,W*.8,40),(2.15,1.3,W*.5,40),(2.7,2.35,.14,40)])
        if o: k.flick([2.68,2.3],70,2.1,-90,.18)
G={'i':L_i,'t':L_t,'c':L_c,'h':L_h,'a':L_a,'s':L_s,'&':L_and}

def edges(k,sl):
    """Left and right reach of the heavy strokes per height row, for spacing by eye rather than by box."""
    lo=np.full(14,9.); hi=np.full(14,-9.)
    for A,B in k.heavy:
        for t in (0,.5,1):
            q=A*(1-t)+B*t; j=np.clip((q[:,1]+1)*2,0,13).astype(int); np.minimum.at(lo,j,q[:,0]+sl*q[:,1]); np.maximum.at(hi,j,q[:,0]+sl*q[:,1])
    return nd.minimum_filter1d(lo,3),nd.maximum_filter1d(hi,3)

def compose(text,rng,var,o,energy=1.,slant=.09,gap=.2,space=1.1):
    """-> list of (x, letter, slant, scale, lift), total width"""
    ds,dz,dy,dg=Drift(rng,.035),Drift(rng,.045),Drift(rng,.13),Drift(rng,.05); out=[]; x=0; prev=None; sp=0
    for ch in text:
        if ch==' ': sp+=space+rng.normal(0,.08); continue
        var[ch]=var.get(ch,int(rng.integers(0,6)))+int(rng.choice([1,1,2])); k=Letter(rng,energy,prev is None or sp>0); G[ch](k,var[ch],o); sl=slant+ds(); z=1+dz(); wide=1+rng.normal(0,.055)*energy
        tall=1+rng.normal(0,.08)*energy # and no two ascenders reach the same height
        for A,B in k.heavy+k.hair:
            for q in (A,B): q[:,0]*=wide; q[:,1]=np.where(q[:,1]>5,5+(q[:,1]-5)*tall,q[:,1])
        lo,hi=edges(k,sl); lo,hi=lo*z,hi*z
        if prev is not None: x=x+np.max(prev-lo)+gap+dg()+sp
        else: x=-lo.min(); first=lo
        out.append((x,k,sl,z,dy())); prev=np.where(hi>-8,hi,-9); sp=0
    return out,x+hi[:13].max()+gap+space

class Page:
    def __init__(s,size,ss=3): s.size=size; s.ss=ss; s.new()
    def new(s): s.im=Image.new('L',(s.size*s.ss,)*2,0); s.d=ImageDraw.Draw(s.im)
    def sweep(s,A,B,least):
        A=A*s.ss; B=B*s.ss
        for i in range(len(A)-1): s.d.polygon([tuple(A[i]),tuple(A[i+1]),tuple(B[i+1]),tuple(B[i])],fill=255)
        w=max(1,int(least*s.ss)); 
        for i in range(len(A)): s.d.line([tuple(A[i]),tuple(B[i])],fill=255,width=w)
    def grab(s): return np.asarray(s.im.resize((s.size,)*2,Image.LANCZOS)).astype(np.float32)/255

def draw(page,items,place,u):
    """-> where each hairline left the page: (end point, direction, length), for ink thrown off the nib"""
    exits=[]
    for x,k,sl,z,dy in items:
        f=lambda q: place(x,(q[:,0]+sl*q[:,1])*z,q[:,1]*z+dy)
        for A,B in k.heavy: page.sweep(f(A),f(B),.05*u)
        for A,B in k.hair:
            a,b=f(A),f(B); page.sweep(a,b,.03*u); m=(a+b)/2; d=m[-1]-m[-6]; exits.append((m[-1],d/(np.hypot(*d)+1e-6),np.hypot(*(m[-1]-m[0]))))
    return exits
def on_circle(c,R,u,th0,bend=.55):
    """Letters stay mostly rigid, as written, and only partly fan out with the ring."""
    def place(x,dx,y):
        t0=th0+x*u/R; e=np.array([np.cos(t0),np.sin(t0)]); n=np.array([np.sin(t0),-np.cos(t0)]); rigid=c+n*(R+y*u)[:,None]+e*(dx*u)[:,None]
        t=t0+dx*u/R; return rigid*(1-bend)+bend*(c+np.stack([np.sin(t),-np.cos(t)],1)*(R+y*u)[:,None])
    return place
def on_line(x0,y0,u): return lambda x,dx,y: np.stack([x0+(x+dx)*u,y0-y*u],1)
def ink(a,rng,s=1.): # light bleed only: rounds knife-perfect corners, no fake texture
    a=nd.gaussian_filter(a,1.0*s); n=nd.gaussian_filter(rng.normal(size=a.shape).astype(np.float32),9*s); return np.clip((a-.47-.025*n/n.std())*4.5+.5,0,1)
def save(a,p,g=0x9A): Image.fromarray(np.round(a*g).astype('uint8')).convert('RGB').save(p)

if __name__=='__main__':
    rng=np.random.default_rng(int(sys.argv[1]) if len(sys.argv)>1 else 3); pg=Page(1500,2); v={}
    for r in range(4):
        items,w=compose('stitch & ash',rng,v,int(r<2)); u=1320/w; draw(pg,items,on_line(90,330+r*360,u),u)
    save(ink(pg.grab(),rng),'proof.png',0xC0)
