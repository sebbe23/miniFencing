/* ============================================================
   === SPRITES ===  pixel art procedurale (unità da 4px)
   ============================================================ */
export const U=4;
export function px(c,x,y,w,h,col){ c.fillStyle=col; c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
/* pose → parametri corpo */
export function poseParams(pose,t){
  // lean: inclinazione torso · arm: estensione 0..1 · blade: angolo rad · crouch px · legSpread
  const p={lean:2,arm:0.45,blade:-0.35,crouch:0,spread:7,back:false,flash:false};
  switch(pose){
    case 'guard': break;
    case 'step': p.spread=7+Math.sin(t*Math.PI*2)*3; break;
    case 'lunge': p.lean=8; p.arm=1; p.blade=0; p.spread=15; p.crouch=4; break;
    case 'fleche': p.lean=14; p.arm=1; p.blade=0.1; p.spread=18; p.crouch=6; break;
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
/* dir: 1 = guarda a destra (giocatore) · -1 = guarda a sinistra */
export function drawFencer(c,x,gy,dir,pal,pose,t,outline){
  const p=poseParams(pose,t||0);
  c.save(); c.translate(x,gy); c.scale(dir,1);
  const cr=p.crouch, lean=p.lean;
  if(outline){ c.shadowColor=outline; c.shadowBlur=8; }
  // gambe (calze bianche + scarpe)
  px(c,-p.spread/2-2,-14,5,12,'#ddd6c2'); px(c,p.spread/2-2,-14+ (pose==='lunge'||pose==='fleche'?2:0),5,12-(pose==='lunge'?2:0),'#ddd6c2');
  px(c,-p.spread/2-3,-3,7,3,'#2a2a33'); px(c,p.spread/2-3,-3,8,3,'#2a2a33');
  // pantaloni
  px(c,-p.spread/2-2,-20,5,7,pal.suit); px(c,p.spread/2-2,-20,5,7,pal.suit);
  // torso (divisa) con lean
  px(c,-5+lean*0.4,-36-cr,11,17,pal.suit);
  px(c,-5+lean*0.4,-36-cr,11,3,pal.trim);            // collo/spallina
  if(pal.deco==='stripe') px(c,-5+lean*0.4,-28-cr,11,2,pal.trim); // banda d'onore
  // braccio dietro
  px(c,-7+lean*0.2,-33-cr,4,9,pal.suit);
  // testa: maschera
  const hx=lean*0.7;
  px(c,-3+hx,-46-cr,9,10,pal.mask);
  if(pal.deco==='stripe') px(c,-3+hx,-42-cr,2,6,pal.trim); // banda sulla maschera
  px(c,3+hx,-44-cr,4,7,'#3a3f55');                   // rete della maschera
  px(c,-3+hx,-37-cr,9,2,pal.trim);                   // bavetta
  // braccio armato + lama
  const ax=4+lean*0.5, ay=-32-cr;
  const ext=p.arm;
  px(c,ax,ay,4+ext*8,4,pal.suit);
  px(c,ax+ext*8+2,ay,4,4,pal.glove||'#caa45a');      // guanto
  c.save(); c.translate(ax+ext*8+5,ay+2); c.rotate(p.blade);
  px(c,0,-1,3,4,'#888'); px(c,2,-0.5,26,1.6,pal.blade||'#e8e8f2'); // coccia + lama
  c.restore();
  if(p.flash){ c.globalAlpha=0.7; px(c,-6,-46-cr,14,30,'#fff'); c.globalAlpha=1; }
  c.restore();
}
