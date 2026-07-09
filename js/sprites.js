/* ============================================================
   === SPRITES ===  pixel art procedurale 16-bit
   Corpo con volume, contorno scuro a due passate, ombre a
   2-3 toni derivate dalla palette (shade). Origine ai piedi.
   ============================================================ */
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
   pal: {suit,trim,mask, blade?,glove?,deco?} — tutti i toni derivati con shade() */
export function drawFencer(c,x,gy,dir,pal,pose,t,outline){
  const p=poseParams(pose,t||0);
  const S=pal.suit, T=pal.trim, M=pal.mask;
  const hiS=shade(S,1.26), loS=shade(S,0.7);
  const hiM=shade(M,1.16), loM=shade(M,0.74);
  const loT=shade(T,0.7);
  const sock='#ddd6c2', sockHi=shade(sock,1.1), sockLo=shade(sock,0.76);
  const glove=pal.glove||'#caa45a', bladeCol=pal.blade||'#e8e8f2';
  const cr=p.crouch, lean=p.lean, b=Math.round(p.bob||0);
  const fs=Math.max(3,p.spread/2), bs=Math.max(3,p.spread/2);
  const rs=[]; const R=(rx,ry,rw,rh,col)=>rs.push([rx,ry,rw,rh,col]);

  /* piedi: avanti puntato, dietro di taglio */
  R(-bs-8,-3,8,3,'#23232c'); R(-bs-8,-3,8,1,'#3a3a48');
  R(fs-1,-3,10,3,'#2a2a33'); R(fs-1,-3,10,1,'#454553');
  /* polpacci nelle calze lunghe con riga */
  R(-bs-5,-14,5,11,sockLo); R(-bs-5,-16,5,2,loT);
  R(fs,-14,5,11,sock); R(fs+1,-13,2,9,sockHi); R(fs,-16,5,2,T);
  /* cosce nei pantaloncini (2 gradini per lato, ginocchia piegate) */
  const kneeB=-bs-4, kneeF=fs, hipB=-4, hipF=1;
  R(kneeB,-21,6,6,loS); R((kneeB+hipB)/2,-25,6,6,loS);
  R(kneeF-1,-21,7,6,S); R((kneeF+hipF)/2,-25,7,6,S); R((kneeF+hipF)/2+4,-24,2,4,hiS);
  /* bacino */
  R(-6,-29,12,5,S); R(-6,-29,12,1,loS);
  /* busto: giacca larga con luce petto, ombra schiena, cucitura */
  const bl=lean*0.2, bu=lean*0.5;
  R(-6+bl,-37-cr-b,13,9,S);
  R(-4+bu,-45-cr-b,13,9,S);
  R(5+bu,-44-cr-b,2,8,hiS);
  R(-4+bu,-43-cr-b,2,7,loS);
  R(-6+bl,-36-cr-b,2,8,loS);
  R(1+lean*0.35,-42-cr-b,1,13,loS);
  R(-4+bu,-45-cr-b,13,2,T); R(-4+bu,-43-cr-b,13,1,loT);   // collo/spallina
  if(pal.deco==='stripe') R(-6+bl,-31-cr-b,13,2,T);        // banda d'onore
  if(pal.deco==='double'){ R(-6+bl,-33-cr-b,13,1,T); R(-6+bl,-30-cr-b,13,1,T); } // doppia banda (negozio)
  /* braccio posteriore: alzato e piegato in guardia, disteso da bilanciere in affondo */
  if(lean>6){
    R(-6,-37-cr-b,7,4,loS); R(-12,-34-cr-b,7,4,loS); R(-14,-33-cr-b,3,3,shade(glove,0.78));
  } else {
    R(-9+bl,-43-cr-b,4,7,loS);
    R(-13+bl,-39-cr-b,5,4,loS);
    R(-15+bl,-43-cr-b,4,5,loS);
    R(-16+bl,-46-cr-b,3,3,shade(glove,0.78));
  }
  /* collo e maschera: calotta chiara, rete a griglia, cinghia, bavetta */
  const hx=lean*0.7;
  R(2+hx,-48-cr-b,5,3,M);
  R(-2+hx,-60-cr-b,13,13,M);
  R(-2+hx,-60-cr-b,13,2,hiM);
  R(-2+hx,-50-cr-b,13,3,loM);
  R(-3+hx,-57-cr-b,2,8,loM);
  R(5+hx,-57-cr-b,6,9,'#3a3f55'); R(6+hx,-56-cr-b,4,7,'#2c3148');
  R(5+hx,-54-cr-b,6,1,'#232840'); R(5+hx,-51-cr-b,6,1,'#232840');
  R(-2+hx,-48-cr-b,12,3,T); R(-2+hx,-45-cr-b,12,1,loT);
  if(pal.deco==='stripe') R(-2+hx,-56-cr-b,2,6,T);
  if(pal.deco==='double'){ R(-2+hx,-56-cr-b,1,6,T); R(1+hx,-56-cr-b,1,6,T); }
  /* braccio armato a 2 segmenti: il gomito si distende con ext */
  const ext=p.arm, ax=4+bu, ay=-41-cr-b;
  R(ax,ay,4+ext*4,5,S); R(ax,ay,4+ext*4,1,hiS);
  const fx2=ax+3+ext*4, fy2=ay+2+(1-ext)*3;
  R(fx2,fy2,4+ext*5,4,S); R(fx2,fy2,4+ext*5,1,hiS);
  const gx=fx2+3+ext*5;
  R(gx,fy2,4,4,glove); R(gx,fy2,4,1,shade(glove,1.25));

  /* due passate: contorno (con eventuale glow) poi colore */
  c.save(); c.translate(x,gy); c.scale(dir,1);
  if(outline){ c.shadowColor=outline; c.shadowBlur=8; }
  for(const[rx,ry,rw,rh]of rs) px(c,rx-1,ry-1,rw+2,rh+2,OUTLINE);
  c.shadowBlur=0;
  for(const[rx,ry,rw,rh,col]of rs) px(c,rx,ry,rw,rh,col);
  /* coccia + lama (la lama sottile resta senza contorno: nei mini a 0.5× diventerebbe nera) */
  c.save(); c.translate(gx+4,fy2+2); c.rotate(p.blade+(p.armBob||0));
  px(c,-1,-3,4,7,OUTLINE); px(c,0,-2,2,5,'#8890a0'); px(c,0,-2,2,2,'#aab2c4');
  px(c,2,-0.8,26,1.8,bladeCol); px(c,2,0.6,26,0.8,shade(bladeCol,0.72));
  c.restore();
  if(p.flash){ c.globalAlpha=0.5; px(c,-9,-56-cr,20,44,'#fff'); c.globalAlpha=1; }
  c.restore();
}
