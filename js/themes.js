/* ============================================================
   === THEMES ===  ambienti di gara per circuito + gran finale
   drawBoutBG disegna pareti/quinta (0..154px); pedana e
   apparecchio restano in scenes.renderBout (dipendono dal bout).
   Tutto deterministico per frame: hash h2, niente rnd().
   ============================================================ */
import { G } from './state.js';
import { CIRCUITS } from './career.js';
import { px, fnt, shade, h2 } from './sprites.js';
import { t } from './i18n/index.js';

export function boutThemeId(){
  const b=G.bout;
  return (b&&b.opp.spar)?'palestra':CIRCUITS[Math.min(G.circuit,CIRCUITS.length-1)].theme;
}
export function boutFinale(){
  const b=G.bout;
  return !!b&&!b.opp.spar&&(!!b.opp.last||b.opp.arch==='cam');
}
/* musica dell'assalto: tema di circuito, o tensione su finale/Campione/match point */
export function boutMusicName(){
  const b=G.bout; if(!b||b.lesson) return null;
  if(boutFinale()||b.score.some(s=>s>=b.touches-1)) return 'tension';
  return 'bout_'+boutThemeId();
}

/* folla procedurale (condivisa col podio): pseudo-random deterministico dalla posizione;
   se animated, metà delle sagome ondeggia su 2 frame da ~400ms; tone scurisce/schiarisce la fila */
export function crowd(c,y,h,now,animated,density,cols,tone=1){
  px(c,0,y,480,h,'#171a2e');
  const frame=animated?((now/400)|0)%2:0;
  for(let i=0;i<480;i+=8){
    const r=h2(i,y); if(r>=density) continue;
    const base=cols[((i/8)+y)%cols.length|0];
    const col=tone===1?base:shade(base,tone);
    const bob=animated&&((i/8)%2===frame)?-2:0, jit=(r*3)|0;
    px(c,i+1,y+5+jit+bob,5,h-7-jit,col);
    px(c,i+2,y+1+jit+bob,3,4,'#c8b49a');
  }
}
/* vignetta laterale/alta sulla sola quinta (i tiratori restano puliti) */
function vignette(c,k){
  c.save(); c.fillStyle='#05060d';
  c.globalAlpha=0.22*k; c.fillRect(0,0,12,154); c.fillRect(468,0,12,154);
  c.globalAlpha=0.12*k; c.fillRect(12,0,14,154); c.fillRect(454,0,14,154);
  c.globalAlpha=0.18*k; c.fillRect(0,0,480,6);
  c.restore();
}

export function drawBoutBG(c,themeId,finale,now){
  c.fillStyle='#191c33'; c.fillRect(0,0,480,270);
  if(themeId==='palestra'){
    /* palestra regionale: pareti, finestre alte con pozze di luce, spalliera, panca */
    for(let i=0;i<8;i++)if(i%2){ c.fillStyle='#1c2038'; c.fillRect(i*60,0,60,150); }
    for(let i=0;i<3;i++){
      const wx=40+i*150;
      px(c,wx,16,56,34,'#0e1430'); px(c,wx,16,56,3,'#3a4066'); px(c,wx+26,16,4,34,'#3a4066');
      c.save(); c.globalAlpha=0.06; c.fillStyle='#e8e4c8';           // pozza di luce sotto la finestra
      c.beginPath(); c.moveTo(wx+4,50); c.lineTo(wx-10,148); c.lineTo(wx+66,148); c.lineTo(wx+52,50); c.closePath(); c.fill();
      c.restore();
    }
    for(let i=0;i<5;i++){ px(c,372,24+i*18,80,3,'#4a3a28'); px(c,372,27+i*18,80,1,'#241c14'); }
    px(c,372,20,4,94,'#4a3a28'); px(c,448,20,4,94,'#4a3a28');
    px(c,120,134,90,5,'#4a3a28'); px(c,126,139,4,10,'#33291c'); px(c,200,139,4,10,'#33291c'); // panca
    px(c,0,150,480,4,'#101225');
    vignette(c,0.7);
  } else if(themeId==='palazzetto'){
    /* palazzetto nazionale: tribune con pubblico (file a toni), striscioni con piega */
    c.fillStyle='#20243f'; c.fillRect(0,0,480,150);
    crowd(c,24,24,now,finale,0.5,['#3a4066','#565a78','#6b5030','#4a3a58'],0.9);
    crowd(c,60,26,now,finale,0.55,['#33364c','#4a4f66','#5a4632','#3a4066'],1.08);
    px(c,0,94,480,6,'#2c2f45');
    for(let i=0;i<4;i++){
      const bx=22+i*120, col=i%2?'#3f4f9e':'#7a3ab0';
      px(c,bx,106,88,22,col);
      px(c,bx,106,88,3,shade(col,1.3));       // piega di luce in alto
      px(c,bx,125,88,3,'#0e1020');
    }
    px(c,0,150,480,4,'#101225');
    vignette(c,0.85);
  } else {
    /* arena internazionale: sala buia, folla a gradoni, maxischermo con scanline, tralicci */
    c.fillStyle='#0e1020'; c.fillRect(0,0,480,150);
    px(c,40,1,120,3,'#05060d'); px(c,320,1,120,3,'#05060d');           // tralicci luce
    for(let i=0;i<4;i++){ px(c,52+i*30,4,6,3,'#ffd84d'); px(c,332+i*30,4,6,3,'#ffd84d'); }
    crowd(c,10,22,now,finale,0.7,['#262b48','#3a4066','#4a3a58','#33364c'],0.8);
    crowd(c,44,24,now,finale,0.8,['#2c2f45','#3a4066','#565a78','#4a4f66'],0.95);
    crowd(c,78,26,now,finale,0.85,['#33364c','#4a4f66','#3a4066','#565a78'],1.1);
    px(c,188,110,104,36,'#0c0e1c'); px(c,192,114,96,28,'#182448');
    const off=((now/300)|0)%4;                                          // scanline che scorrono
    px(c,192,114+off*7,96,1,'#0e1430'); px(c,192,117+off*7,96,1,'#0e1430');
    c.fillStyle='#7fb4ff'; c.font=fnt(13); c.textAlign='center';
    c.fillText(t(finale?'bout.jumboFinale':'bout.jumboGP'),240,131);
    px(c,0,150,480,4,'#05060d');
    vignette(c,1.2);
  }
  if(finale){
    /* gran serata: coni di luce, festoni, flash dei fotografi nella folla */
    c.save(); c.globalAlpha=0.10; c.fillStyle='#ffd84d';
    c.beginPath(); c.moveTo(80,0); c.lineTo(30,150); c.lineTo(150,150); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(400,0); c.lineTo(330,150); c.lineTo(450,150); c.closePath(); c.fill();
    c.restore();
    for(let i=0;i<12;i++) px(c,10+i*40,3,10,6,i%3===0?'#e2453d':i%3===1?'#ffd84d':'#39d672');
    for(let i=0;i<26;i++) if(h2(i,(now/250)|0)>0.94) px(c,h2(i,7)*470,8+h2(i,3)*84,3,3,'#f4f1e6');
  }
}
