/* ============================================================
   === UI: schermate, refresh, DOM dinamico ===
   ============================================================ */
import { BALANCE, reachKind } from './balance.js';
import { ACTS, ACT_INFO, WEAPONS } from './data.js';
import { ARCH } from './archetypes.js';
import { G, archUnlocked } from './state.js';
import { CIRCUITS, currentCircuit, roundName, newBracket, careerNodes } from './career.js';
import { PERKS, sogliaOf, gradoOf, nodesOwned, NODES_TOTAL } from './perks.js';
import { openSchool } from './school.js';
import { drawBust, fnt } from './sprites.js';
import { drawHub, drawPodium, lowres, stage, drawScreen, setSceneData } from './scenes.js';
import { drawHero, silLook } from './pixel.js';
import { validActs, distLbl, distOf } from './combat.js';
import { t } from './i18n/index.js';
import { readSave, loadGame, saveGame } from './save.js';
import { music } from './audio.js';
import { useStream } from './rng.js';
import { openSparring } from './sparring.js';
import { playerPal, currentTitle } from './customize.js';
import { boutMusicName } from './themes.js';
import { achievementView, sweepSilent, achCount, ACH_TOTAL, ACH_CATS } from './achievements.js';
import { weeklyObjectives } from './weekly.js';
import { saveMeta } from './meta.js';
import { dailyDone, dailyLabel } from './daily.js';
import { openEndless, endlessUnlocked } from './endless.js';
import { openSeason } from './season.js';
import { emit } from './events.js';

export function show(id){
  document.querySelectorAll('.hubOverlay').forEach(o=>o.hidden=true);
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('on'));
  document.getElementById(id).classList.add('on');
  G.screen=id;
  drawScreen(id);   // la scena in alto si dipinge subito, poi respira col loop
  if(!G.bout) useStream('gen');   // fuori dall'assalto (anche dopo un abbandono) si torna allo stream generico
  document.body.dataset.circuit=G.elite?'elite':String(Math.min(G.circuit,2)); // accento colore per circuito
  music(id==='scrBout'?boutMusicName():(G.bout&&id==='scrGloss')?null:id==='scrWin'?'win':'hub');
}
/* --- modale di conferma (sostituisce confirm() nativo) --- */
export function askConfirm(txt,onYes,onNo){
  const wrap=document.getElementById('modalWrap');
  document.getElementById('modalTxt').textContent=txt;
  wrap.hidden=false;
  document.getElementById('modalYes').onclick=()=>{ wrap.hidden=true; onYes(); };
  document.getElementById('modalNo').onclick=()=>{ wrap.hidden=true; if(onNo)onNo(); };
}
/* --- schermata titolo: carriere salvate --- */
export function refreshTitle(){
  const list=document.getElementById('saveList'); list.innerHTML='';
  let any=false;
  for(const w of Object.keys(WEAPONS)){
    const s=readSave(w); if(!s) continue;
    any=true;
    const btn=document.createElement('button');
    btn.innerHTML=t('title.continue',{name:s.name,weapon:WEAPONS[w].label,
      circuit:CIRCUITS[Math.min(s.circuit||0,CIRCUITS.length-1)].nome,wins:s.wins,losses:s.losses,titles:s.titles});
    btn.onclick=()=>{ if(loadGame(w)){ sweepSilent(); show('scrHub'); refreshHub(); } };
    list.appendChild(btn);
  }
  list.style.display=any?'flex':'none';
}
export function setVerdict(t){ document.getElementById('verdictTxt').textContent=t; }
/* minuto di pausa: consiglio del maestro e recupero, nel pannello sotto la pressione fino al tempo dopo */
export function showPause(pz){
  const p=document.getElementById('scoutPanel'), K=BALANCE.PAUSE;
  p.innerHTML='';
  const h=document.createElement('b'); h.style.color='var(--yellow)'; h.textContent=t('pause.title',{s:pz.score.join('–')});
  const q=document.createElement('div'); q.textContent=pz.tip;
  const fx=document.createElement('div'); fx.className='small'; fx.textContent=t('pause.fx',{p:K.press,b:K.breathe,e:K.energy});
  p.append(h,q,fx); p.dataset.pause='1'; p.hidden=false;
}

/* --- toast: notifiche transitorie (trofei, settimanali) --- */
export function toast(txt){
  const box=document.getElementById('toastBox'); if(!box) return;
  const el=document.createElement('div'); el.className='toastItem'; el.innerHTML=txt;
  box.appendChild(el);
  setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(),400); },3000);
  while(box.children.length>3) box.firstChild.remove();
}

/* ============ TROFEI: achievement + obiettivi settimanali ============ */
export function openTrophies(){
  sweepSilent();   // marca in silenzio i traguardi già raggiunti (nessun premio retroattivo)
  const objs=weeklyObjectives();
  let html='<div class="card"><h3>'+t('trophies.weekly')+'</h3>';
  for(const o of objs){
    const p=Math.round(o.progress/o.target*100);
    html+='<div class="wkobj'+(o.done?' done':'')+'"><div class="small">'+(o.done?'✓ ':'')+o.label+
      ' <span style="color:var(--dim)">('+o.progress+'/'+o.target+')</span></div>'+
      '<div class="bar"><i style="width:'+p+'%"></i></div></div>';
  }
  html+='<div class="small" style="margin-top:6px;color:var(--dim)">'+t('trophies.weeklyNote')+'</div></div>';
  // achievement per categoria
  html+='<div class="small" style="margin:8px 0;color:var(--brass)">'+t('trophies.count',{n:achCount(),tot:ACH_TOTAL})+
    ' · '+t('trophies.gems',{g:G.meta.gems||0})+'</div>';
  const rows=achievementView();
  for(const cat of ACH_CATS){
    html+='<h3 style="margin-top:8px">'+t('achcat.'+cat)+'</h3>';
    for(const r of rows.filter(x=>x.cat===cat)){
      html+='<div class="achrow'+(r.done?' done':'')+'"><span class="achico">'+(r.done||r.tier?r.ico:'🔒')+'</span>'+
        '<span class="achbody"><b>'+r.name+' '+r.tier+'</b><br><span class="small">'+r.desc+
        (r.progress&&!r.done?' <span style="color:var(--dim)">('+r.progress.cur+'/'+r.progress.max+')</span>':'')+'</span></span></div>';
    }
  }
  document.getElementById('trophyBody').innerHTML=html;
  show('scrTrophies');
}

/* pannello scouting in pedana: abitudini già osservate (dal taccuino, G.archive) */
export function renderScout(){
  const p=document.getElementById('scoutPanel'), b=G.bout;
  if(!b||b.lesson){ p.hidden=true; return; }
  const id=b.arch.id, rec=G.archive[id];
  let html='<b style="color:var(--brass)">📓 '+b.arch.nome+'</b><br>';
  if(b.h) html+='<span class="small">'+t('scout.height',{cm:b.h[1],k:t('reach.'+reachKind(b.h[1])),me:b.h[0]})+'</span><br>';
  if(rec&&archUnlocked(id)){
    const tot=Object.values(rec.counts).reduce((s,v)=>s+v,0)||1;
    const top=Object.entries(rec.counts).sort((x,y)=>y[1]-x[1]).slice(0,3);
    html+=top.map(([a,n])=>'<span class="small">'+ACT_INFO[a].n+' — '+Math.round(n/tot*100)+'%</span>').join('<br>');
    html+='<br><span class="small" style="color:var(--yellow)">⚡ '+b.arch.debole+'</span>';
  } else {
    html+='<span class="small">'+t('scout.obs',{n:rec?rec.obs:0,tot:BALANCE.ARCHIVE_UNLOCK})+'</span>';
  }
  p.innerHTML=html; p.hidden=false;
}
export function refreshBoutUI(){
  const b=G.bout; if(!b)return;
  document.getElementById('btnScout').style.display=b.lesson?'none':'';
  const d=distOf(0,b), dO=distOf(1,b);   // misure personali: con stature diverse possono non coincidere
  document.getElementById('distLbl').textContent= d===dO ? t('bout.dist',{d:distLbl(d).toUpperCase(),n:d,pos:b.pos[0]})
    : t('bout.dist2',{a:distLbl(d).toUpperCase(),b:distLbl(dO).toUpperCase(),pos:b.pos[0]});
  // spada: «Al braccio» prende l'ottavo posto della pulsantiera, «Abbandona» sale nella barra in alto
  { const spada=b.weapon==='spada', q=document.getElementById('btnQuit'), ba=document.getElementById('aBA');
    ba.hidden=!spada;
    const top=document.getElementById('boutTop'), acts=document.getElementById('actions');
    if(spada&&q.parentElement!==top){ top.insertBefore(q,document.getElementById('timerWrap')); q.classList.add('topQuit'); }
    else if(!spada&&q.parentElement!==acts){ acts.appendChild(q); q.classList.remove('topQuit'); } }
  const valid=validActs(0), choosing=b.phase==='choose';
  for(const a of ACTS){ const id=ACT_INFO[a].btn; if(!id)continue;
    const el=document.getElementById(id);
    el.disabled=!choosing||!valid.has(a)||(b.lessonAllow&&!b.lessonAllow.includes(a));
    el.classList.toggle('hint', (a==='RM'&&b.missed[0]&&choosing&&valid.has(a))||(!!b.lessonAllow&&b.lessonAllow.includes(a)&&choosing));
  }
  document.getElementById('brLeft').textContent=b.breathe[0];
  document.getElementById('pressFill').style.width=b.pressure[0]+'%';
  document.getElementById('pressVal').textContent=Math.round(b.pressure[0]);
  document.getElementById('pressVal').style.color=b.pressure[0]>sogliaOf(0)?'var(--danger)':'var(--dim)';
  // energia della giornata di gara (solo tornei): sotto 50 stanco, sotto 25 stremato
  { const w=document.getElementById('enWrap'), v=document.getElementById('enVal'), F=BALANCE.FATIGUE;
    w.hidden=b.en==null; if(b.en!=null){ v.textContent=Math.round(b.en); v.style.color=b.en<F.low2?'var(--danger)':b.en<F.low1?'var(--yellow)':'var(--white)'; } }
}

export function refreshOpts(){
  document.getElementById('optSfx').classList.toggle('off',!G.options.sfx);
  document.getElementById('optMusic').classList.toggle('off',!G.options.music);
  document.getElementById('optVibra').classList.toggle('off',!G.options.vibra);
}
export function refreshHub(){
  const c=currentCircuit();
  document.getElementById('hubName').textContent=G.name+' · '+WEAPONS[G.weapon].label;
  const honor=currentTitle();
  document.getElementById('hubSub').textContent=t('hub.sub',{honor,elite:G.elite,circuit:c.nome,
    tourn:G.tourn+1,tot:c.tornei,wins:G.wins,losses:G.losses,titles:G.titles});
  document.getElementById('btnTorneoLbl').textContent=t(G.elite?'hub.careerElite':'hub.career');
  document.getElementById('hubPts').textContent=G.pts>0?'◆ '+G.pts:'';
  /* portafoglio in alto a destra: le due valute */
  document.getElementById('walletPts').textContent=G.pts;
  document.getElementById('walletGems').textContent=G.meta.gems||0;
  /* stato delle modalità dentro «A Voi!» */
  document.getElementById('avoiDailySub').textContent=dailyDone()?t('avoi.dailyDone'):dailyLabel();
  const endB=document.getElementById('btnEndless');
  if(endlessUnlocked()){
    endB.disabled=false;
    document.getElementById('avoiEndlessSub').textContent=t('avoi.endlessSub',{n:G.endless.streak,b:G.endless.best});
  } else {
    endB.disabled=true;
    document.getElementById('avoiEndlessSub').textContent=t('avoi.endlessLocked');
  }
  refreshOpts();
  drawHub();
}

/* ============ CARRIERA: mappa a nodi ============ */
export function openCareer(){
  document.getElementById('carTitle').textContent=t('career.title',{name:G.name});
  document.getElementById('carSub').textContent=(G.elite?t('career.subElite'):
    t('career.sub',{circuit:currentCircuit().nome,tourn:G.tourn+1,tot:currentCircuit().tornei}))+t('career.titles',{n:G.titles});
  const map=document.getElementById('carMap'); map.innerHTML='';
  const nodes=careerNodes().slice().reverse(); // internazionale in alto, regionale in basso
  let lastCircuit=null;
  for(const n of nodes){
    const label=n.elite?t('career.eliteGroup'):CIRCUITS[n.circuit].nome.toUpperCase();
    if(label!==lastCircuit){
      const h=document.createElement('div'); h.className='cgroup'; h.textContent=label;
      map.appendChild(h); lastCircuit=label;
    }
    const div=document.createElement('div');
    div.className='cnode '+n.state+(n.elite?' elite':'');
    const mark=n.state==='won'?'🥇':n.state==='current'?'▶':'🔒';
    const title=n.elite?t('career.nodeElite',{titoliElite:n.titoliElite}):t('career.node',{n:n.tourn+1});
    let info='';
    if(n.state==='locked'){
      info=n.elite?t('career.lockedElite'):t('career.locked',{n:n.incontri});
    } else {
      const names=n.pool.map(id=>archUnlocked(id)?ARCH[id].nome:t('career.unknownOpp'));
      info=names.join(' · ');
    }
    const tags=[];
    if(n.state!=='won'&&n.finale10) tags.push(t('career.tagFinale10'));
    if(n.rival&&!n.elite) tags.push(t('career.tagRivalFinal'));
    if(n.rival&&n.elite) tags.push(t('career.tagRivalSemi'));
    if(n.elite&&n.state!=='locked') tags.push(t('career.tagChampion'));
    div.innerHTML='<span class="cmark">'+mark+'</span><span class="cbody"><b>'+title+'</b>'+
      (n.state==='current'?' <span class="small" style="color:var(--brass)">'+t('career.tapHint')+'</span>':'')+
      '<br><span class="small">'+info+'</span>'+
      (tags.length?'<br><span class="small ctag">'+tags.join(' · ')+'</span>':'')+'</span>';
    if(n.state==='current') div.onclick=()=>n.elite?openSeason():openBracket();
    map.appendChild(div);
  }
  show('scrCareer');
  // porta in vista il nodo attivo
  const cur=map.querySelector('.cnode.current');
  if(cur) cur.scrollIntoView({block:'center'});
}

export function openBracket(){
  if(!G.bracket||G.bracket.round>=G.bracket.opps.length) newBracket();
  const br=G.bracket, c=currentCircuit(), tot=br.opps.length;
  document.getElementById('brkEyebrow').textContent=G.elite?t('brk.eyebrowElite'):c.nome;
  document.getElementById('brkTitle').textContent=t('brk.title',{n:G.tourn+1,tot:c.tornei,elite:G.elite});
  const list=document.getElementById('brkList'); list.innerHTML='';
  br.opps.forEach((o,i)=>{
    const div=document.createElement('div');
    div.className='match'+(i===br.round?' next':i<br.round?' won':'');
    div.innerHTML='<span>'+roundName(i,tot)+(o.rival?' · <b style="color:var(--yellow)">'+t('brk.rival')+'</b>':'')+(o.arch==='cam'?' · <b style="color:var(--brass)">'+t('brk.champion')+'</b>':'')+(o.touches?' · '+t('brk.touches',{n:o.touches}):'')+
      '<br><b style="color:var(--white)">'+G.name+'</b> vs <b>'+o.nome+'</b><br><span class="small">'+ARCH[o.arch].nome+'</span></span>'+
      '<span class="res">'+(i<br.round?br.results[i]+' ✓':i===br.round?'▶':'')+'</span>';
    list.appendChild(div);
  });
  { const e=Math.round(br.energy??BALANCE.FATIGUE.start), F=BALANCE.FATIGUE, row=document.createElement('div');
    row.className='small'; row.style.margin='0 0 6px';
    row.textContent=t('brk.energy',{e})+(e<F.low2?' · '+t('brk.energyLow2'):e<F.low1?' · '+t('brk.energyLow1'):'');
    list.prepend(row); }
  document.getElementById('btnFight').textContent=t(br.round===tot-1?'brk.fightFinal':'brk.fight');
  show('scrBracket');
}

/* ============ RIEPILOGO FINE ASSALTO ============ */
export function openSummary(sum){
  const an=a=>ACT_INFO[a].n;
  document.getElementById('sumTitle').textContent=t(sum.won?'sum.won':'sum.lost')+sum.score.join('–');
  let subTag='';
  if(sum.spar) subTag=' '+t('sum.sparTag')+(sum.sparReward?t('sum.sparReward'):'');
  else if(sum.daily) subTag=' · '+t('daily.tag')+(sum.dailyReward?t('daily.rewardTag',{n:sum.dailyReward.pts,g:sum.dailyReward.gems}):'');
  else if(sum.endless) subTag=' · '+t('endless.matchTag',{n:sum.n})+
    (sum.kind!=='norm'?' ('+t(sum.kind==='boss'?'endless.kindBoss':'endless.kindMini')+')':'')+
    (sum.won?'':' · '+t('endless.backTo',{n:sum.endlessBack||0}));
  else if(sum.season) subTag=' · '+t('season.tag',{delta:(sum.prDelta>=0?'+':'')+sum.prDelta})+
    (sum.won?t('sum.ptsTag',{n:BALANCE.LEVELUP_PTS}):'');
  else if(sum.won) subTag=t('sum.ptsTag',{n:BALANCE.LEVELUP_PTS});
  document.getElementById('sumSub').textContent=t('sum.vs',{name:sum.opp.nome,arch:ARCH[sum.opp.arch].nome})+subTag;
  const used={}, made={}, taken={}; let hes=0;
  for(const r of sum.log){
    used[r.aL]=(used[r.aL]||0)+1;
    if(r.aL==='HS') hes++;
    if(r.tL) made[r.aL]=(made[r.aL]||0)+1;
    if(r.tR) taken[r.aR]=(taken[r.aR]||0)+1;
  }
  const bar=(o,tot,col)=>Object.entries(o).sort((x,y)=>y[1]-x[1]).slice(0,3).map(([a,n])=>
    '<div class="small">'+an(a)+' — '+n+'</div><div class="bar"><i style="width:'+Math.round(n/tot*100)+'%'+(col?';background:'+col:'')+'"></i></div>').join('');
  const tempi=sum.log.length||1;
  let html='<h3>'+t('sum.yourActions',{n:tempi})+'</h3>'+bar(used,tempi);
  if(Object.keys(made).length) html+='<h3 style="margin-top:8px">'+t('sum.touchesMade')+'</h3>'+bar(made,Math.max(...Object.values(made)));
  if(Object.keys(taken).length) html+='<h3 style="margin-top:8px">'+t('sum.touchesTaken')+'</h3>'+bar(taken,Math.max(...Object.values(taken)),'var(--danger)');
  if(sum.energy!=null) html+='<div class="small" style="margin-top:8px">'+t('sum.energy',{e:sum.energy,n:sum.energyNext})+'</div>';
  document.getElementById('sumBody').innerHTML=html;
  // il commento del maestro
  let mtxt;
  const worst=Object.entries(taken).sort((x,y)=>y[1]-x[1])[0];
  if(hes>=2) mtxt=t('sum.mHesitate',{n:hes});
  else if(!sum.won&&worst) mtxt=t('sum.mWorst',{n:worst[1],act:an(worst[0])});
  else if(sum.won&&sum.score[1]===0) mtxt=t('sum.mPerfect');
  else if(sum.won) mtxt=t('sum.mWon');
  else mtxt=t('sum.mLost');
  document.getElementById('sumMaestro').innerHTML='<span class="small"><b style="color:var(--brass)">'+t('sum.maestro')+'</b> — '+mtxt+'</span>';
  document.getElementById('btnSumGo').onclick=()=>{
    if(sum.spar){ openSparring(); return; }
    if(sum.endless){ openEndless(); return; }
    if(sum.daily){ show('scrHub'); refreshHub(); return; }
    if(sum.season){ if(sum.won){ openSchool({season:true}); } else openSeason(); return; }
    if(sum.won) openSchool({tournamentWon:sum.tournamentWon});
    else { show('scrHub'); refreshHub();
      document.getElementById('hubSub').textContent=t('hub.lostSub',{rival:sum.opp.rival?sum.opp.nome:null,score:sum.score.join('–')}); }
  };
  /* checkpoint superato in Pedana infinita: ricompensa A SCELTA, ◆ o ✦ */
  const chBox=document.getElementById('sumChoice'), goBtn=document.getElementById('btnSumGo');
  chBox.hidden=true; chBox.innerHTML=''; goBtn.style.display='';
  /* eventi di stagione: corona e chiusura (solo informativi) */
  if(sum.crown||sum.seasonEnd){
    chBox.hidden=false;
    let sh='';
    if(sum.crown) sh+='<div class="small"><b style="color:var(--yellow)">'+t('season.crownLine',{n:sum.crown.pts,g:sum.crown.gems})+'</b></div>';
    if(sum.seasonEnd) sh+='<div class="small" style="margin-top:4px"><b style="color:var(--brass)">'+
      t('season.endTitle',{n:sum.seasonEnd.num})+'</b><br>'+
      t('season.endLine',{rank:sum.seasonEnd.rank,div:t('season.div.'+sum.seasonEnd.div),n:sum.seasonEnd.pts,g:sum.seasonEnd.gems})+'</div>';
    chBox.innerHTML=sh;
  }
  if(sum.choice){
    goBtn.style.display='none'; chBox.hidden=false;
    chBox.innerHTML='<div class="small" style="margin-bottom:6px"><b style="color:var(--brass)">'+
      t('endless.choose',{kind:t(sum.kind==='boss'?'endless.kindBoss':'endless.kindMini')})+'</b></div>';
    const row=document.createElement('div'); row.className='row';
    const pickR=(pts,gems)=>{
      G.pts+=pts; G.meta.gems=(G.meta.gems||0)+gems;
      if(pts) emit('pts:earned',{n:pts,src:'endless'});
      saveGame(); saveMeta();
      toast(t('endless.rewardToast',{txt:pts?'+'+pts+' ◆':'+'+gems+' ✦'}));
      chBox.hidden=true; goBtn.style.display='';
    };
    const bp=document.createElement('button'); bp.className='primary'; bp.textContent='◆ +'+sum.choice.pts;
    bp.onclick=()=>pickR(sum.choice.pts,0);
    const bg=document.createElement('button'); bg.className='primary'; bg.textContent='✦ +'+sum.choice.gems;
    bg.onclick=()=>pickR(0,sum.choice.gems);
    row.appendChild(bp); row.appendChild(bg); chBox.appendChild(row);
  }
  /* analisi del coach (1◆): il modello IA racconta le TUE abitudini */
  const coachBtn=document.getElementById('btnCoach'), coachBox=document.getElementById('sumCoach');
  coachBox.hidden=true; coachBox.innerHTML='';
  const cl=coachLines();
  coachBtn.hidden=!cl;
  if(cl){
    coachBtn.textContent=t('coach.btn',{n:BALANCE.ECON.COACH_COST});
    coachBtn.disabled=G.pts<BALANCE.ECON.COACH_COST;
    coachBtn.onclick=()=>{
      if(G.pts<BALANCE.ECON.COACH_COST) return;
      G.pts-=BALANCE.ECON.COACH_COST;
      emit('pts:spent',{n:BALANCE.ECON.COACH_COST,src:'coach'}); saveGame();
      coachBox.innerHTML='<span class="small"><b style="color:var(--brass)">'+t('coach.title')+'</b><br>'+cl.map(l=>'· '+l).join('<br>')+'</span>';
      coachBox.hidden=false; coachBtn.hidden=true;
    };
  }
  setSceneData('summary',sum); show('scrSummary');
}

/* le tue abitudini lette dal profilo (F3): righe per l'analisi del coach */
function coachLines(){
  const P=G.profile; if(!P||P.n<8) return null;
  const agg={}; let tot=0, bestCtx=null, bestN=0;
  for(const ctx in P.trans){
    let s=0;
    for(const a in P.trans[ctx]){ const v=P.trans[ctx][a]; agg[a]=(agg[a]||0)+v; s+=v; tot+=v; }
    if(s>bestN){ bestN=s; bestCtx=ctx; }
  }
  if(tot<8) return null;
  const lines=[];
  const top=Object.entries(agg).sort((x,y)=>y[1]-x[1])[0];
  lines.push(t('coach.top',{act:ACT_INFO[top[0]].n,p:Math.round(top[1]/tot*100)}));
  if(bestCtx){
    const c=P.trans[bestCtx], s=Object.values(c).reduce((a,b)=>a+b,0);
    const ta=Object.entries(c).sort((x,y)=>y[1]-x[1])[0];
    if(s>=4&&ta[1]/s>=0.45) lines.push(t('coach.ctx',{dist:distLbl(+bestCtx.split('|')[0]),act:ACT_INFO[ta[0]].n,p:Math.round(ta[1]/s*100)}));
  }
  lines.push(t(top[1]/tot>=0.4?'coach.warn':'coach.good'));
  return lines;
}

/* ============ SCUOLA DI SCHERMA → js/school.js (Fase 2) ============ */
export const STAT_NAMES={get vel(){return t('stat.vel')},get tec(){return t('stat.tec')},get rif(){return t('stat.rif')},get con(){return t('stat.con')}};
export const STAT_DESC={get vel(){return t('stat.desc.vel')},get tec(){return t('stat.desc.tec')},get rif(){return t('stat.desc.rif')},get con(){return t('stat.desc.con')}};

export function openVictory(kind){
  const title=document.getElementById('winTitle'), sub=document.getElementById('winSub'),
        next=document.getElementById('btnNextTier');
  if(kind==='mondo'){
    title.textContent=t('win.world');
    sub.textContent=t('win.worldSub',{name:G.name,weapon:WEAPONS[G.weapon].label});
    next.textContent=t('win.worldNext');
  } else if(kind==='circuito'){
    const done=CIRCUITS[G.circuit-1];
    title.textContent=t(G.circuit-1===0?'win.circReg':'win.circNaz');
    sub.textContent=t('win.circSub',{name:G.name,done:done.nome,weapon:WEAPONS[G.weapon].label,next:currentCircuit().nome});
    next.textContent=t('win.circNext',{next:currentCircuit().nome});
  } else {
    title.textContent=t('win.tourn');
    sub.textContent=G.elite? t('win.tournSubElite',{name:G.name,titles:G.titles})
      : t('win.tournSub',{name:G.name,circuit:currentCircuit().nome});
    next.textContent=t('win.tournNext');
  }
  drawPodium(); show('scrWin');
}
export function openArchive(){
  const list=document.getElementById('archList'); list.innerHTML='';
  for(const id of Object.keys(ARCH)){
    const a=ARCH[id], rec=G.archive[id], unl=archUnlocked(id);
    const card=document.createElement('div'); card.className='card acard';
    const mini=document.createElement('canvas'); mini.width=36; mini.height=48;
    const mc=mini.getContext('2d'); mc.fillStyle='#10122a'; mc.fillRect(0,0,36,48);
    drawBust(mc,{pal:a.pal,style:id,weapon:a.arma||G.weapon,look:unl?null:silLook('#2a2f48')});
    const info=document.createElement('div'); info.style.flex='1';
    if(unl){
      const tot=Object.values(rec.counts).reduce((s,v)=>s+v,0)||1;
      const top=Object.entries(rec.counts).sort((x,y)=>y[1]-x[1]).slice(0,3);
      let bars='';
      for(const[act,n]of top){ const p=Math.round(n/tot*100);
        bars+='<div class="small">'+ACT_INFO[act].n+' — '+p+'%</div><div class="bar"><i style="width:'+p+'%"></i></div>'; }
      info.innerHTML='<h3>'+a.nome+'</h3><div class="small">'+a.stile+'</div><div style="height:6px"></div>'+bars+
        '<div class="small" style="color:var(--yellow)">'+t('archv.weakness',{txt:a.debole})+'</div>'+
        '<div class="small">'+t('archv.tellNote')+'</div>';
    } else {
      info.innerHTML='<h3>???</h3><div class="small">'+t('archv.obs',{weapon:WEAPONS[a.arma].label,n:rec.obs,tot:BALANCE.ARCHIVE_UNLOCK})+'</div>'+
        '<div class="bar"><i style="width:'+Math.min(100,rec.obs/BALANCE.ARCHIVE_UNLOCK*100)+'%"></i></div>'+
        '<div class="small">'+t('archv.keepObserving')+'</div>';
    }
    card.appendChild(mini); card.appendChild(info); list.appendChild(card);
  }
  show('scrArchive');
}
export function openStats(){
  document.getElementById('stName').textContent=G.name+' · '+WEAPONS[G.weapon].label;
  const honor=currentTitle();
  document.getElementById('stTitle').textContent=honor?'«'+honor+'»':'';
  /* ritratto one-shot (niente rAF: si ridisegna solo aprendo la schermata) */
  let shelfY=0, shelfX=0;
  const c=lowres('cvProfile',(x,w,h)=>{
    const gy=h-12; stage(x,'palestra',false,w,h,gy,140);
    drawHero(x,Math.round(w*.26),gy,1,{pal:playerPal(),style:'me',weapon:G.weapon,pose:'salute'});
    const n=Math.min(8,G.titles), sx=Math.round(w*.46), sy=gy-84; shelfY=sy; shelfX=sx;
    x.fillStyle='#6a4a30'; x.fillRect(sx,sy,Math.min(124,w-sx-6),2);
    for(let i=0;i<n;i++){ const tx=sx+6+i*15; if(tx+9>w-4) break; x.fillStyle='#8f6e2e'; x.fillRect(tx,sy-3,9,3); x.fillStyle='#d9a441'; x.fillRect(tx+2,sy-12,5,9); x.fillRect(tx,sy-14,9,3); x.fillStyle='#ffe08a'; x.fillRect(tx+2,sy-13,1,7); }
  });
  if(c&&!G.titles){ c.fillStyle='#d8c8a8'; c.font=fnt(13); c.textAlign='left'; c.fillText(t('prof.shelfEmpty'),shelfX*2+4,shelfY*2+22); }
  let html='';
  for(const k of ['vel','tec','rif','con']){
    let pips=''; for(let i=0;i<Math.min(12,G.stats[k]);i++)pips+='<span class="pip on"></span>';
    html+='<div class="statrow"><span class="sname">'+STAT_NAMES[k]+'</span><span class="sval">'+G.stats[k]+'</span><span class="pips">'+pips+'</span></div>';
  }
  const nOwn=nodesOwned(), stili=(G.stili||[]).filter(id=>G.perks[id]&&PERKS[id]).map(id=>'◆ '+PERKS[id].nome);
  html+='<div class="small" style="margin-top:8px">'+t('prof.perks',{list:nOwn?gradoOf(nOwn).nome+' · '+nOwn+'/'+NODES_TOTAL+(stili.length?' · '+stili.join(' · '):''):null})+'</div>';
  html+='<div class="small" style="margin-top:4px">'+t('prof.target',{weapon:WEAPONS[G.weapon].label,desc:WEAPONS[G.weapon].desc})+
    t(WEAPONS[G.weapon].conv?'prof.conv':'prof.noConv')+
    '</div><div class="small">'+t('prof.record',{w:G.wins,l:G.losses,t:G.titles,pts:G.pts})+'</div>';
  html+='<div class="small">'+t('prof.records2',{streak:G.bestStreak,train:G.trainBest,beaten:Object.keys(G.defeated).length,tot:Object.keys(ARCH).length})+'</div>';
  if(G.palmares.length){
    html+='<h3 style="margin-top:8px">'+t('prof.palmares')+'</h3>';
    for(const p of G.palmares.slice().reverse())
      html+='<div class="small">'+(p.season
        ? t('prof.palmaresSeason',{n:p.season,rank:p.rank,r:p.r})
        : t('prof.palmaresLine',{where:p.elite?t('prof.eliteCircuit'):CIRCUITS[p.c].nome,vs:p.vs,score:p.score}))+'</div>';
  }
  document.getElementById('stBody').innerHTML=html;
  show('scrStats');
}
