/* ============================================================
   === RENDER: assalto + scene statiche (titolo, hub, podio) ===
   L'assalto vive in arena.js. Le scene statiche sono dipinte a
   metà risoluzione (pixel ×2, come l'assalto) ritagliando gli
   sfondi dei temi; i testi restano a piena risoluzione.
   ============================================================ */
import { G } from './state.js';
import { fnt, h2, drawHero } from './sprites.js';
import { playerPal, currentTitle } from './customize.js';
import { t } from './i18n/index.js';
import { sceneCanvas, GY } from './arena.js';
export { renderBout, posToX } from './arena.js';

/* disegna a metà risoluzione su un canvas nascosto e lo ingrandisce ×2 */
const _low=new Map();
export function lowres(id,draw){
  const cv=document.getElementById(id); if(!cv) return null;
  const w=cv.width>>1, h=cv.height>>1;
  let off=_low.get(id); if(!off||off.width!==w||off.height!==h){ off=document.createElement('canvas'); off.width=w; off.height=h; _low.set(id,off); }
  const x=off.getContext('2d'); x.imageSmoothingEnabled=false; x.clearRect(0,0,w,h); draw(x,w,h);
  const c=cv.getContext('2d'); c.imageSmoothingEnabled=false; c.clearRect(0,0,cv.width,cv.height); c.drawImage(off,0,0,w,h,0,0,cv.width,cv.height);
  return c;
}
/* striscia di sfondo del tema: y0 = prima riga presa dalla scena (alta 160) */
export function backdrop(x,theme,finale,y0,w,h,sx){
  const s=sceneCanvas(theme,finale); x.drawImage(s,sx==null?Math.round((s.width-w)/2):sx,y0,w,h,0,0,w,h);
}
const ME=()=>({pal:playerPal(),style:'me',weapon:G.weapon||'fioretto'});
const MAESTRO={pal:{suit:'#5a4632',trim:'#d9a441',mask:'#d8d4c4'},style:'maestro'};

export function drawTitle(){
  lowres('cvTitle',(x,w,h)=>{
    backdrop(x,'arena',true,60,w,h);
    const gy=GY-60;
    drawHero(x,78,gy,1,{pal:{suit:'#e8e4d8',trim:'#7fb4ff',mask:'#d8d4c4'},style:'me',weapon:'fioretto',pose:'lunge'});
    drawHero(x,178,gy,-1,{pal:{suit:'#2b335e',trim:'#e7b73a',mask:'#e8e4d8'},style:'cam',weapon:'fioretto',pose:'parry'});
  });
}
export function drawHub(){
  const c=lowres('cvHub',(x,w,h)=>{
    backdrop(x,'palestra',false,32,w,h,0);
    // mensola trofei sulla boiserie
    x.fillStyle='#6a4a30'; x.fillRect(116,46,64,2); x.fillStyle='#3a2618'; x.fillRect(116,48,64,1);
    const n=Math.min(5,G.titles);
    for(let i=0;i<n;i++){ const tx=120+i*12; x.fillStyle='#8f6e2e'; x.fillRect(tx,43,8,3); x.fillStyle='#d9a441'; x.fillRect(tx+2,35,4,8); x.fillRect(tx,33,8,3); x.fillStyle='#ffe08a'; x.fillRect(tx+2,34,1,6); }
    // il maestro a viso scoperto, appoggiato alla guardia
    drawHero(x,206,82,-1,Object.assign({pose:'rest'},MAESTRO,{weapon:G.weapon||'fioretto'}));
  });
  if(!c) return;
  const honor=currentTitle();
  if(honor){ c.fillStyle='rgba(20,16,34,.85)'; c.fillRect(150,4,180,20); c.fillStyle='#ffd84d'; c.font=fnt(13); c.textAlign='center'; c.fillText('«'+honor+'»',240,19); }
  if(!G.titles){ c.fillStyle='#b8a888'; c.font=fnt(12); c.textAlign='center'; c.fillText(t('hub.shelfEmpty'),296,84); }
  c.textAlign='left';
}
export function drawPodium(){
  const now=performance.now();
  lowres('cvWin',(x,w,h)=>{
    backdrop(x,'arena',true,10,w,h);
    // coriandoli deterministici in caduta
    const CC=['#d9a441','#e2453d','#39d672','#7fb4ff'];
    for(let i=0;i<50;i++){ x.fillStyle=CC[i%4]; x.fillRect(Math.floor(h2(i,0)*w),Math.floor((h2(i,1)*h+now/50)%h),2,1+(i%2)); }
    // gradini
    const step=(bx,top,bw,col,lbl)=>{ x.fillStyle=col; x.fillRect(bx,top,bw,h-top); x.fillStyle='#8a94c8'; x.fillRect(bx,top,bw,1); x.fillStyle='#1a1e3a'; x.fillRect(bx,top+1,bw,1);
      x.fillStyle=lbl==='1'?'#ffd84d':'#c8d0ff'; x.font='10px "VT323",monospace'; x.textAlign='center'; x.fillText(lbl,bx+bw/2,top+11); };
    step(90,100,60,'#3c4478','1'); step(30,110,58,'#323a68','2'); step(152,114,58,'#323a68','3');
    const o=G.bracket?G.bracket.opps:[];
    if(o[2]) drawHero(x,58,110,1,{pal:o[2].pal,style:o[2].arch,weapon:G.weapon,pose:'rest'});
    if(o[1]) drawHero(x,182,114,-1,{pal:o[1].pal,style:o[1].arch,weapon:G.weapon,pose:'rest',t:.5});
    drawHero(x,118,100,1,Object.assign(ME(),{pose:'win',t:now/1000}));
  });
}
