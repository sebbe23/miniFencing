/* ============================================================
   === RENDER: assalto + scene delle schermate ===
   L'assalto vive in arena.js. Ogni schermata ha in alto una scena
   in pixel art che prende la misura del suo riquadro: pixel ×2 sui
   telefoni, ×3 sui tablet. Uno schermo più largo o più alto mostra più
   sala (lo sfondo sale fino al soffitto), non pixel stirati.
   I testi sopra la scena sono nel DOM (hud), non nel canvas.
   ============================================================ */
import { G, archUnlocked } from './state.js';
import { fnt, h2, drawHero } from './sprites.js';
import { playerPal, currentTitle } from './customize.js';
import { t } from './i18n/index.js';
import { tallCanvas, EXT, pxFor } from './arena.js';
import { silLook } from './pixel.js';
import { ARCH } from './archetypes.js';
import { drawIcon } from './icons.js';
import { achCount } from './achievements.js';
export { renderBout, posToX } from './arena.js';

/* disegna a bassa risoluzione (riquadro / px) e ingrandisce ×2 sul canvas;
   il canvas visibile scala poi esattamente a ×px. Ritorna il contesto ×2. */
const _low=new Map();
export function lowres(id,draw){
  const cv=typeof id==='string'?document.getElementById(id):id; if(!cv) return null;
  const box=cv.parentElement; let bw=box&&box.clientWidth, bh=box&&box.clientHeight;
  if(box&&box.classList.contains('scene')&&!(bw&&bh)){
    // schermata ancora nascosta (si disegna prima di show): misura prevista dal riquadro dell'app
    const app=document.getElementById('app'), sh=parseFloat(box.style.getPropertyValue('--sh'))||40;
    if(app&&app.clientWidth){ bw=app.clientWidth; bh=Math.max(120,Math.round(app.clientHeight*sh/100)); }
  }
  let w,h;
  if(bw&&bh&&box.classList.contains('scene')){ const px=pxFor(bw); w=Math.ceil(bw/px); h=Math.ceil(bh/px); }
  else { w=(cv.width>>1)||240; h=(cv.height>>1)||90; }
  if(cv.width!==w*2||cv.height!==h*2){ cv.width=w*2; cv.height=h*2; }
  let off=_low.get(cv); if(!off||off.width!==w||off.height!==h){ off=document.createElement('canvas'); off.width=w; off.height=h; _low.set(cv,off); }
  const x=off.getContext('2d'); x.imageSmoothingEnabled=false; x.clearRect(0,0,w,h); draw(x,w,h);
  const c=cv.getContext('2d'); c.imageSmoothingEnabled=false; c.clearRect(0,0,cv.width,cv.height); c.drawImage(off,0,0,w,h,0,0,cv.width,cv.height);
  return c;
}
/* sfondo del tema allineato a terra: il piano della pedana (riga 142 della scena) cade a gy,
   centrato sul punto cx del mondo (default: centro della pedana). */
export function stage(x,theme,finale,w,h,gy,cx){
  const s=tallCanvas(theme,finale), sh=s.height;
  const sx=Math.round(Math.max(0,Math.min(s.width-w,(cx==null?s.width/2:cx)-w/2)));
  const dy=Math.round(gy-(EXT+142));
  x.fillStyle='#04050c'; x.fillRect(0,0,w,h);
  x.drawImage(s,sx,0,Math.min(w,s.width),sh,Math.max(0,(w-s.width)>>1),dy,Math.min(w,s.width),sh);
  if(dy+sh<h){ x.fillStyle='#0a0c1c'; x.fillRect(0,dy+sh,w,h-dy-sh); }
}
/* compatibilità: striscia di sfondo del tema (vecchie chiamate) */
export function backdrop(x,theme,finale,y0,w,h,sx){ stage(x,theme,finale,w,h,h-8,sx==null?null:sx+w/2); }

const ME=(pose,tt)=>({pal:playerPal(),style:'me',weapon:G.weapon||'fioretto',pose,t:tt||0});
const MAESTRO={pal:{suit:'#5a4632',trim:'#d9a441',mask:'#d8d4c4'},style:'maestro'};
const hero=(x,X,gy,dir,o)=>drawHero(x,Math.round(X),Math.round(gy),dir,o);
const oppHero=(o,pose,tt)=>({pal:o.pal||(ARCH[o.arch]&&ARCH[o.arch].pal),style:o.arch,weapon:G.weapon||'fioretto',pose,t:tt||0,
  look:o.arch&&ARCH[o.arch]&&!archUnlocked(o.arch)&&o.hide?silLook('#1c2040'):null});
const circuitTheme=()=>G.elite?'arena':['palestra','palazzetto','arena'][Math.min(2,G.circuit||0)];

/* ---------- logo in pixel: font bitmap 5×7, argento e oro, lama che lo attraversa ---------- */
const GL={M:['10001','11011','10101','10101','10001','10001','10001'],I:['111','010','010','010','010','010','111'],
  N:['10001','11001','10101','10011','10001','10001','10001'],F:['11111','10000','10000','11110','10000','10000','10000'],
  E:['11111','10000','10000','11110','10000','10000','11111'],C:['01111','10000','10000','10000','10000','10000','01111'],
  G:['01111','10000','10000','10111','10001','10001','01111']};
const GOLD=['#fff6c8','#ffe27a','#f2c14a','#e0a030','#c07a1e','#8a4e12','#5a2e0a'];
const SILV=['#ffffff','#eef2ff','#d4dcf4','#b8c2e4','#98a2cc','#7882ac','#5a628a'];
function word(x,str,cx,y,s,ramp){
  const ws=[...str].map(ch=>GL[ch][0].length), W=ws.reduce((a,b)=>a+b,0)+ws.length-1, cells=[];
  let px=Math.round(cx-W*s/2);
  [...str].forEach((ch,k)=>{ GL[ch].forEach((row,j)=>{ for(let i=0;i<row.length;i++) if(row[i]==='1') cells.push([px+i*s,y+j*s,j]); }); px+=(ws[k]+1)*s; });
  x.fillStyle='#05060e'; for(const [a,b] of cells){ x.fillRect(a-1,b-1,s+2,s+2); x.fillRect(a+1,b+2,s+1,s+1); }
  for(const [a,b,j] of cells){ x.fillStyle=ramp[j]; x.fillRect(a,b,s,s); if(s>2){ x.fillStyle=ramp[Math.max(0,j-1)]; x.fillRect(a,b,s,1); } }
  return W*s;
}
export function drawLogo(x,cx,y,tt){
  word(x,'MINI',cx,y,2,SILV);
  const w=word(x,'FENCING',cx,y+18,3,GOLD);
  const by=y+43, x0=Math.round(cx-w/2)-6, x1=Math.round(cx+w/2)+10;
  x.fillStyle='#05060e'; x.fillRect(x0-1,by-1,x1-x0+2,3); x.fillStyle='#c8d0e8'; x.fillRect(x0,by,x1-x0,1);
  x.fillStyle='#d9a441'; x.fillRect(x0-6,by-3,3,7); x.fillStyle='#8f6e2e'; x.fillRect(x0-12,by,6,2);
  const sh=Math.floor(((tt||0)*90)%((x1-x0)+60))-30; x.fillStyle='#ffffff'; for(let k=0;k<6;k++){ const sx=x0+sh+k; if(sx>x0&&sx<x1) x.fillRect(sx,by,1,1); }
  x.fillStyle='#fffbe8'; x.fillRect(x1+1,by,1,1); if(((tt||0)*4|0)%2){ x.fillRect(x1+1,by-2,1,1); x.fillRect(x1+1,by+2,1,1); x.fillRect(x1-1,by,1,1); x.fillRect(x1+3,by,1,1); }
}
/* icona dell'app: lampade del tabellone e lame incrociate (96×96) */
export function drawAppIcon(x,w,h,on=true){
  x.fillStyle='#0e1126'; x.fillRect(0,0,w,h); for(let y=0;y<h;y++){ x.fillStyle=`rgba(40,50,110,${y/h*.6})`; x.fillRect(0,y,w,1); }
  x.fillStyle='#05060e'; x.fillRect(8,10,w-16,30); x.fillStyle='#2a2f52'; x.fillRect(10,12,w-20,26);
  for(let r=0;r<16;r++){ x.fillStyle='rgba(226,69,61,.05)'; x.fillRect(14-r,16-r,20+2*r,18+2*r); if(on){ x.fillStyle='rgba(57,214,114,.05)'; x.fillRect(w-34-r,16-r,20+2*r,18+2*r); } }
  const lamp=(lx,c,hi)=>{ x.fillStyle='#05060e'; x.fillRect(lx-1,15,22,20); x.fillStyle=c; x.fillRect(lx,16,20,18); x.fillStyle=hi; x.fillRect(lx+2,18,16,4); x.fillStyle='rgba(255,255,255,.6)'; x.fillRect(lx+3,19,5,1); };
  lamp(14,'#e2453d','#ff8a7a'); on?lamp(w-34,'#39d672','#b0ffc8'):lamp(w-34,'#14361c','#1e4a28');
  x.fillStyle='#ffd84d'; x.fillRect(w/2-2,20,4,4); x.fillRect(w/2-2,28,4,4);
  const L=(x0,y0,x1,y1,gc)=>{ const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));
    for(let i=0;i<=n;i++){ x.fillStyle='#05060e'; x.fillRect(Math.round(x0+(x1-x0)*i/n)-1,Math.round(y0+(y1-y0)*i/n)-1,4,4); }
    for(let i=0;i<=n;i++){ x.fillStyle=i>n*.9?'#2a2a3a':'#e8ecff'; x.fillRect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),2,2); }
    x.fillStyle='#05060e'; x.fillRect(x0-6,y0-6,13,13); x.fillStyle=gc; x.fillRect(x0-5,y0-5,11,11); x.fillStyle='rgba(255,255,255,.5)'; x.fillRect(x0-4,y0-4,5,2); };
  L(18,h-12,w-22,50,'#d9a441'); L(w-18,h-12,22,50,'#c2c6d6');
  x.fillStyle='#fffbe8'; x.fillRect(w/2-1,h/2+20,2,2);
}
/* lame delle tre armi (32×12) per la scelta dell'arma */
const BLADE={
  fioretto(x){ x.fillStyle='#05060e'; x.fillRect(1,4,10,4); x.fillRect(10,2,5,8); x.fillRect(14,5,18,2);
    x.fillStyle='#6a4a30'; x.fillRect(2,5,8,2); x.fillStyle='#8a6a48'; x.fillRect(2,5,8,1); x.fillStyle='#c2c6d6'; x.fillRect(11,3,3,6); x.fillStyle='#fff'; x.fillRect(11,3,1,3);
    x.fillStyle='#e8ecff'; x.fillRect(14,5,17,1); x.fillStyle='#8a90b0'; x.fillRect(14,6,17,1); x.fillStyle='#2a2a3a'; x.fillRect(30,5,2,2); },
  spada(x){ x.fillStyle='#05060e'; x.fillRect(1,4,9,4); x.fillRect(9,0,6,12); x.fillRect(14,4,18,4);
    x.fillStyle='#3a3a48'; x.fillRect(2,5,7,2); x.fillStyle='#c2c6d6'; x.fillRect(10,1,4,10); x.fillStyle='#fff'; x.fillRect(10,1,1,6); x.fillStyle='#8a90b0'; x.fillRect(13,2,1,9);
    x.fillStyle='#e8ecff'; x.fillRect(14,5,17,1); x.fillStyle='#b8c0dc'; x.fillRect(14,6,15,1); x.fillStyle='#2a2a3a'; x.fillRect(30,5,2,2); },
  sciabola(x){ x.fillStyle='#05060e'; x.fillRect(1,4,10,4); x.fillRect(9,1,5,10); x.fillRect(2,0,10,3); x.fillRect(13,4,19,3);
    x.fillStyle='#6a4a30'; x.fillRect(2,5,8,2); x.fillStyle='#d9a441'; x.fillRect(3,1,8,1); x.fillRect(10,2,3,8); x.fillStyle='#ffe08a'; x.fillRect(10,2,1,4);
    x.fillStyle='#e8ecff'; x.fillRect(13,5,18,1); x.fillStyle='#8a90b0'; x.fillRect(13,4,16,1); x.fillStyle='#e8ecff'; x.fillRect(29,4,2,1); }
};
export function drawBlades(root){
  (root||document).querySelectorAll('canvas[data-blade]').forEach(cv=>{ const f=BLADE[cv.dataset.blade]; if(!f) return;
    cv.width=32; cv.height=12; const x=cv.getContext('2d'); x.clearRect(0,0,32,12); f(x); });
}

function shelf(x,x0,y,n,len){
  len=len||64; x.fillStyle='#6a4a30'; x.fillRect(x0,y,len,2); x.fillStyle='#3a2618'; x.fillRect(x0,y+2,len,1);
  for(let i=0;i<n;i++){ const tx=x0+4+i*12; x.fillStyle='#8f6e2e'; x.fillRect(tx,y-3,8,3); x.fillStyle='#d9a441'; x.fillRect(tx+2,y-11,4,8); x.fillRect(tx,y-13,8,3); x.fillStyle='#ffe08a'; x.fillRect(tx+2,y-12,1,6); }
}
const dim=(x,w,h,a)=>{ x.fillStyle=`rgba(6,8,20,${a})`; x.fillRect(0,0,w,h); };

/* ---------- scene per schermata (tt = secondi, per il respiro) ---------- */
let sumScene=null, sparScene=null;
export function setSceneData(k,v){ if(k==='summary') sumScene=v; if(k==='spar') sparScene=v; }
const SCENES={
  cvTitle(x,w,h,tt){ const gy=h-14; stage(x,'arena',true,w,h,gy);
    drawLogo(x,w/2,Math.max(30,Math.min(gy-150,Math.round(h*.18))),tt);
    hero(x,w/2-40,gy,1,{pal:{suit:'#e8e4d8',trim:'#7fb4ff',mask:'#d8d4c4'},style:'me',weapon:'fioretto',pose:'guard',t:tt});
    hero(x,w/2+42,gy,-1,{pal:{suit:'#2b335e',trim:'#e7b73a',mask:'#e8e4d8'},style:'cam',weapon:'fioretto',pose:'guard',t:tt+.4}); },
  cvHub(x,w,h,tt){ const gy=h-12; stage(x,'palestra',false,w,h,gy,w>300?250:150);
    shelf(x,Math.round(w/2-32),gy-96,Math.min(5,G.titles||0));
    hero(x,w/2+64,gy,-1,Object.assign({pose:'rest',t:tt},MAESTRO,{weapon:G.weapon||'fioretto'}));
    hero(x,w/2-52,gy,1,ME('guard',tt)); },
  cvCareer(x,w,h,tt){ const gy=h-12; stage(x,circuitTheme(),!!G.elite,w,h,gy); hero(x,w/2,gy,1,ME('guard',tt)); },
  cvBracket(x,w,h,tt){ const gy=h-12, br=G.bracket, o=br&&br.opps[Math.min(br.round,br.opps.length-1)];
    stage(x,circuitTheme(),br&&br.round===br.opps.length-1,w,h,gy);
    hero(x,w/2-48,gy,1,ME('guard',tt)); if(o) hero(x,w/2+50,gy,-1,oppHero(o,'guard',tt+.3)); },
  cvSum(x,w,h,tt){ const gy=h-12, s=sumScene; stage(x,'arena',false,w,h,gy);
    if(s&&s.won){ const CC=['#d9a441','#e2453d','#39d672','#7fb4ff']; for(let i=0;i<50;i++){ x.fillStyle=CC[i%4]; x.fillRect(Math.floor(h2(i,0)*w),Math.floor((h2(i,1)*h+tt*30*(1+i%3))%h),2,1+(i%2)); } }
    if(s&&s.opp) hero(x,w/2+46,gy,-1,oppHero(s.opp,s.won?'lose':'win',tt));
    hero(x,w/2-30,gy,1,ME(s&&!s.won?'lose':'win',tt)); },
  cvSchool(x,w,h,tt){ const gy=h-12; stage(x,'palestra',false,w,h,gy,330);
    hero(x,w/2-40,gy,1,ME('breathe',tt)); hero(x,w/2+46,gy,-1,Object.assign({pose:'rest',t:tt},MAESTRO,{weapon:G.weapon||'fioretto'})); },
  cvLessons(x,w,h,tt){ const gy=h-12; stage(x,'palestra',false,w,h,gy,200);
    hero(x,w/2-40,gy,1,ME('guard',tt)); hero(x,w/2+44,gy,-1,Object.assign({pose:'guard',bare:true,t:tt+.3},MAESTRO,{weapon:G.weapon||'fioretto'})); },
  cvArchive(x,w,h,tt){ const gy=h-12; stage(x,'palazzetto',false,w,h,gy);
    const ids=Object.keys(ARCH).slice(0,5), n=Math.min(ids.length,Math.max(2,Math.floor(w/52)));
    for(let i=0;i<n;i++){ const id=ids[i], a=ARCH[id], X=Math.round(w/(n+1)*(i+1));
      hero(x,X,gy,i<n/2?1:-1,{pal:a.pal,style:id,weapon:a.arma||G.weapon,pose:'guard',t:tt+i*.3,look:archUnlocked(id)?null:silLook('#1c2040')}); } },
  cvSpar(x,w,h,tt){ const gy=h-12; stage(x,'palestra',false,w,h,gy,130); const o=sparScene;
    hero(x,w/2-46,gy,1,ME('guard',tt)); hero(x,w/2+48,gy,-1,o?oppHero(o,'guard',tt+.3):{pal:ARCH.att.pal,style:'att',weapon:G.weapon,pose:'guard',t:tt+.3}); },
  cvGloss(x,w,h,tt){ const gy=h-12; stage(x,'palestra',false,w,h,gy,380); hero(x,w/2,gy,-1,Object.assign({pose:'rest',t:tt},MAESTRO,{weapon:G.weapon||'fioretto'})); },
  cvSeason(x,w,h,tt){ const gy=h-12; stage(x,'arena',true,w,h,gy);
    hero(x,w/2-44,gy,1,ME('guard',tt)); hero(x,w/2+46,gy,-1,{pal:ARCH.cam.pal,style:'cam',weapon:G.weapon,pose:'guard',t:tt+.4}); },
  cvEndless(x,w,h,tt){ const gy=h-12; stage(x,'arena',false,w,h,gy);
    hero(x,w/2-44,gy,1,ME('guard',tt)); hero(x,w/2+46,gy,-1,{pal:ARCH.agg.pal,style:'agg',weapon:G.weapon,pose:'guard',t:tt+.4,look:silLook('#1c2040')}); },
  cvShop(x,w,h,tt){ const gy=h-12; stage(x,'palestra',false,w,h,gy,300); const rx=Math.round(w/2+8), ry=gy-112;
    x.fillStyle='#3a2618'; x.fillRect(rx,ry,80,2); x.fillRect(rx+2,ry+2,2,70); x.fillRect(rx+76,ry+2,2,70);
    ['#8a4ac0','#2a9a8a','#3a6b52','#b8403a','#e8e4d8'].forEach((c,i)=>{ const jx=rx+10+i*13; x.fillStyle='#c8ccd8'; x.fillRect(jx+4,ry+2,1,3); x.fillStyle=c; x.fillRect(jx,ry+5,10,22); x.fillStyle='rgba(255,255,255,.25)'; x.fillRect(jx,ry+5,10,2); x.fillStyle='rgba(0,0,0,.25)'; x.fillRect(jx+8,ry+7,2,20); });
    hero(x,w/2-44,gy,1,ME('rest',tt)); },
  cvTrophy(x,w,h,tt){
    for(let y=0;y<h;y++){ x.fillStyle=y%2?'#2a1c14':'#2e2016'; x.fillRect(0,y,w,1); }
    const top=Math.min(30,Math.round(h*.16)); x.fillStyle='#4a3222'; x.fillRect(8,top,w-16,h-top-8); x.fillStyle='#1a120c'; x.fillRect(12,top+4,w-24,h-top-16);
    for(let y=top+4;y<h-12;y++){ x.fillStyle=`rgba(255,226,160,${.10*(1-(y-top)/(h-top))})`; x.fillRect(12,y,w-24,1); }
    const n=Math.max(3,Math.floor((w-24)/32)), rows=Math.max(1,Math.min(3,Math.floor((h-top-20)/34))), sh=Math.floor((h-top-20)/rows);
    const got=achCount(), set=['trophy','medal','star','crown','gem','silver','swords','bronze','shield','bolt','fire','eye'];
    const gap=Math.round((w-24-n*24)/(n+1));
    for(let r=0;r<rows;r++){ const sy=top+4+sh*(r+1)-4; x.fillStyle='#6a4a30'; x.fillRect(12,sy,w-24,3); x.fillStyle='#8a6a48'; x.fillRect(12,sy,w-24,1);
      for(let c=0;c<n;c++){ const k=r*n+c, ix=12+gap*(c+1)+c*24; drawIcon(x,k<got?set[k%set.length]:'lock',ix,sy-25,2); } }
    const gx=Math.floor((tt*40)%(w+80))-40; x.fillStyle='rgba(255,255,255,.07)'; for(let k=0;k<10;k++) x.fillRect(gx+k,top+4,1,h-top-16);
  }
};
/* scena della schermata attiva: ridisegnata a ~9 fps per il respiro dei personaggi */
const LIVE={scrTitle:'cvTitle',scrHub:'cvHub',scrCareer:'cvCareer',scrBracket:'cvBracket',scrSummary:'cvSum',scrSchool:'cvSchool',
  scrLessons:'cvLessons',scrArchive:'cvArchive',scrSpar:'cvSpar',scrGloss:'cvGloss',scrSeason:'cvSeason',scrEndless:'cvEndless',scrShop:'cvShop',scrTrophies:'cvTrophy'};
const reduce=()=>typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
let _lastLive=0;
export function drawScreen(id,now){
  const cid=LIVE[id]; if(!cid) return false;
  const tt=reduce()?0:(now||performance.now())/1000;
  const c=lowres(cid,(x,w,h)=>SCENES[cid](x,w,h,tt));
  if(c&&cid==='cvHub'&&!G.titles){ const H2=c.canvas.height/2;
    c.fillStyle='#d8c8a8'; c.font=fnt(13); c.textAlign='center'; c.fillText(t('hub.shelfEmpty'),c.canvas.width/2,(H2-12-96)*2-6); c.textAlign='left'; }
  return true;
}
export function tickScreen(now){
  if(now-_lastLive<110) return; _lastLive=now;
  if(G.screen&&LIVE[G.screen]&&!reduce()) drawScreen(G.screen,now);
}
export function drawTitle(){ drawScreen('scrTitle'); }
export function drawHub(){ drawScreen('scrHub'); }
export function drawPodium(){
  const now=performance.now();
  lowres('cvWin',(x,w,h)=>{
    const gy=h-10; stage(x,'arena',true,w,h,gy);
    const CC=['#d9a441','#e2453d','#39d672','#7fb4ff'];
    for(let i=0;i<60;i++){ x.fillStyle=CC[i%4]; x.fillRect(Math.floor(h2(i,0)*w),Math.floor((h2(i,1)*h+now/50)%h),2,1+(i%2)); }
    const cx=Math.round(w/2);
    const step=(bx,top,bw,col,lbl)=>{ x.fillStyle=col; x.fillRect(bx,top,bw,gy-top+10); x.fillStyle='#8a94c8'; x.fillRect(bx,top,bw,1); x.fillStyle='#1a1e3a'; x.fillRect(bx,top+1,bw,1);
      x.fillStyle=lbl==='1'?'#ffd84d':'#c8d0ff'; x.font='10px "VT323",monospace'; x.textAlign='center'; x.fillText(lbl,bx+bw/2,top+11); };
    step(cx-30,gy-22,60,'#3c4478','1'); step(cx-90,gy-12,58,'#323a68','2'); step(cx+32,gy-8,58,'#323a68','3');
    const o=G.bracket?G.bracket.opps:[];
    if(o[2]) hero(x,cx-62,gy-12,1,{pal:o[2].pal,style:o[2].arch,weapon:G.weapon,pose:'rest'});
    if(o[1]) hero(x,cx+62,gy-8,-1,{pal:o[1].pal,style:o[1].arch,weapon:G.weapon,pose:'rest',t:.5});
    hero(x,cx-2,gy-22,1,ME('win',now/1000));
  });
}
