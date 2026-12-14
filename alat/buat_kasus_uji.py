import json, numpy as np, batman, sys
rng=np.random.default_rng(42)
kasus=[]
tetap=[(0.1,0.0,15,10,0.4,0.25),(0.1,0.95,15,10,0.4,0.25),(0.15,1.05,8,3,0.5,0.2),(0.01,0.3,30,20,0.3,0.3),
       (0.3,0.5,5,1.5,0.6,0.1),(0.1,0.5,15,10,0,0),(0.02,0.0,215,365.25,0.4,0.26)]
for c in tetap: kasus.append(c)
while len(kasus)<20:
    k=rng.uniform(0.01,0.3); b=rng.uniform(0,1+k*0.9); aR=rng.uniform(3,100); P=rng.uniform(0.5,400)
    u1=rng.uniform(0,0.8); u2=rng.uniform(-0.1,0.4)
    kasus.append((k,b,aR,P,u1,u2))
out=[]
for (k,b,aR,P,u1,u2) in kasus:
    inc=np.degrees(np.arccos(b/aR))
    pm=batman.TransitParams(); pm.t0=0; pm.per=P; pm.rp=k; pm.a=aR; pm.inc=inc; pm.ecc=0; pm.w=90; pm.u=[u1,u2]; pm.limb_dark="quadratic"
    # rentang jam sama seperti JS
    i=np.arccos(b/aR); arg=(1+k)**2-b**2
    T14=P/np.pi*np.arcsin(min(1,np.sqrt(max(arg,0))/(aR*np.sin(i)))) if arg>0 else 0
    h=max(1.5,T14*24*0.85)
    t=np.linspace(-h,h,301)/24
    m=batman.TransitModel(pm,t,max_err=0.01)
    out.append(dict(k=k,b=b,aR=aR,P=P,u1=u1,u2=u2,t_hari=t.tolist(),f=m.light_curve(pm).tolist()))
json.dump(out,open(sys.argv[1],'w'))
