const F=require('../js/fisika.js');
const K=require('./kasus_uji.json'); let maks=0, nmax=+process.argv[2]||300;
K.forEach((c,i)=>{let m=0;c.t_hari.forEach((td,j)=>{const ph=2*Math.PI*td/c.P;const p=F.jarakProyeksi(ph,c.aR,c.b);
 const f=p.depan?F.fluks(p.z,c.k,c.u1,c.u2,nmax):1; m=Math.max(m,Math.abs(f-c.f[j]));});
 maks=Math.max(maks,m); console.log(i,`k=${c.k.toFixed(3)} b=${c.b.toFixed(2)} aR=${c.aR.toFixed(1)}`,(m*1e6).toFixed(2),'ppm');});
console.log('MAKS',(maks*1e6).toFixed(2),'ppm');
