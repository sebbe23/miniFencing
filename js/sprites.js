/* ============================================================
   === SPRITES ===  utilità di disegno condivise (font, px, shade)
   e accesso ai personaggi del motore pixel.js. poseParams resta
   come riferimento delle pose storiche (test).
   ============================================================ */
import { drawHero } from './pixel.js';
import { G } from './state.js';
export { drawHero, drawBust } from './pixel.js';
export const U=4;
/* font pixel per il testo su canvas (fallback monospace se VT323 non è caricato) */
export const FONT='"VT323",monospace';
export const fnt=s=>s+'px '+FONT;
export function px(c,x,y,w,h,col){ c.fillStyle=col; c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }

/* hash deterministico condiviso (folla, doghe, coriandoli): stabile per frame */
export function h2(a,b){ return Math.abs(Math.sin(a*12.9898+b*78.233))%1; }

/* tono derivato: f<1 scurisce, f>1 schiarisce (clamp). Memoizzata: ~20 colori × pochi fattori */
const OUTLINE='#10121f';
const _shade=new Map();
export function shade(hex,f){
  const k=hex+'|'+f;
  if(_shade.has(k)) return _shade.get(k);
  let h=hex.slice(1); if(h.length===3) h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
  const n=parseInt(h,16);
  const r=Math.min(255,Math.round((n>>16)*f)), g=Math.min(255,Math.round(((n>>8)&255)*f)), b=Math.min(255,Math.round((n&255)*f));
  const out='#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
  _shade.set(k,out); return out;
}

/* pose → parametri corpo
   lean: inclinazione · arm: estensione 0..1 · blade: angolo rad · crouch px · spread gambe
   bob/armBob/frame: animazione (tutti 0 a t=0: i chiamanti statici restano deterministici) */
export function poseParams(pose,t){
  const p={lean:2,arm:0.45,blade:-0.35,crouch:0,spread:7,back:false,flash:false,bob:0,armBob:0,frame:0};
  switch(pose){
    case 'guard':                            // idle respirante: torso su/giù, lama in ritardo di fase
      p.bob=Math.sin(t*2.4); p.armBob=Math.sin(t*2.4+0.9)*0.05; break;
    case 'step':                             // camminata a 2 frame (t in secondi o normalizzato)
      p.frame=((t*4)|0)%2; p.spread=p.frame?10:5; p.bob=p.frame?-1:0; break;
    case 'lunge':                            // carica → scatto → tenuta (a t=1 sempre piena)
      if(t<0.35){ p.lean=3; p.arm=0.25; p.blade=-0.2; p.crouch=6; p.spread=9; }
      else if(t<0.55){ const u=(t-0.35)/0.2, e=1-(1-u)*(1-u);
        p.lean=3+5*e; p.arm=0.25+0.75*e; p.blade=-0.2+0.2*e; p.crouch=6-2*e; p.spread=9+7*e; }
      else { p.lean=8; p.arm=1; p.blade=0; p.spread=16; p.crouch=4; }
      break;
    case 'fleche':
      if(t<0.35){ p.lean=5; p.arm=0.3; p.blade=-0.1; p.crouch=7; p.spread=10; }
      else { p.lean=14; p.arm=1; p.blade=0.1; p.spread=18; p.crouch=6; }
      break;
    case 'feint': p.arm=0.75; p.blade=-0.15+Math.sin(t*22)*0.18; break;
    case 'parry': p.arm=0.5; p.blade=-1.25; break;
    case 'ct': p.crouch=5; p.arm=0.9; p.blade=-0.05; break;
    case 'blade': p.arm=0.95; p.blade=-0.5+t*0.5; break;
    case 'remise': p.lean=6; p.arm=0.95; p.blade=0.05; p.spread=12; break;
    case 'hit': p.lean=-6; p.arm=0.2; p.blade=-0.9; p.back=true; p.flash=true; break;
    case 'breathe': p.arm=0.15; p.blade=-1.3; p.crouch=Math.sin(t*4)*1.5+1; break;
    case 'salute': p.arm=0.3; p.blade=-1.55; break;
    case 'win': p.arm=0.9; p.blade=-1.0; p.crouch=Math.sin(t*6)>0?-3:0; break;
  }
  return p;
}

/* dir: 1 = guarda a destra (giocatore) · -1 = guarda a sinistra
   pal: {suit,trim,mask, blade?,glove?,deco?} · style: carattere del personaggio
   (archetipo, 'me' = il giocatore, 'maestro') · disegno delegato al motore pixel.js */
const POSE_MAP={fleche:'lunge',remise:'lunge',blade:'feint'};
export function drawFencer(c,x,gy,dir,pal,pose,t,outline,style,weapon){
  return drawHero(c,x,gy,dir,{pal,style:style||'me',weapon:weapon||G.weapon||'fioretto',pose:POSE_MAP[pose]||pose||'guard',t:t||0});
}
