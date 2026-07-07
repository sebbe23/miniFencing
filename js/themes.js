/* ============================================================
   === THEMES ===  ambienti di gara per circuito + gran finale
   drawBoutBG disegna pareti/quinta (0..154px); pedana e
   apparecchio restano in scenes.renderBout (dipendono dal bout).
   ============================================================ */
import { G } from './state.js';
import { CIRCUITS } from './career.js';
import { px } from './sprites.js';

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

/* folla procedurale: pseudo-random deterministico dalla posizione (stabile per frame);
   se animated, metà delle sagome ondeggia su 2 frame da ~400ms */
function crowd(c,y,h,now,animated,density,cols){
  px(c,0,y,480,h,'#171a2e');
  const frame=animated?((now/400)|0)%2:0;
  for(let i=0;i<480;i+=8){
    const r=Math.abs(Math.sin(i*12.9898+y*78.233))%1;
    if(r>=density) continue;
    const col=cols[((i/8)+y)%cols.length|0];
    const bob=animated&&((i/8)%2===frame)?-2:0;
    const jit=(r*3)|0;
    px(c,i+1,y+5+jit+bob,5,h-7-jit,col);
    px(c,i+2,y+1+jit+bob,3,4,'#c8b49a');
  }
}

export function drawBoutBG(c,themeId,finale,now){
  c.fillStyle='#191c33'; c.fillRect(0,0,480,270);
  if(themeId==='palestra'){
    /* palestra regionale: pareti, finestre alte, spalliera */
    for(let i=0;i<8;i++)if(i%2){ c.fillStyle='#1c2038'; c.fillRect(i*60,0,60,150); }
    for(let i=0;i<3;i++){ px(c,40+i*150,16,56,34,'#0e1430'); px(c,40+i*150,16,56,3,'#3a4066'); px(c,66+i*150,16,4,34,'#3a4066'); }
    for(let i=0;i<5;i++) px(c,372,24+i*18,80,3,'#4a3a28');
    px(c,372,20,4,94,'#4a3a28'); px(c,448,20,4,94,'#4a3a28');
    px(c,0,150,480,4,'#101225');
  } else if(themeId==='palazzetto'){
    /* palazzetto nazionale: tribune con pubblico, striscioni */
    c.fillStyle='#20243f'; c.fillRect(0,0,480,150);
    crowd(c,24,24,now,finale,0.5,['#3a4066','#565a78','#6b5030','#4a3a58']);
    crowd(c,60,26,now,finale,0.55,['#33364c','#4a4f66','#5a4632','#3a4066']);
    px(c,0,94,480,6,'#2c2f45');
    for(let i=0;i<4;i++){ px(c,22+i*120,106,88,22,i%2?'#3f4f9e':'#7a3ab0'); px(c,22+i*120,106,88,3,'#0e1020'); px(c,22+i*120,125,88,3,'#0e1020'); }
    px(c,0,150,480,4,'#101225');
  } else {
    /* arena internazionale: sala buia, folla a gradoni, maxischermo */
    c.fillStyle='#0e1020'; c.fillRect(0,0,480,150);
    crowd(c,8,22,now,finale,0.7,['#262b48','#3a4066','#4a3a58','#33364c']);
    crowd(c,42,24,now,finale,0.8,['#2c2f45','#3a4066','#565a78','#4a4f66']);
    crowd(c,78,26,now,finale,0.85,['#33364c','#4a4f66','#3a4066','#565a78']);
    px(c,188,110,104,36,'#0c0e1c'); px(c,192,114,96,28,'#182448');
    c.fillStyle='#7fb4ff'; c.font='bold 10px monospace'; c.textAlign='center';
    c.fillText(finale?'★ FINALE ★':'GRAND PRIX',240,131);
    px(c,0,150,480,4,'#05060d');
  }
  if(finale){
    /* gran serata: coni di luce e festoni */
    c.save(); c.globalAlpha=0.10; c.fillStyle='#ffd84d';
    c.beginPath(); c.moveTo(80,0); c.lineTo(30,150); c.lineTo(150,150); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(400,0); c.lineTo(330,150); c.lineTo(450,150); c.closePath(); c.fill();
    c.restore();
    for(let i=0;i<12;i++) px(c,10+i*40,3,10,6,i%3===0?'#e2453d':i%3===1?'#ffd84d':'#39d672');
  }
}
