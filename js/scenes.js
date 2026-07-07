/* ============================================================
   === RENDER: assalto + scene statiche (titolo, hub, podio) ===
   ============================================================ */
import { BALANCE, rnd, clamp, pick } from './balance.js';
import { WEAPONS } from './data.js';
import { G, archUnlocked } from './state.js';
import { px, drawFencer } from './sprites.js';
import { playerPal, currentTitle } from './customize.js';
import { drawBoutBG, boutThemeId, boutFinale } from './themes.js';

let ctx=null;
function boutCtx(){ return ctx||(ctx=document.getElementById('cv').getContext('2d')); }
export function posToX(p){ return 40+p*(400/(BALANCE.PISTE-1)); }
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
  ctx.font='bold '+Math.round(22+(pop&&b.anim.ev.touch[0]?pop:0))+'px monospace'; ctx.fillText(b.score[0],230,34);
  ctx.font='bold '+Math.round(22+(pop&&b.anim.ev.touch[1]?pop:0))+'px monospace'; ctx.fillText(b.score[1],250,34);
  ctx.font='bold 9px monospace'; ctx.fillStyle='#9aa0c0';
  ctx.fillText(WEAPONS[b.weapon].label.toUpperCase()+' · '+b.touches+' STOCCATE',240,50);
  // match point lampeggiante
  if(b.phase!=='intro'&&(b.score[0]===b.touches-1||b.score[1]===b.touches-1)&&(now/500|0)%2){
    ctx.fillStyle='#ffd84d'; ctx.font='bold 11px monospace'; ctx.textAlign='center';
    ctx.fillText('● MATCH POINT ●',240,64);
  }
  // nomi
  ctx.font='bold 11px monospace'; ctx.fillStyle='#ece5d3';
  ctx.textAlign='left'; ctx.fillText(G.name.toUpperCase(),14,20);
  const myTitle=currentTitle();
  if(myTitle){ ctx.font='9px monospace'; ctx.fillStyle='#d9a441'; ctx.fillText('«'+myTitle+'»',14,32); ctx.font='bold 11px monospace'; ctx.fillStyle='#ece5d3'; }
  ctx.textAlign='right'; ctx.fillText(b.opp.nome.toUpperCase(),466,20);
  ctx.font='9px monospace'; ctx.fillStyle='#9aa0c0';
  ctx.textAlign='right'; ctx.fillText(b.arch.nome,466,32);
  // pressione avversario (mini barra)
  px(ctx,386,38,80,6,'#0e1020'); px(ctx,386,38,80*b.pressure[1]/100,6,'#d9a441');
  // pedana
  const py=224;
  px(ctx,30,py,420,14,'#3c3f55'); px(ctx,30,py,420,2,'#565a78');
  for(let i=0;i<BALANCE.PISTE;i++){ px(ctx,posToX(i)-1,py+2,2,10, i===0||i===BALANCE.PISTE-1?'#e2453d': (i===4||i===9)?'#d9a441': i<=1||i>=BALANCE.PISTE-2?'#8f4a3a':'#2c2f45'); }
  px(ctx,posToX(6.5)-1,py-2,2,18,'#9aa0c0'); // linea di centro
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
      ctx.strokeRect(posToX(b.pos[1])-22,py-58,44,58); ctx.restore();
      ctx.fillStyle='#ffd84d'; ctx.font='bold 9px monospace'; ctx.textAlign='center';
      ctx.fillText('TELL!',posToX(b.pos[1]),py-62);
    }
  }
  // priorità
  if(b.conv&&b.prio!==null){
    const x=posToX(b.pos[b.prio]);
    ctx.fillStyle=(now/300|0)%2?'#d9a441':'#ffd84d';
    ctx.beginPath(); ctx.moveTo(x-6,py-66); ctx.lineTo(x+6,py-66); ctx.lineTo(x,py-58); ctx.fill();
    ctx.font='bold 8px monospace'; ctx.textAlign='center'; ctx.fillText('PRIORITÀ',x,py-70);
  }
  // schermidori
  const myPal=playerPal();
  let pose0='guard',pose1='guard',t0=0,x0=posToX(b.pos[0]),x1=posToX(b.pos[1])+oppDx;
  if(b.anim){
    const t=clamp((now-b.anim.t0)/b.anim.dur,0,1);
    if(b.anim.type==='salute'){ pose0=pose1='salute'; }
    else if(b.anim.type==='clash'){
      const ph=t<0.25?'wind':'act';
      pose0=poseFor(b.anim.aL,ph,t); pose1=poseFor(b.anim.aR,ph,t);
      if(t>0.55){ if(b.anim.ev.touch[1]||b.anim.ev.off[1])pose1='hit'; if(b.anim.ev.touch[0]||b.anim.ev.off[0])pose0='hit'; }
      t0=t;
      const push=Math.sin(Math.min(t,0.6)/0.6*Math.PI)*8;
      if(['AT','FA','RM'].includes(b.anim.aL)) x0+=push;
      if(['AT','FA','RM'].includes(b.anim.aR)) x1-=push;
    }
  } else if(b.phase==='choose'&&b.tellType==='waggle'&&oppWag>0){ pose1='feint'; t0=now/1000; }
  drawFencer(ctx,x0,py+2,1,myPal,pose0,t0||now/1000);
  if(oppCr) pose1='ct'; // tell dell'Attendista: si abbassa sulla guardia
  drawFencer(ctx,x1,py+2,-1,b.opp.pal,pose1,(t0||now/1000),null);
  // scintille sul colpo (semi deterministici da b.anim.t0: stabili tra i frame)
  if(b.anim&&b.anim.type==='clash'&&b.anim.ev&&animT>0.55){
    for(let s=0;s<2;s++){
      if(!(b.anim.ev.touch[s]||b.anim.ev.off[s])) continue;
      const hitX=posToX(b.pos[1-s])+(s===0?-6:6), hitY=py-32, tt=(animT-0.55)/0.45;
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
    ctx.fillStyle='#ffd84d'; ctx.font='bold 18px monospace'; ctx.textAlign='center';
    ctx.fillText(b.opp.arch==='cam'?'GRAN FINALE':'FINALE',240,112);
  }
  ctx.restore();
}

/* ============================================================
   === SCENE statiche: titolo, hub, podio ===
   ============================================================ */
export function drawTitle(){
  const c=document.getElementById('cvTitle').getContext('2d');
  c.fillStyle='#14162b'; c.fillRect(0,0,480,180);
  for(let i=0;i<480;i+=8)for(let j=0;j<60;j+=8) if(rnd()<0.04)px(c,i,j,2,2,'#262b48');
  px(c,20,150,440,10,'#3c3f55'); px(c,20,150,440,2,'#565a78');
  drawFencer(c,150,152,1,{suit:'#e8e4d8',trim:'#7fb4ff',mask:'#d8d4c4'},'lunge',1);
  drawFencer(c,300,152,-1,{suit:'#b8403a',trim:'#e8a13c',mask:'#d8d4c4'},'parry',0);
  px(c,200,96,46,18,'#0c0e1c'); px(c,204,100,16,10,'#e2453d'); px(c,226,100,16,10,'#13301f');
}
export function drawHub(){
  const c=document.getElementById('cvHub').getContext('2d');
  c.fillStyle='#1c1a2e'; c.fillRect(0,0,480,170);
  // parquet
  for(let y=120;y<170;y+=10)for(let x=(y/10%2)*20-20;x<480;x+=40)px(c,x,y,38,8,(x/40+y/10)%2?'#4a3a28':'#403222');
  // finestra con luna
  px(c,40,20,70,70,'#0e1430'); px(c,40,20,70,4,'#3a4066'); px(c,40,86,70,4,'#3a4066'); px(c,72,20,4,70,'#3a4066');
  px(c,86,32,14,14,'#e8e4c8');
  // rastrelliera armi
  px(c,180,30,120,70,'#2c2438');
  for(let i=0;i<4;i++){ c.save(); c.translate(196+i*26,40); c.rotate(0.06);
    px(c,0,0,3,52,'#cfd2e2'); px(c,-4,50,11,6,'#8a8da0'); c.restore(); }
  // mensola trofei
  px(c,350,36,100,6,'#4a3a28');
  for(let i=0;i<Math.min(4,G.titles);i++){ px(c,358+i*24,18,12,18,'#d9a441'); px(c,356+i*24,34,16,3,'#8f6e2e'); }
  if(!G.titles){ c.fillStyle='#565a78'; c.font='9px monospace'; c.fillText('(mensola vuota)',358,30); }
  // il maestro in fondo
  drawFencer(c,430,124,-1,{suit:'#5a4632',trim:'#d9a441',mask:'#d8d4c4'},'guard',0);
}
export function drawPodium(){
  const c=document.getElementById('cvWin').getContext('2d');
  c.fillStyle='#14162b'; c.fillRect(0,0,480,200);
  for(let i=0;i<60;i++)px(c,rnd()*480,rnd()*90,3,3,pick(['#d9a441','#e2453d','#39d672','#7fb4ff']));
  px(c,180,130,120,60,'#3c3f55'); px(c,60,155,120,35,'#33364c'); px(c,300,165,120,25,'#33364c');
  c.fillStyle='#d9a441'; c.font='bold 16px monospace'; c.textAlign='center';
  c.fillText('1',240,150); c.fillStyle='#9aa0c0'; c.fillText('2',120,172); c.fillText('3',360,182);
  drawFencer(c,240,132,1,playerPal(),'win',performance.now()/1000);
  const o=G.bracket?G.bracket.opps:[];
  if(o[2])drawFencer(c,120,157,1,o[2].pal,'guard',0);
  if(o[1])drawFencer(c,360,167,-1,o[1].pal,'breathe',0.5);
}
