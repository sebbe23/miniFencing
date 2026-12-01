/* ============================================================
   === RENDER: assalto + scene statiche (titolo, hub, podio) ===
   ============================================================ */
import { BALANCE, clamp } from './balance.js';
import { WEAPONS } from './data.js';
import { G, archUnlocked } from './state.js';
import { px, drawFencer, fnt, h2 } from './sprites.js';
import { playerPal, currentTitle } from './customize.js';
import { drawBoutBG, boutThemeId, boutFinale, crowd } from './themes.js';
import { mutLine } from './mutators.js';
import { t } from './i18n/index.js';
import { clockLbl } from './combat.js';

let ctx=null;
function boutCtx(){ return ctx||(ctx=document.getElementById('cv').getContext('2d')); }
export function posToX(p){ const P=(G.bout&&G.bout.piste)||BALANCE.PISTE; return 40+p*(400/(P-1)); }
function poseFor(act,phase,t,missed){
  if(phase==='wind') return act==='SF'||act==='SB'?'step':act==='BR'?'breathe':'guard';
  switch(act){
    case 'AT': return missed?'lunge':'lunge';
    case 'FA': return t<0.5?'feint':'lunge';
    case 'PR': return 'parry'; case 'CT': return 'ct'; case 'PF': return 'blade';
    case 'RM': return 'remise'; case 'SF': case 'SB': return 'step';
    case 'BR': return 'breathe'; default: return 'guard';
  }
}
export function renderBout(now){
  const b=G.bout; if(!b)return;
  const ctx=boutCtx();
  ctx.clearRect(0,0,480,270);
  // shake dello schermo sul colpo a segno (derivato da b.anim, zero stato extra)
  let shX=0,shY=0,animT=0;
  if(b.anim&&b.anim.type==='clash'){
    animT=clamp((now-b.anim.t0)/b.anim.dur,0,1);
    if(b.anim.ev&&(b.anim.ev.touch[0]||b.anim.ev.touch[1])&&animT>0.55&&animT<0.85){
      const k=(0.85-animT)/0.3; shX=Math.sin(now/16)*3*k; shY=Math.cos(now/21)*2*k;
    }
  }
  // posizioni da disegnare: nel tempo risolto i tiratori scivolano da dove erano
  // a dove avviene l'azione (b.pos è già tornato in guardia dopo una stoccata)
  let ap=b.pos;
  if(b.anim&&b.anim.type==='clash'&&b.anim.from&&b.anim.to){
    const k=clamp(animT/0.35,0,1), e=k*k*(3-2*k);
    ap=[0,1].map(i=>b.anim.from[i]+(b.anim.to[i]-b.anim.from[i])*e);
  }
  ctx.save(); ctx.translate(shX,shY);
  // sfondo: ambiente del circuito (palestra/palazzetto/arena, variante finale)
  drawBoutBG(ctx, boutThemeId(), boutFinale(), now);
  // apparecchio di segnalazione
  px(ctx,150,8,180,46,'#0c0e1c'); px(ctx,150,8,180,3,'#3a4066');
  // lampade
  px(ctx,160,16,42,22, b.lamps[0]==='hit'?'#e2453d':'#3a1715');
  px(ctx,278,16,42,22, b.lamps[1]==='hit'?'#39d672':'#13301f');
  px(ctx,208,20,12,8,  b.lamps[0]==='off'?'#f4f1e6':'#2a2a33');  // bianche (fuori bersaglio)
  px(ctx,260,20,12,8,  b.lamps[1]==='off'?'#f4f1e6':'#2a2a33');
  // alone pulsante sulle lampade accese
  if(b.lamps[0]==='hit'||b.lamps[1]==='hit'){
    ctx.save(); ctx.globalAlpha=0.16+0.12*Math.sin(now/90);
    if(b.lamps[0]==='hit'){ ctx.fillStyle='#e2453d'; ctx.fillRect(156,12,50,30); }
    if(b.lamps[1]==='hit'){ ctx.fillStyle='#39d672'; ctx.fillRect(274,12,50,30); }
    ctx.restore();
  }
  // punteggio (con pop sulla stoccata appena messa)
  const pop=(b.anim&&b.anim.type==='clash'&&b.anim.ev&&animT>0.55)?Math.max(0,8*(1-(animT-0.55)/0.45)):0;
  ctx.fillStyle='#ece5d3'; ctx.textAlign='center';
  ctx.font=fnt(Math.round(25+(pop&&b.anim.ev.touch[0]?pop:0))); ctx.fillText(b.score[0],230,34);
  ctx.font=fnt(Math.round(25+(pop&&b.anim.ev.touch[1]?pop:0))); ctx.fillText(b.score[1],250,34);
  ctx.font=fnt(12); ctx.fillStyle='#9aa0c0';
  ctx.fillText(t('bout.touchesLbl',{w:WEAPONS[b.weapon].label.toUpperCase(),n:b.touches})+(b.clock!=null&&!b.lesson?' · '+clockLbl(b.clock):''),240,50);
  // minuto supplementare: priorità sorteggiata sopra il tiratore che la detiene
  if(b.overtime&&b.lotPrio!=null){
    ctx.fillStyle='#ffd84d'; ctx.font=fnt(11); ctx.textAlign='center';
    ctx.fillText(t('bout.prioLot'),posToX(b.pos[b.lotPrio]),140);
  }
  // match point lampeggiante
  if(b.phase!=='intro'&&(b.score[0]===b.touches-1||b.score[1]===b.touches-1)&&(now/500|0)%2){
    ctx.fillStyle='#ffd84d'; ctx.font=fnt(14); ctx.textAlign='center';
    ctx.fillText(t('bout.matchpoint'),240,64);
  }
  // regole speciali attive (mutatori)
  if(b.muts&&b.muts.length){
    ctx.fillStyle='#b07fe8'; ctx.font=fnt(12); ctx.textAlign='center';
    ctx.fillText(mutLine(b.muts),240,78);
  }
  // nomi
  ctx.font=fnt(14); ctx.fillStyle='#ece5d3';
  ctx.textAlign='left'; ctx.fillText(G.name.toUpperCase(),14,20);
  const myTitle=currentTitle();
  if(myTitle){ ctx.font=fnt(12); ctx.fillStyle='#d9a441'; ctx.fillText('«'+myTitle+'»',14,32); ctx.font=fnt(14); ctx.fillStyle='#ece5d3'; }
  ctx.textAlign='right'; ctx.fillText(b.opp.nome.toUpperCase(),466,20);
  ctx.font=fnt(12); ctx.fillStyle='#9aa0c0';
  ctx.textAlign='right'; ctx.fillText(b.arch.nome,466,32);
  // pressione avversario (mini barra)
  px(ctx,386,38,80,6,'#0e1020'); px(ctx,386,38,80*b.pressure[1]/100,6,'#d9a441');
  // pedana con doghe a due toni
  const py=224;
  px(ctx,30,py,420,14,'#3c3f55'); px(ctx,30,py,420,2,'#565a78');
  for(let i=0;i<28;i++) px(ctx,30+i*15,py+3,14,10, h2(i,0)>0.5?'#393c52':'#40435a');
  const PP=b.piste||BALANCE.PISTE, SP=b.startPos||BALANCE.START_POS;
  for(let i=0;i<PP;i++){ px(ctx,posToX(i)-1,py+2,2,10, i===0||i===PP-1?'#e2453d': (i===SP[0]||i===SP[1])?'#d9a441': i<=1||i>=PP-2?'#8f4a3a':'#2c2f45'); }
  px(ctx,posToX((PP-1)/2)-1,py-2,2,18,'#9aa0c0'); // linea di centro
  // tell dell'avversario in fase di scelta
  let oppDx=0, oppCr=0, oppWag=0;
  if(b.phase==='choose'&&b.tellOn){
    const tt=(now/1000)%1.4;
    if(tt<0.35){
      if(b.tellType==='twitch') oppDx=-Math.sin(tt/0.35*Math.PI)*5;
      if(b.tellType==='crouch') oppCr=Math.sin(tt/0.35*Math.PI)*4;
      if(b.tellType==='waggle') oppWag=tt;
    }
    if(archUnlocked(b.arch.id)&&tt<0.35){
      ctx.save(); ctx.strokeStyle='#ffd84d'; ctx.lineWidth=2; ctx.setLineDash([4,3]);
      ctx.strokeRect(posToX(b.pos[1])-26,py-64,52,64); ctx.restore();
      ctx.fillStyle='#ffd84d'; ctx.font=fnt(12); ctx.textAlign='center';
      ctx.fillText(t('bout.tell'),posToX(b.pos[1]),py-68);
    }
  }
  // priorità
  if(b.conv&&b.prio!==null){
    const x=posToX(ap[b.prio]);
    ctx.fillStyle=(now/300|0)%2?'#d9a441':'#ffd84d';
    ctx.beginPath(); ctx.moveTo(x-6,py-72); ctx.lineTo(x+6,py-72); ctx.lineTo(x,py-64); ctx.fill();
    ctx.font=fnt(11); ctx.textAlign='center'; ctx.fillText(t('bout.prio'),x,py-76);
  }
  // schermidori
  const myPal=playerPal();
  let pose0='guard',pose1='guard',t0=0,x0=posToX(ap[0]),x1=posToX(ap[1])+oppDx;
  if(b.anim){
    const t=clamp((now-b.anim.t0)/b.anim.dur,0,1);
    if(b.anim.type==='salute'){ pose0=pose1='salute'; }
    else if(b.anim.type==='clash'){
      const ph=t<0.25?'wind':'act';
      pose0=poseFor(b.anim.aL,ph,t); pose1=poseFor(b.anim.aR,ph,t);
      if(t>0.55){ const offV=b.weapon!=='sciabola';   // in sciabola il fuori bersaglio non si accende
        if(b.anim.ev.touch[1]||(offV&&b.anim.ev.off[1]))pose1='hit'; if(b.anim.ev.touch[0]||(offV&&b.anim.ev.off[0]))pose0='hit'; }
      t0=t;
      const push=Math.sin(Math.min(t,0.6)/0.6*Math.PI)*8;
      if(['AT','FA','RM'].includes(b.anim.aL)) x0+=push;
      if(['AT','FA','RM'].includes(b.anim.aR)) x1-=push;
    }
  } else if(b.phase==='choose'&&b.tellType==='waggle'&&oppWag>0){ pose1='feint'; t0=now/1000; }
  // ombre di contatto: ancorano i tiratori alla pedana
  ctx.save(); ctx.globalAlpha=0.35;
  px(ctx,x0-16,py+11,32,3,'#05060d'); px(ctx,x1-16,py+11,32,3,'#05060d');
  ctx.restore();
  drawFencer(ctx,x0,py+2,1,myPal,pose0,t0||now/1000);
  if(oppCr) pose1='ct'; // tell dell'Attendista: si abbassa sulla guardia
  drawFencer(ctx,x1,py+2,-1,b.opp.pal,pose1,(t0||now/1000),null);
  // scintille sul colpo (semi deterministici da b.anim.t0: stabili tra i frame)
  if(b.anim&&b.anim.type==='clash'&&b.anim.ev&&animT>0.55){
    for(let s=0;s<2;s++){
      if(!(b.anim.ev.touch[s]||(b.anim.ev.off[s]&&b.weapon!=='sciabola'))) continue;
      const hitX=posToX(ap[1-s])+(s===0?-6:6), hitY=py-32, tt=(animT-0.55)/0.45;
      for(let i=0;i<8;i++){
        const seed=Math.abs(Math.sin(b.anim.t0+i*7.31+s*3.7));
        const ang=seed*Math.PI*2, sp=14+seed*36;
        px(ctx,hitX+Math.cos(ang)*sp*tt,hitY+Math.sin(ang)*sp*tt-14*tt*tt,2,2,
           b.anim.ev.off[s]&&!b.anim.ev.touch[s]?'#f4f1e6':i%2?'#ffd84d':'#ffb37f');
      }
    }
  }
  // cartello di gran serata durante il saluto
  if(b.anim&&b.anim.type==='salute'&&boutFinale()){
    ctx.fillStyle='rgba(12,14,28,0.8)'; ctx.fillRect(150,84,180,44);
    ctx.strokeStyle='#d9a441'; ctx.lineWidth=3; ctx.strokeRect(150,84,180,44);
    ctx.fillStyle='#ffd84d'; ctx.font=fnt(21); ctx.textAlign='center';
    ctx.fillText(t(b.opp.arch==='cam'?'bout.granFinale':'bout.finale'),240,112);
  }
  ctx.restore();
}

/* ============================================================
   === SCENE statiche: titolo, hub, podio ===
   ============================================================ */
export function drawTitle(){
  const c=document.getElementById('cvTitle').getContext('2d');
  const P1={suit:'#e8e4d8',trim:'#7fb4ff',mask:'#d8d4c4'}, P2={suit:'#b8403a',trim:'#e8a13c',mask:'#d8d4c4'};
  c.fillStyle='#14162b'; c.fillRect(0,0,480,180);
  for(let i=0;i<480;i+=8)for(let j=0;j<64;j+=8) if(h2(i,j)<0.04)px(c,i,j,2,2,'#262b48');
  // coni di luce sui duellanti
  c.save(); c.globalAlpha=0.08; c.fillStyle='#ffd84d';
  c.beginPath(); c.moveTo(150,0); c.lineTo(108,152); c.lineTo(192,152); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(300,0); c.lineTo(258,152); c.lineTo(342,152); c.closePath(); c.fill();
  c.restore();
  // apparecchio con alone neon sulle lampade
  px(c,200,88,46,18,'#0c0e1c');
  c.save(); c.globalAlpha=0.22;
  px(c,201,89,21,15,'#e2453d'); px(c,224,89,21,15,'#39d672');
  c.restore();
  px(c,204,92,16,10,'#e2453d'); px(c,226,92,16,10,'#13301f');
  // pedana
  px(c,20,150,440,10,'#3c3f55'); px(c,20,150,440,2,'#565a78');
  // riflesso sul pavimento (drawFencer è pura: ridisegno specchiato e clippato)
  c.save(); c.beginPath(); c.rect(0,160,480,20); c.clip();
  c.globalAlpha=0.12; c.translate(0,304); c.scale(1,-1);
  drawFencer(c,150,152,1,P1,'lunge',1);
  drawFencer(c,300,152,-1,P2,'parry',0);
  c.restore();
  drawFencer(c,150,152,1,P1,'lunge',1);
  drawFencer(c,300,152,-1,P2,'parry',0);
}
export function drawHub(){
  const c=document.getElementById('cvHub').getContext('2d');
  c.fillStyle='#1c1a2e'; c.fillRect(0,0,480,170);
  // pulviscolo statico (one-shot: niente elementi animati qui)
  for(let i=0;i<40;i++) if(h2(i,9)<0.5) px(c,h2(i,1)*470,6+h2(i,5)*95,1,1,'#3a4066');
  // parquet
  for(let y=120;y<170;y+=10)for(let x=(y/10%2)*20-20;x<480;x+=40)px(c,x,y,38,8,(x/40+y/10)%2?'#4a3a28':'#403222');
  // finestra con luna
  px(c,40,20,70,70,'#0e1430'); px(c,40,20,70,4,'#3a4066'); px(c,40,86,70,4,'#3a4066'); px(c,72,20,4,70,'#3a4066');
  px(c,86,32,14,14,'#e8e4c8');
  // lampade a muro con pozza di luce calda
  for(const lx of [150,330]){
    px(c,lx,26,10,5,'#8f6e2e'); px(c,lx+2,31,6,4,'#e8e4c8');
    c.save(); c.globalAlpha=0.07; c.fillStyle='#e8e4c8';
    c.beginPath(); c.moveTo(lx+5,34); c.lineTo(lx-14,122); c.lineTo(lx+24,122); c.closePath(); c.fill();
    c.restore();
  }
  // stendardo col titolo onorifico del tiratore
  const honor=currentTitle();
  if(honor){
    px(c,150,4,180,17,'#3a2a52'); px(c,150,4,180,2,'#0e1020'); px(c,150,19,180,2,'#0e1020');
    c.fillStyle='#ffd84d'; c.font=fnt(11); c.textAlign='center'; c.fillText('«'+honor+'»',240,16);
    c.textAlign='left';
  }
  // rastrelliera armi
  px(c,180,30,120,70,'#2c2438');
  for(let i=0;i<4;i++){ c.save(); c.translate(196+i*26,40); c.rotate(0.06);
    px(c,0,0,3,52,'#cfd2e2'); px(c,-4,50,11,6,'#8a8da0'); c.restore(); }
  // mensola trofei
  px(c,350,36,100,6,'#4a3a28');
  for(let i=0;i<Math.min(4,G.titles);i++){ px(c,358+i*24,18,12,18,'#d9a441'); px(c,356+i*24,34,16,3,'#8f6e2e'); }
  if(!G.titles){ c.fillStyle='#565a78'; c.font=fnt(12); c.fillText(t('hub.shelfEmpty'),358,30); }
  // il maestro in fondo
  drawFencer(c,430,124,-1,{suit:'#5a4632',trim:'#d9a441',mask:'#d8d4c4'},'guard',0);
}
export function drawPodium(){
  const now=performance.now();
  const c=document.getElementById('cvWin').getContext('2d');
  c.fillStyle='#14162b'; c.fillRect(0,0,480,200);
  // folla in alto con flash dei fotografi
  crowd(c,2,20,now,true,0.7,['#262b48','#3a4066','#4a3a58','#33364c'],0.9);
  for(let i=0;i<20;i++) if(h2(i,(now/200)|0)>0.93) px(c,h2(i,7)*470,4+h2(i,3)*16,3,3,'#f4f1e6');
  // coriandoli deterministici in caduta (niente sfarfallio da rnd)
  const CC=['#d9a441','#e2453d','#39d672','#7fb4ff'];
  for(let i=0;i<60;i++){
    const x=h2(i,0)*474, y=24+((h2(i,1)*110+now/40)%110);
    px(c,x,y,3,3,CC[i%4]);
  }
  px(c,180,130,120,60,'#3c3f55'); px(c,60,155,120,35,'#33364c'); px(c,300,165,120,25,'#33364c');
  px(c,180,130,120,3,'#565a78'); px(c,60,155,120,3,'#4a4f66'); px(c,300,165,120,3,'#4a4f66');
  c.fillStyle='#d9a441'; c.font=fnt(19); c.textAlign='center';
  c.fillText('1',240,150); c.fillStyle='#9aa0c0'; c.fillText('2',120,172); c.fillText('3',360,182);
  drawFencer(c,240,132,1,playerPal(),'win',now/1000);
  const o=G.bracket?G.bracket.opps:[];
  if(o[2])drawFencer(c,120,157,1,o[2].pal,'guard',0);
  if(o[1])drawFencer(c,360,167,-1,o[1].pal,'breathe',0.5);
}
