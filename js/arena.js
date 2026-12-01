/* ============================================================
   === ARENA ===  rendering dell'assalto in pixel art 240×160 (×2)
   Pedana scorrevole a posizioni vere, tabellone con lampade e
   cronometro, coreografia dei tempi ricavata da b.anim (la logica
   resta in combat.js: qui si legge e basta).
   Il tempo delle animazioni (gt) si ferma nel fermo-immagine del colpo.
   ============================================================ */
import { clamp } from './balance.js';
import { WEAPONS } from './data.js';
import { G, archUnlocked } from './state.js';
import { fnt } from './sprites.js';
import { playerPal, currentTitle } from './customize.js';
import { boutThemeId, boutFinale } from './themes.js';
import { mutLine } from './mutators.js';
import { t } from './i18n/index.js';
import { clockLbl, boutOver, playerWon, gapToDist } from './combat.js';
import { W, H, C32, cMix, mixh, Raster, charFor, STYLES, Fencer, drawChar, stepTail,
         ANIM, P, G0, LUNGE, HIT, HIT2, WIN, LOSE, SAL1, SAL2, LOOK, digit, drawFX, hsOf } from './pixel.js';

/* pedana: 30 px per posizione, 55 px di margine oltre le linee di fondo */
export const SP=30, PX0=55, GY=142;
export const posX=p=>PX0+p*SP;
const worldOf=P=>posX(P-1)+PX0;
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const LUNGES=['AT','FA','PF','RM'];
const OFFENSIVE=new Set(['AT','FA','CT','PF','RM','BA']);
/* istante (ms) in cui la punta arriva, per azione; ferro e parata: istante del contatto di lama */
const CONTACT={AT:330,FA:500,PR:350,CT:215,PF:520,RM:480,KT:420,BA:250,SF:300,SB:300,BR:300,HS:300};
const CLANG={PR:240,PF:300,KT:330};
const LAND={AT:320,FA:480,PF:500,RM:210};

/* ---------- sfondi larghi per tema (dipinti una volta, poi scorrono) ---------- */
const mix=mixh;
function crowdRows(x,WW,y0,rows,cols,hi){
  for(let row=0;row<rows;row++){ const y=y0+row*8; x.fillStyle=row%2?cols.seatA:cols.seatB; x.fillRect(0,y,WW,8);
    for(let i=(row%2)*3;i<WW;i+=6){ const n=cols.ppl.length, c=cols.ppl[cols.hash?Math.floor(Math.abs(Math.sin(i*12.9898+row*78.233))*43758)%n:(i*7+row*3)%n]; x.fillStyle=c; x.fillRect(i,y+2,3,3); x.fillRect(i-1,y+5,5,3); x.fillStyle=hi; x.fillRect(i,y+2,1,1); } }
}
function piste(x,P,SPOS,c){
  const py=135, e0=posX(0)-14, e1=posX(P-1)+14;
  x.fillStyle=c.run; x.fillRect(e0-16,py+1,e1-e0+32,12);          // pista di sicurezza oltre il fondo
  x.fillStyle=c.top; x.fillRect(e0,py,e1-e0,13); x.fillStyle=c.hi; x.fillRect(e0,py,e1-e0,2);
  x.fillStyle=c.dit; for(let i=e0;i<e1;i++) for(let j=3;j<11;j++) if((i+j)%2) x.fillRect(i,py+j,1,1);
  x.fillStyle=c.edge; x.fillRect(e0,py+12,e1-e0,1); x.fillStyle=c.edge2; x.fillRect(e0,py+13,e1-e0,2);
  const z0=posX(1)+15, z1=posX(P-2)-15;                            // ultimi due metri
  x.fillStyle=c.red; for(let j=3;j<11;j++){ x.fillRect(e0+1,py+j,z0-e0-1,1); x.fillRect(z1,py+j,e1-z1-1,1); }
  x.fillStyle=c.mark; const mid=(posX(SPOS[0])+posX(SPOS[1]))/2;
  x.fillRect(Math.round(mid)-1,py+3,2,8); x.fillRect(posX(SPOS[0]),py+3,1,8); x.fillRect(posX(SPOS[1]),py+3,1,8);
  x.fillStyle='#ffffff'; x.fillRect(e0,py+2,1,10); x.fillRect(e1-1,py+2,1,10);
}
function sceneArena(x,WW,P,SPOS){
  for(let y=0;y<H;y++){ x.fillStyle=mix('#0e1126','#232a56',Math.min(1,y/112)); x.fillRect(0,y,WW,1); }
  for(let i=8;i<WW;i+=40){ x.fillStyle='#2a2f52'; x.fillRect(i,3,14,3); x.fillStyle='#ffe9a8'; x.fillRect(i+2,6,3,2); x.fillRect(i+9,6,3,2); }
  crowdRows(x,WW,40,8,{seatA:'#1a1f40',seatB:'#1d2348',ppl:['#3b3f6a','#4a3f72','#3a4a70','#5a4a6a','#2f3a62']},'#6a6fa0');
  for(let i=0;i<WW;i+=88){ x.fillStyle='#0c0e22'; x.fillRect(i+40,40,6,64); }
  x.fillStyle='#0a0c1e'; x.fillRect(0,104,WW,4);
  for(let y=108;y<H;y++){ x.fillStyle=mix('#1a1e3a','#2a2f58',(y-108)/52); x.fillRect(0,y,WW,1); }
  piste(x,P,SPOS,{run:'#262c50',top:'#384070',hi:'#4a5490',dit:'#424a80',edge:'#62d8ff',edge2:'#2a6a9a',red:'#8a3a52',mark:'#c8d0ff'});
}
function scenePalestra(x,WW,P,SPOS){
  for(let y=0;y<72;y++){ x.fillStyle=mix('#25223a','#383149',y/72); x.fillRect(0,y,WW,1); }
  for(let i=0;i<WW;i+=120){
    // finestra alta a riquadri con luce di luna
    const wx=i+18; for(let y=10;y<56;y++){ x.fillStyle=mix('#1a2856','#3a5a92',(y-10)/46); x.fillRect(wx,y,26,1); }
    x.fillStyle='#4a3a2c'; x.fillRect(wx-2,8,30,2); x.fillRect(wx-2,56,30,3); x.fillRect(wx-2,8,2,50); x.fillRect(wx+26,8,2,50); x.fillRect(wx+12,10,2,46); x.fillRect(wx,32,26,2);
    x.fillStyle='#e8ecff'; x.fillRect(wx+18,15,4,4); x.fillStyle='#b8c4ea'; x.fillRect(wx+17,16,1,2); x.fillRect(wx+22,16,1,2);
    // rastrelliera con fioretti
    const rx=i+64; x.fillStyle='#3a2a1e'; x.fillRect(rx,24,26,4); x.fillRect(rx,58,26,3);
    for(let k=0;k<5;k++){ x.fillStyle='#c8ccd8'; x.fillRect(rx+3+k*5,28,1,30); x.fillStyle='#8a8da0'; x.fillRect(rx+2+k*5,27,3,2); }
    // gagliardetti
    const px0=i+98; const cs=['#c04a3a','#3a5ab0','#d9a441'];
    for(let k=0;k<3;k++){ x.fillStyle=cs[(k+i/120)%3]; for(let j=0;j<12;j++) x.fillRect(px0+k*7,6+j,Math.max(1,6-Math.floor(j/2)),1); }
    x.fillStyle='#5a4632'; x.fillRect(px0-1,5,22,1);
  }
  // boiserie
  x.fillStyle='#6a4a30'; x.fillRect(0,70,WW,2); x.fillStyle='#4a3222'; x.fillRect(0,72,WW,32);
  for(let i=0;i<WW;i+=22){ x.fillStyle='#3a2618'; x.fillRect(i,74,1,28); x.fillStyle='#56402a'; x.fillRect(i+2,76,17,1); x.fillStyle='#3e2a1c'; x.fillRect(i+2,99,17,1); }
  // spalliera
  for(let i=200;i<WW;i+=260){ x.fillStyle='#7a5636'; x.fillRect(i,40,2,64); x.fillRect(i+20,40,2,64); for(let r=44;r<104;r+=6) x.fillRect(i,r,22,1); }
  x.fillStyle='#20160f'; x.fillRect(0,104,WW,3);
  // parquet
  for(let y=107;y<H;y++){ x.fillStyle=mix('#3a2a20','#54402c',(y-107)/53); x.fillRect(0,y,WW,1); }
  for(let y=110;y<H;y+=5){ x.fillStyle='#2e2018'; x.fillRect(0,y,WW,1); for(let i=((y/5)%2)*14;i<WW;i+=28){ x.fillRect(i,y-4,1,4); } }
  piste(x,P,SPOS,{run:'#2e2620',top:'#5a6072',hi:'#7a8094',dit:'#646a7c',edge:'#aab4c8',edge2:'#3a3e4a',red:'#8a4a4a',mark:'#ece8dc'});
}
function scenePalazzetto(x,WW,P,SPOS){
  x.fillStyle='#121830'; x.fillRect(0,0,WW,22);
  for(let i=10;i<WW;i+=60){ x.fillStyle='#3a4266'; x.fillRect(i,4,20,4); x.fillStyle='#f4f6ff'; x.fillRect(i+2,8,16,2); }
  crowdRows(x,WW,22,9,{seatA:'#26306a',seatB:'#2c3878',ppl:['#c8584a','#e8c25a','#5a8ad8','#e8e4d8','#6ab06a','#b06ab0','#3a3f6a','#4a4f7a','#3a4270'],hash:1},'#f4e8d0');
  for(let i=0;i<WW;i+=64){ x.fillStyle='#161c3a'; x.fillRect(i+30,22,4,74); }
  x.fillStyle='#8a94b8'; x.fillRect(0,94,WW,1);
  for(let i=0;i<WW;i+=56){ const col=(i/56)%2?'#3f4f9e':'#7a3ab0'; x.fillStyle=col; x.fillRect(i+2,95,52,9); x.fillStyle=mix(col,'#ffffff',.3); x.fillRect(i+2,95,52,1);
    x.fillStyle=mix(col,'#ffffff',.55); for(let k=0;k<5;k++) x.fillRect(i+10+k*8,98,5,3); }
  x.fillStyle='#0e1428'; x.fillRect(0,104,WW,3);
  for(let y=107;y<H;y++){ x.fillStyle=mix('#1e3a52','#2c5470',(y-107)/53); x.fillRect(0,y,WW,1); }
  x.fillStyle='#d9b84a'; x.fillRect(0,113,WW,1); x.fillRect(0,155,WW,1);
  piste(x,P,SPOS,{run:'#1c3048',top:'#3c4a6a',hi:'#56648a',dit:'#46547a',edge:'#8ad0ff',edge2:'#284a6a',red:'#9a3a4a',mark:'#e8ecff'});
}
function cones(buf,WW,list){
  for(const [sx,ex,rw,hex,k] of list){ const col=C32(hex);
    for(let y=0;y<140;y++){ const tt=y/140, cx=sx+(ex-sx)*tt, hw=4+rw*tt;
      for(let X=Math.max(0,Math.floor(cx-hw));X<Math.min(WW,Math.ceil(cx+hw));X++){ const s=1-Math.abs(X-cx)/hw;
        const v=s>0.55?0.2*k:s>0.25?0.12*k:((X+y)%2?0.07*k:0); if(v){ const i=y*WW+X; buf[i]=cMix(buf[i],col,v); } } } }
}
function pool(buf,WW,cx,hex,k){ const col=C32(hex);
  for(let y=128;y<152;y++)for(let X=Math.max(0,cx-160);X<Math.min(WW,cx+160);X++){ const u=(X-cx)/150,v=(y-141)/11, d=u*u+v*v;
    if(d<1){ const i=y*WW+X; buf[i]=cMix(buf[i],col,(d<0.45?0.16:((X+y)%2?0.09:0.03))*k); } } }
const _bg=new Map();
function bgFor(theme,finale,P,SPOS){
  const key=theme+'|'+finale+'|'+P+'|'+SPOS;
  if(_bg.has(key)) return _bg.get(key);
  const WW=worldOf(P), c=document.createElement('canvas'); c.width=WW; c.height=H; const x=c.getContext('2d');
  (theme==='palestra'?scenePalestra:theme==='palazzetto'?scenePalazzetto:sceneArena)(x,WW,P,SPOS);
  if(finale){ const cs=['#e2453d','#ffd84d','#39d672','#7fb4ff']; x.fillStyle='#0a0c1c'; x.fillRect(0,1,WW,1);
    for(let i=4;i<WW;i+=10){ x.fillStyle=cs[(i/10|0)%4]; x.fillRect(i,2,5,2); x.fillRect(i+1,4,3,1); x.fillRect(i+2,5,1,1); } }
  const buf=new Uint32Array(x.getImageData(0,0,WW,H).data.buffer);
  const mid=Math.round((posX(SPOS[0])+posX(SPOS[1]))/2);
  if(theme==='arena'||finale) cones(buf,WW,[[mid-70,mid-45,40,'#fff1c8',1],[mid+70,mid+45,40,'#fff1c8',1]].concat(finale?[[mid-200,mid-150,34,'#ffd84d',.8],[mid+200,mid+150,34,'#ffd84d',.8]]:[]));
  if(theme==='palestra') cones(buf,WW,Array.from({length:Math.ceil(WW/120)},(_,i)=>[i*120+31,i*120+60,26,'#b8ccff',.55]));
  if(theme==='palazzetto') cones(buf,WW,Array.from({length:Math.ceil(WW/60)},(_,i)=>[i*60+20,i*60+20,22,'#f4f6ff',.35]));
  pool(buf,WW,mid,theme==='palestra'?'#ffe2b0':'#ffecc8',theme==='arena'||finale?1:.6);
  const bg={buf,WW,crowd:theme!=='palestra'};
  _bg.set(key,bg); return bg;
}

/* ---------- coreografie ---------- */
/* passi veri: due appoggi per posizione, piede avanti per primo (avanzare) o dietro per primo (arretrare) */
function stepAnim(dir,n){
  const k=[[0]], half=SP/2;
  for(let c=0;c<(n||1)*2;c++){ const b=c*half*dir;
    if(dir>0) k.push([95,P({rx:b+2,ff:28,ffy:3,toe:.6,hip:35.5}),'out',c?null:'focus'],[70,P({rx:b+4,ff:28,hip:34}),'in'],[95,P({rx:b+11,ff:19,bf:-11,bfy:2,hip:35.5}),'out'],[60,P({rx:b+half}),'io']);
    else k.push([95,P({rx:b-2,bf:-28,bfy:3,hip:35.5}),'out',c?null:'focus'],[70,P({rx:b-4,bf:-28,hip:34}),'in'],[95,P({rx:b-11,ff:4,ffy:2,toe:.4,bf:-19,hip:35.5}),'out'],[60,P({rx:b-half}),'io']); }
  return k;
}
/* l'affondo si adatta alla misura: corpo a corpo solo il braccio, stretta mezzo affondo;
   extra = spostamento in avanti (marcia, affondo a vuoto che chiude la misura) */
function animFor(a,d,extra){
  const keys=ANIM[a]||ANIM.HS, n=keys.length-1, lunge=LUNGES.includes(a);
  const k=d===0?0:d===1?.45:1;
  return keys.map((q,i)=>{ if(i===0) return q; const p=Object.assign({},q[1]);
    if(lunge&&p.rx>6){ p.rx=p.rx*k; p.ff=G0.ff+(p.ff-G0.ff)*Math.max(k,.3); p.bf=G0.bf+(p.bf-G0.bf)*Math.max(k,.3); if(d===0){ p.hx=Math.min(p.hx,15); p.hy=Math.max(p.hy,4); p.bl=.25; } }
    if(extra) p.rx+=extra*Math.min(1,i/Math.max(1,n-1));
    return [q[0],p,q[2],q[3]]; });
}
const REST=P({hip:39,ff:11,bf:-11,lean:.02,hx:10,hy:12,bl:1.0,bx:-3,by:12});
const MASKUP=P({hip:39,ff:11,bf:-11,hx:10,hy:10,bl:.9,bx:3,by:-8,lean:.02});

/* ---------- stato visivo (uno per assalto) ---------- */
let V=null, cvCtx=null;
function styleOf(b){ const a=b.opp.arch; return a==='maestro'?'maestro':STYLES[a]?a:'att'; }
function ensure(b){
  if(V&&V.b===b) return V;
  const P0=b.piste||14, SPOS=b.startPos||[4,9];
  const L=new Fencer(charFor(playerPal(),'me',b.weapon),posX(b.pos[0]),1);
  const Rf=new Fencer(charFor(b.opp.pal,styleOf(b),b.weapon),posX(b.pos[1]),-1);
  if(b.h){ L.hs=hsOf(b.h[0]); Rf.hs=hsOf(b.h[1]); }   // statura: figure e affondi in proporzione
  V={b, R:new Raster(), bg:bgFor(boutThemeId(),boutFinale(),P0,SPOS), P:P0, gt:0, last:performance.now(), freeze:0, flash:0, shake:0,
     fx:[], q:[], anim:null, busy:false, reveal:0, pend:[0,0], L, Rf, F:[L,Rf], cam:0, done:false};
  V.cam=clamp((posX(b.pos[0])+posX(b.pos[1]))/2-W/2,0,V.bg.WW-W);
  return V;
}
const at=(ms,fn)=>V.q.push({t:V.gt+ms,fn});
const vis=f=>f.base+f.dir*f.pose(V.gt).rx;
function rebase(f,nb){ const p=Object.assign({},f.pose(V.gt)); const x=f.base+f.dir*p.rx; f.base=nb; p.rx=(x-nb)*f.dir; return p; }
function idle(f){ f.hold(G0); f.idleOn=true; f.expr=f.ch.brow; f.bend=0; }
/* raggiunge la base indicata: scivolata breve o camminata con mezzo passo */
function walkTo(f,nb,expr){
  const p=rebase(f,nb), dx=Math.abs(p.rx);
  if(dx<1){ f.hold(p); f.to(G0,200,V.gt,'io'); return 200; }
  const T=Math.round(dx<SP*.7?320:260+dx*4);
  f.play(dx<SP*.7?[[0],[T,G0,'io',expr]]:[[0],[T*.45,P({rx:p.rx/2,hip:37,ff:13,bf:-13}),'io',expr||'calm'],[T*.55,G0,'io']],V.gt,p);
  return T;
}

function startSalute(){
  const b=V.b; V.q=[]; V.busy=true;
  V.F.forEach((f,i)=>{ f.base=posX(b.pos[i]); f.maskOff=true; f.hold(REST); f.idleOn=false; f.expr='calm';
    f.play([[0],[260,SAL1,'back','calm'],[300,SAL1],[240,SAL2,'out'],[180,SAL2]],V.gt); });
  at(980,()=>V.F.forEach(f=>f.play([[0],[200,MASKUP,'io'],[90,MASKUP],[260,G0,'back','focus']],V.gt)));
  at(1250,()=>V.F.forEach(f=>{ f.maskOff=false; }));
  at(1540,()=>{ V.F.forEach(idle); V.busy=false; });
}

function startClash(a){
  const b=V.b, {aL,aR,ev}=a, from=a.from||b.pos, now=performance.now();
  V.q=[]; V.busy=true; V.done=false;
  const d0=gapToDist(from[1]-from[0]), dS=a.dS||[d0,d0];   // misura personale di ognuno
  const raw=[from[0]+ev.moves[0],from[1]+ev.moves[1]];
  if(raw[1]-raw[0]<1){ const m=(raw[0]+raw[1])/2; raw[0]=Math.floor(m); raw[1]=raw[0]+1; }
  const acts=[aL,aR], disp=[(raw[0]-from[0])*SP,(from[1]-raw[1])*SP];
  V.F.forEach((f,i)=>{ f.maskOff=false; f.bend=0; f.mod=null;
    const p=rebase(f,posX(from[i])), A=acts[i], D=disp[i];
    let keys;
    if(A==='SF'||A==='SB') keys=stepAnim(D?Math.sign(D):(A==='SF'?1:-1),Math.max(1,Math.round(Math.abs(D)/SP)));
    else keys=animFor(A,dS[i],LUNGES.includes(A)?Math.max(0,D):D);
    f.play(keys,V.gt,p);
    // polvere all'atterraggio dell'affondo e dei passi
    if(LAND[A]) at(LAND[A],()=>V.fx.push({k:'dust',x:f.base+f.dir*((dS[i]===0?0:dS[i]===1?.45:1)*LUNGE.rx+LUNGE.ff*(f.hs||1)+4),y:GY-1,t0:performance.now()}));
    if(A==='SF'||A==='SB') [160,480].forEach((tt,j)=>at(tt,()=>V.fx.push({k:'dust',x:f.base+f.dir*(A==='SF'?30+j*15:-30-j*15),y:GY-1,t0:performance.now()})));
    if(A==='BR') for(let k=0;k<3;k++) at(300+k*240,()=>{ const h=f.last&&f.last.head; if(h) V.fx.push({k:'puff',x:h[0]+V.cam+f.dir*8,y:h[1]+3,d:f.dir,t0:performance.now()}); });
  });
  const offV=b.weapon!=='sciabola';
  const hits=[0,1].filter(s=>!ev.penalty&&ev.penalty!==0&&(ev.touch[s]||(offV&&ev.off[s])));
  // ferro contro ferro: parata, presa di ferro o controtempo che reggono
  for(const s of [0,1]){ const A=acts[s], o=acts[1-s];
    if(CLANG[A]&&OFFENSIVE.has(o)&&!ev.touch[1-s]) at(CLANG[A],()=>{ const l=V.F[s].last; if(l){ const q=l.bladeMid; V.fx.push({k:'spark',x:Math.round(q[0]+V.cam),y:Math.round(q[1]),t0:performance.now(),c:'#9ee0ff'}); if(!reduce()) V.freeze=performance.now()+70; } }); }
  const longest=Math.max(V.L.dur(),V.Rf.dur());
  V.pend=[ev.touch[0]?1:0, ev.touch[1]?1:0];
  let reveal=longest;
  for(const s of hits){ const tc=CONTACT[acts[s]]||420; reveal=Math.min(reveal,tc);
    at(tc,()=>{ const f=V.F[s], o=V.F[1-s], off=!ev.touch[s];
      f.bend=1; f.sil=V.gt+60; o.sil=V.gt+60;
      const tg=o.last?[o.last.torso[0]+V.cam,o.last.torso[1]]:[o.base,GY-44];
      V.fx.push({k:'spark',x:Math.round(tg[0]),y:Math.round(tg[1]),t0:performance.now()+90,c:off?'#f4f1e6':null});
      const n=performance.now(); if(!reduce()){ V.freeze=n+120; V.shake=n+200; } V.flash=n+60;
      at(1,()=>{ o.play([[0],[150,off?HIT2:HIT,'out','hurt'],[260,HIT2,'io']],V.gt); o.blink=V.gt+460;
        if(o.last) V.fx.push({k:'sweat',x:o.last.head[0]+V.cam,y:o.last.head[1],d:o.dir,t0:performance.now()+120}); });
    }); }
  if(ev.penalty===0||ev.penalty===1){ const pf=V.F[ev.penalty]; at(longest,()=>{ pf.expr='worry'; if(!reduce()) V.shake=performance.now()+200; }); }
  V.reveal=V.gt+reveal;
  const end=Math.max(longest,hits.length?Math.max(...hits.map(s=>CONTACT[acts[s]]||420))+430:0)+260;
  at(end,settle);
}
/* dopo il tempo: si torna in guardia dove si è, sulle linee dopo la stoccata, o si saluta a fine assalto */
function settle(){
  const b=V.b; let T=0;
  V.F.forEach((f,i)=>{ f.bend=0; T=Math.max(T,walkTo(f,posX(b.pos[i]))); });
  at(T+20,()=>{
    V.F.forEach(idle);
    if(boutOver(b)&&!V.done){ V.done=true;
      const w=playerWon(b)?0:1, wf=V.F[w], lf=V.F[1-w];
      wf.maskOff=lf.maskOff=true; wf.play([[0],[260,WIN,'back','happy'],[1800,WIN]],V.gt); lf.play([[0],[400,LOSE,'io','tired'],[1600,LOSE]],V.gt);
      return; }
    V.busy=false;
  });
}

/* ---------- testo sopra la scena (risoluzione piena 480×320) ---------- */
function txt(c,s,x,y,size,col,align){
  c.font=fnt(size); c.textAlign=align||'left'; c.fillStyle='#05060e'; c.fillText(s,x+2,y+2); c.fillStyle=col; c.fillText(s,x,y);
}

export function renderBout(now){
  const b=G.bout; if(!b) return;
  const cv=document.getElementById('cv'); const c=cvCtx||(cvCtx=cv.getContext('2d'));
  ensure(b);
  const dt=Math.min(50,now-V.last); V.last=now; if(now>=V.freeze) V.gt+=dt;
  // nuove animazioni dal motore di gioco
  if(b.anim!==V.anim){ V.anim=b.anim; if(b.anim&&b.anim.type==='salute') startSalute(); else if(b.anim&&b.anim.type==='clash') startClash(b.anim); }
  if(V.q.length){ const due=V.q.filter(e=>e.t<=V.gt); V.q=V.q.filter(e=>e.t>V.gt); due.forEach(e=>e.fn()); }
  // riposizionamenti fuori dai tempi (lezione, minuto supplementare): camminano al posto giusto
  if(!V.busy) V.F.forEach((f,i)=>{ if(f.idleOn&&Math.abs(f.base-posX(b.pos[i]))>1){ const T=walkTo(f,posX(b.pos[i])); V.busy=true; at(T+10,()=>{ idle(f); V.busy=false; }); } });
  // tell dell'avversario in fase di scelta: piccolo scatto, guardia bassa, punta che disegna cerchi
  const tt=(now/1000)%1.4, tellNow=b.phase==='choose'&&b.tellOn&&!V.busy&&tt<0.35;
  V.Rf.mod=tellNow?(p=>{ const k=Math.sin(tt/0.35*Math.PI);
    if(b.tellType==='twitch'){ p.rx+=5*k; p.hx+=3*k; } else if(b.tellType==='crouch'){ p.hip-=4*k; p.hy+=2*k; p.lean+=.06*k; } else { p.bl+=Math.sin(tt*48)*.32; p.hx+=2*k; } }):null;
  // camera
  const tgt=clamp((vis(V.L)+vis(V.Rf))/2-W/2,0,V.bg.WW-W); V.cam+=(tgt-V.cam)*Math.min(1,dt/120);
  const R=V.R, cam=Math.round(V.cam), bg=V.bg;
  for(let y=0;y<H;y++) R.buf.set(bg.buf.subarray(y*bg.WW+cam,y*bg.WW+cam+W),y*W);
  // flash dei fotografi tra il pubblico
  if(bg.crowd&&(boutFinale()||boutThemeId()==='arena')) for(let k=0;k<3;k++){ const h=Math.floor((now/80)+k*977)%997; if((h*31)%9===0){ const x=(h*53)%W, y=42+(h*17)%56; R.rect(x,y,2,2,0xffffffff); R.light(x-1,y,0xffffffff,.4); R.light(x+2,y+1,0xffffffff,.4); } }
  // tabellone
  const pre=V.gt<V.reveal, lamps=pre?[null,null]:b.lamps, sc=[0,1].map(s=>b.score[s]-(pre?V.pend[s]:0));
  const ink=C32('#05060e'), rim=C32('#2a2f52');
  R.rect(62,2,116,32,ink); R.rect(62,2,116,1,rim); R.rect(62,33,116,1,rim); R.rect(62,2,1,32,rim); R.rect(177,2,1,32,rim);
  R.rect(66,6,14,9,C32(lamps[0]==='hit'?'#ff4030':'#3a1414')); R.rect(160,6,14,9,C32(lamps[1]==='hit'?'#40ff70':'#14361c'));
  if(lamps[0]==='hit') R.rect(67,7,5,2,C32('#ffc0b0')); if(lamps[1]==='hit') R.rect(161,7,5,2,C32('#c0ffd0'));
  R.rect(66,17,14,3,C32(lamps[0]==='off'?'#f4f1e6':'#24242e')); R.rect(160,17,14,3,C32(lamps[1]==='off'?'#f4f1e6':'#24242e'));
  const amber=C32('#ffb43a');
  const num=(n,x)=>{ if(n>=10){ digit(R,(n/10)|0,x-2,7,amber,2); digit(R,n%10,x+5,7,amber,2); } else digit(R,n,x,6,amber,3); };
  num(sc[0],84); num(sc[1],146);
  if(b.clock!=null&&!b.lesson){ const cs=Math.max(0,Math.ceil(b.clock)), mm=Math.min(9,Math.floor(cs/60)), ss=cs%60;
    const cc=C32(b.overtime?'#ffd84a':cs<=30?'#ff6050':'#9ad8ff');
    digit(R,mm,105,9,cc,2); R.rect(113,12,2,2,cc); R.rect(113,16,2,2,cc); digit(R,(ss/10)|0,117,9,cc,2); digit(R,ss%10,125,9,cc,2); }
  for(const s of [0,1]){ const x=s?162:68, on=b.overtime&&b.lotPrio===s; R.rect(x,23,10,5,C32(on?'#ffd84a':'#2a2610')); if(on) R.rect(x+1,24,3,1,C32('#fff4c0')); }
  // cartellini accanto alla spia di priorità: gialli e rossi del corpo a corpo, poi i P della non combattività
  for(const s of [0,1]){ const list=((b.cards&&b.cards[s])||[]).slice(); const pc=(b.pcards&&b.pcards[s])||0;
    if(pc>=1) list.push('pr'); if(pc>=2) list.push('pb');
    list.slice(0,4).forEach((k,i)=>{ const x=s?155-i*4:82+i*4, col=k==='y'?'#f0c432':k==='b'||k==='pb'?'#000000':'#ff4a3c';
      R.rect(x,23,3,5,C32(col)); if(k==='pb') R.rect(x,23,3,1,C32('#8a8aa0')); if(k[0]==='p') R.rect(x+1,25,1,1,C32(k==='pb'?'#ffffff':'#4a0a08')); }); }
  // schermidori
  for(const f of V.F) f.base-=cam;
  V.F.forEach(f=>stepTail(f,V.gt,GY));
  if(now<V.flash) R.rect(0,36,W,H-36,C32('#f4f0ff'));
  for(const f of V.F){ if(V.gt<(f.blink||0)&&Math.floor(V.gt/60)%2===0&&!(V.gt<f.sil)) continue; f.last=drawChar(R,f,V.gt,GY,LOOK); }
  for(const f of V.F) f.base+=cam;
  V.fx=V.fx.filter(e=>now-e.t0<1200); drawFX(R,V.fx.map(e=>Object.assign({},e,{x:e.x-cam})),now);
  // composizione ×2 con scossa sul colpo. Il canvas prende la forma del suo riquadro:
  // la pedana (240×160) resta al centro in basso, intorno si allarga lo sfondo alto.
  const sk=now<V.shake?Math.round(Math.sin(now/16)*3):0, sy=now<V.shake?Math.round(Math.cos(now/21)*2):0;
  const lay=layoutFor(cv,bg.WW), {LW,LH,ox,oy}=lay; V.ox=ox; V.oy=oy;
  if(cv.width!==LW*2||cv.height!==LH*2){ cv.width=LW*2; cv.height=LH*2; }
  c.imageSmoothingEnabled=false; c.fillStyle='#05060e'; c.fillRect(0,0,cv.width,cv.height);
  if(LW>W||LH>H){ const tb=tallCanvas(boutThemeId(),boutFinale(),V.P,V.b.startPos||[4,9]);
    let sx=cam-ox, dx=0; if(sx<0){ dx=-sx; sx=0; } const ww=Math.min(LW-dx,tb.width-sx), syy=Math.max(0,tb.height-LH), hh=Math.min(LH,tb.height);
    c.drawImage(tb,sx,syy,ww,hh,dx*2+sk,(LH-hh)*2+sy,ww*2,hh*2); }
  c.drawImage(R.flush(),0,0,W,H,ox*2+sk,oy*2+sy,480,320);
  c.save(); c.translate(ox*2,oy*2);
  // nomi, titolo, archetipo, pressione avversaria (su una fascia scura per leggerli su ogni sfondo)
  { const g=c.createLinearGradient(0,0,0,60); g.addColorStop(0,'rgba(5,6,14,.75)'); g.addColorStop(1,'rgba(5,6,14,0)'); c.fillStyle=g; c.fillRect(0,0,120,60); c.fillRect(360,0,120,60); }
  txt(c,G.name.toUpperCase(),10,22,19,'#ffffff');
  const my=currentTitle(); if(my) txt(c,'«'+my+'»',10,40,15,'#ffd84d');
  txt(c,b.opp.nome.toUpperCase(),470,22,19,'#ffffff','right');
  if(!b.lesson) txt(c,b.arch.nome,470,40,15,'#b8c0e8','right');
  c.fillStyle='#05060e'; c.fillRect(388,47,82,8); c.fillStyle='#d9a441'; c.fillRect(389,48,80*b.pressure[1]/100,6);
  // arma e stoccate, match point, regole speciali
  txt(c,t('bout.touchesLbl',{w:WEAPONS[b.weapon].label.toUpperCase(),n:b.touches})+(b.nPer>1&&!b.overtime?' · '+t('bout.period',{n:b.period,tot:b.nPer}):'')+(b.overtime?' · '+t('bout.prioLot'):''),240,88,15,'#c8d0ff','center');
  if(b.phase!=='intro'&&!boutOver(b)&&(b.score[0]===b.touches-1||b.score[1]===b.touches-1)&&(now/500|0)%2) txt(c,t('bout.matchpoint'),240,106,17,'#ffd84d','center');
  if(b.muts&&b.muts.length) txt(c,mutLine(b.muts),240,124,15,'#c9a0ff','center');
  // priorità della convenzione (triangolo sul tiratore che ce l'ha) e sorteggio del supplementare
  const head=i=>{ const l=V.F[i].last; return l?[(l.head[0])*2,(l.head[1])*2]:[(posX(b.pos[i])-cam)*2,140]; };
  if(b.conv&&b.prio!==null&&b.prio!==undefined){ const [hx,hy]=head(b.prio), y=hy-34;
    c.fillStyle=(now/300|0)%2?'#d9a441':'#ffd84d'; c.beginPath(); c.moveTo(hx-7,y); c.lineTo(hx+7,y); c.lineTo(hx,y+9); c.fill();
    txt(c,t('bout.prio'),hx,y-5,14,'#ffd84d','center'); }
  // tell visibile (archetipo schedato)
  if(tellNow&&archUnlocked(b.arch.id)){ const x=(vis(V.Rf)-cam)*2;
    c.save(); c.strokeStyle='#ffd84d'; c.lineWidth=2; c.setLineDash([5,4]); c.strokeRect(x-56,(GY-84)*2,96,84*2+4); c.restore();
    txt(c,t('bout.tell'),x-8,(GY-84)*2-8,15,'#ffd84d','center'); }
  // cartello di gran serata durante il saluto
  if(b.anim&&b.anim.type==='salute'&&boutFinale()){
    c.fillStyle='rgba(12,14,28,0.82)'; c.fillRect(150,126,180,44); c.strokeStyle='#d9a441'; c.lineWidth=3; c.strokeRect(150,126,180,44);
    txt(c,t(b.opp.arch==='cam'?'bout.granFinale':'bout.finale'),240,156,22,'#ffd84d','center'); }
  c.restore();
}
/* x sul canvas dell'assalto della posizione p: per chi disegna sopra la scena */
export function posToX(p){ return V?(posX(p)-Math.round(V.cam)+(V.ox||0))*2:posX(p)*2; }

/* ---------- misura dello schermo ----------
   pixel ×2 sui telefoni, ×3 sugli schermi larghi (tablet). La pedana non scende mai
   sotto i 240 pixel di larghezza: sui telefoni stretti si rimpicciolisce un poco. */
export function pxFor(cssW){ return cssW>=720?3:2; }
function layoutFor(cv,WW){
  const box=cv.parentElement, bw=box&&box.clientWidth||480, bh=box&&box.clientHeight||320;
  const px=pxFor(bw);
  const LW=Math.min(WW,Math.max(W,Math.ceil(bw/px))), LH=Math.max(H,Math.round(LW*bh/bw));
  return {LW,LH,ox:(LW-W)>>1,oy:LH-H};
}
/* ---------- sfondi alti: la scena (160 righe) più un soffitto che sale fino al bordo ---------- */
export const EXT=220;
const _tall=new Map();
export function tallCanvas(theme,finale,P=14,SPOS=[4,9]){
  const key=theme+'|'+finale+'|'+P+'|'+SPOS; if(_tall.has(key)) return _tall.get(key);
  const s=sceneCanvas(theme,finale,P,SPOS), WW=s.width, c=document.createElement('canvas'); c.width=WW; c.height=EXT+H;
  const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
  const d=s.getContext('2d').getImageData(WW>>1,0,1,1).data, top='#'+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('');
  if(theme==='palestra'){
    // parete alta della sala, travi del soffitto, lampade a campana
    for(let y=0;y<EXT;y++){ x.fillStyle=mix('#141220',top,Math.min(1,y/EXT)); x.fillRect(0,y,WW,1); }
    for(let i=0;i<WW;i+=22){ x.fillStyle='rgba(0,0,0,.12)'; x.fillRect(i,EXT-120,1,120); }
    x.fillStyle='#3a2618'; x.fillRect(0,EXT-150,WW,6); x.fillStyle='#5a3e28'; x.fillRect(0,EXT-150,WW,1); x.fillStyle='#24160e'; x.fillRect(0,EXT-144,WW,2);
    for(let i=30;i<WW;i+=120){ x.fillStyle='#24160e'; x.fillRect(i,EXT-144,1,58); x.fillStyle='#4a4660'; x.fillRect(i-6,EXT-86,13,5); x.fillStyle='#2a2838'; x.fillRect(i-7,EXT-81,15,2);
      x.fillStyle='#ffe9b0'; x.fillRect(i-4,EXT-79,9,1); x.fillStyle='rgba(255,226,160,.10)'; for(let r=1;r<14;r++) x.fillRect(i-4-r,EXT-79+r,9+2*r,1); }
    for(let i=0;i<WW;i+=6){ x.fillStyle='#1a1424'; x.fillRect(i,0,3,EXT-150); }
  } else {
    // tetto del palazzetto: capriate, file di fari, cavi
    for(let y=0;y<EXT;y++){ x.fillStyle=mix('#04050c',top,Math.min(1,Math.pow(y/EXT,1.6))); x.fillRect(0,y,WW,1); }
    const ty=EXT-58;
    x.fillStyle='#1a1f3a'; x.fillRect(0,ty,WW,3); x.fillRect(0,ty+12,WW,3);
    for(let i=0;i<WW;i+=12){ x.fillStyle='#1a1f3a'; for(let k=0;k<12;k++){ x.fillRect(i+k,ty+3+k%12,1,1); } }
    for(let i=16;i<WW;i+=44){ x.fillStyle='#2a3058'; x.fillRect(i,ty+15,10,5); x.fillStyle=theme==='arena'||finale?'#fff1c8':'#f4f6ff'; x.fillRect(i+2,ty+20,6,2);
      x.fillStyle='rgba(255,241,200,.06)'; for(let r=1;r<20;r++) x.fillRect(i+2-r,ty+21+r,6+2*r,1); }
    x.fillStyle='#10142a'; for(let i=8;i<WW;i+=60) x.fillRect(i,0,1,ty);
    if(theme==='palazzetto'||theme==='arena'){ // maxischermo sospeso
      const mx=(WW>>1)-34, my=ty-62; x.fillStyle='#05060e'; x.fillRect(mx-2,my-2,72,40); x.fillStyle='#141a3a'; x.fillRect(mx,my,68,36);
      for(let j=0;j<36;j+=2){ x.fillStyle='rgba(98,216,255,.06)'; x.fillRect(mx,my+j,68,1); }
      x.fillStyle='#62d8ff'; x.fillRect(mx+6,my+8,20,3); x.fillStyle='#ffd84d'; x.fillRect(mx+42,my+8,20,3); x.fillStyle='#e8ecff'; x.fillRect(mx+28,my+20,12,8);
      x.fillStyle='#10142a'; x.fillRect(mx+10,0,1,my-2); x.fillRect(mx+57,0,1,my-2); }
    if(finale){ const cs=['#e2453d','#ffd84d','#39d672','#7fb4ff']; for(let i=4;i<WW;i+=10){ x.fillStyle=cs[(i/10|0)%4]; x.fillRect(i,ty-8,5,2); x.fillRect(i+1,ty-6,3,1); } }
  }
  x.drawImage(s,0,EXT);
  _tall.set(key,c); return c;
}
/* sfondo di un tema come canvas (WW×160): le schermate fuori dall'assalto ne ritagliano una striscia */
const _sc=new Map();
export function sceneCanvas(theme,finale,P=14,SPOS=[4,9]){
  const key=theme+'|'+finale+'|'+P+'|'+SPOS; if(_sc.has(key)) return _sc.get(key);
  const bg=bgFor(theme,finale,P,SPOS), c=document.createElement('canvas'); c.width=bg.WW; c.height=H;
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(bg.buf.buffer.slice(0)),bg.WW,H),0,0);
  _sc.set(key,c); return c;
}
