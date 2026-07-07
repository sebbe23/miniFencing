/* ============================================================
   === UI: schermate, refresh, DOM dinamico ===
   ============================================================ */
import { BALANCE } from './balance.js';
import { ACTS, ACT_INFO, WEAPONS } from './data.js';
import { ARCH } from './archetypes.js';
import { G, archUnlocked } from './state.js';
import { CIRCUITS, currentCircuit, roundName, newBracket, careerNodes } from './career.js';
import { PERKS, sogliaOf } from './perks.js';
import { openSchool } from './school.js';
import { drawFencer, fnt } from './sprites.js';
import { drawHub, drawPodium } from './scenes.js';
import { validActs, DIST_LBL, gapToDist } from './combat.js';
import { readSave, loadGame, saveGame } from './save.js';
import { music } from './audio.js';
import { openSparring } from './sparring.js';
import { playerPal, currentTitle } from './customize.js';
import { boutMusicName } from './themes.js';

export function show(id){
  document.querySelectorAll('.hubOverlay').forEach(o=>o.hidden=true);
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('on'));
  document.getElementById(id).classList.add('on');
  G.screen=id;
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
    btn.innerHTML='▶ Continua — <b>'+s.name+'</b> · '+WEAPONS[w].label+
      '<span class="small">'+CIRCUITS[Math.min(s.circuit||0,CIRCUITS.length-1)].nome+' · '+s.wins+'V – '+s.losses+'S · Titoli '+s.titles+'</span>';
    btn.onclick=()=>{ if(loadGame(w)){ show('scrHub'); refreshHub(); } };
    list.appendChild(btn);
  }
  list.style.display=any?'flex':'none';
}
export function setVerdict(t){ document.getElementById('verdictTxt').textContent=t; }

/* pannello scouting in pedana: abitudini già osservate (dal taccuino, G.archive) */
export function renderScout(){
  const p=document.getElementById('scoutPanel'), b=G.bout;
  if(!b||b.lesson){ p.hidden=true; return; }
  const id=b.arch.id, rec=G.archive[id];
  let html='<b style="color:var(--brass)">📓 '+b.arch.nome+'</b><br>';
  if(rec&&archUnlocked(id)){
    const tot=Object.values(rec.counts).reduce((s,v)=>s+v,0)||1;
    const top=Object.entries(rec.counts).sort((x,y)=>y[1]-x[1]).slice(0,3);
    html+=top.map(([a,n])=>'<span class="small">'+ACT_INFO[a].n+' — '+Math.round(n/tot*100)+'%</span>').join('<br>');
    html+='<br><span class="small" style="color:var(--yellow)">⚡ '+b.arch.debole+'</span>';
  } else {
    html+='<span class="small">Osservazioni: '+(rec?rec.obs:0)+' / '+BALANCE.ARCHIVE_UNLOCK+' — continua a studiare i suoi tempi.</span>';
  }
  p.innerHTML=html; p.hidden=false;
}
export function refreshBoutUI(){
  const b=G.bout; if(!b)return;
  document.getElementById('btnScout').style.display=b.lesson?'none':'';
  const gap=b.pos[1]-b.pos[0], d=gapToDist(gap);
  document.getElementById('distLbl').textContent='Distanza: '+DIST_LBL[d].toUpperCase()+' ('+d+') · pedana dietro: '+b.pos[0];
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
  document.getElementById('hubSub').textContent=(honor?'«'+honor+'» · ':'')+(G.elite?'CAMPIONE DEL MONDO · ':'')+c.nome+
    ' · Torneo '+(G.tourn+1)+'/'+c.tornei+' · '+G.wins+'V – '+G.losses+'S · Titoli '+G.titles;
  document.getElementById('btnTorneoLbl').textContent='Carriera'+(G.elite?' (élite)':'');
  document.getElementById('hubPts').textContent=G.pts>0?'◆ '+G.pts:'';
  refreshOpts();
  drawHub();
}

/* ============ CARRIERA: mappa a nodi ============ */
export function openCareer(){
  document.getElementById('carTitle').textContent='Il cammino di '+G.name;
  document.getElementById('carSub').textContent=(G.elite?'CAMPIONE DEL MONDO · circuito élite':
    currentCircuit().nome+' · Torneo '+(G.tourn+1)+'/'+currentCircuit().tornei)+' · Titoli: '+G.titles;
  const map=document.getElementById('carMap'); map.innerHTML='';
  const nodes=careerNodes().slice().reverse(); // internazionale in alto, regionale in basso
  let lastCircuit=null;
  for(const n of nodes){
    const label=n.elite?'CIRCUITO ÉLITE':CIRCUITS[n.circuit].nome.toUpperCase();
    if(label!==lastCircuit){
      const h=document.createElement('div'); h.className='cgroup'; h.textContent=label;
      map.appendChild(h); lastCircuit=label;
    }
    const div=document.createElement('div');
    div.className='cnode '+n.state+(n.elite?' elite':'');
    const mark=n.state==='won'?'🥇':n.state==='current'?'▶':'🔒';
    const title=n.elite?'Torneo élite ∞'+(n.titoliElite?' · titoli élite: '+n.titoliElite:'')
                       :'Torneo '+(n.tourn+1);
    let info='';
    if(n.state==='locked'){
      info=n.elite?'Vinci il Circuito Internazionale per salire sul tetto del mondo.'
                  :n.incontri+' incontri · avversari più forti e meno leggibili.';
    } else {
      const names=n.pool.map(id=>archUnlocked(id)?ARCH[id].nome:'??? ('+WEAPONS[ARCH[id].arma].label+')');
      info=names.join(' · ');
    }
    const tags=[];
    if(n.state!=='won'&&n.finale10) tags.push('finale a 10 stoccate');
    if(n.rival&&!n.elite) tags.push('RIVALE in finale');
    if(n.rival&&n.elite) tags.push('RIVALE in semifinale');
    if(n.elite&&n.state!=='locked') tags.push('in finale: IL CAMPIONE');
    div.innerHTML='<span class="cmark">'+mark+'</span><span class="cbody"><b>'+title+'</b>'+
      (n.state==='current'?' <span class="small" style="color:var(--brass)">— tocca per il tabellone</span>':'')+
      '<br><span class="small">'+info+'</span>'+
      (tags.length?'<br><span class="small ctag">'+tags.join(' · ')+'</span>':'')+'</span>';
    if(n.state==='current') div.onclick=()=>openBracket();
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
  document.getElementById('brkEyebrow').textContent=G.elite?'Circuito élite':c.nome;
  document.getElementById('brkTitle').textContent='Torneo '+(G.tourn+1)+' di '+c.tornei+(G.elite?' · élite':'');
  const list=document.getElementById('brkList'); list.innerHTML='';
  br.opps.forEach((o,i)=>{
    const div=document.createElement('div');
    div.className='match'+(i===br.round?' next':i<br.round?' won':'');
    div.innerHTML='<span>'+roundName(i,tot)+(o.rival?' · <b style="color:var(--yellow)">RIVALE</b>':'')+(o.arch==='cam'?' · <b style="color:var(--brass)">IL CAMPIONE</b>':'')+(o.touches?' · '+o.touches+' stoccate':'')+
      '<br><b style="color:var(--white)">'+G.name+'</b> vs <b>'+o.nome+'</b><br><span class="small">'+ARCH[o.arch].nome+' · '+WEAPONS[ARCH[o.arch].arma].label+'</span></span>'+
      '<span class="res">'+(i<br.round?br.results[i]+' ✓':i===br.round?'▶':'')+'</span>';
    list.appendChild(div);
  });
  document.getElementById('btnFight').textContent=br.round===tot-1?'In pedana! (Finale)':'In pedana!';
  show('scrBracket');
}

/* ============ RIEPILOGO FINE ASSALTO ============ */
export function openSummary(sum){
  const an=a=>ACT_INFO[a].n;
  document.getElementById('sumTitle').textContent=(sum.won?'Vittoria ':'Sconfitta ')+sum.score.join('–');
  document.getElementById('sumSub').textContent='contro '+sum.opp.nome+' · '+ARCH[sum.opp.arch].nome+
    (sum.spar?' · sparring — nessun effetto sulla carriera'+(sum.sparReward?' · premio prima vittoria: +1 ◆':'')
             :(sum.won?' · +'+BALANCE.LEVELUP_PTS+' punti allenamento ◆':''));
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
  let html='<h3>Le tue azioni ('+tempi+' tempi)</h3>'+bar(used,tempi);
  if(Object.keys(made).length) html+='<h3 style="margin-top:8px">Stoccate messe</h3>'+bar(made,Math.max(...Object.values(made)));
  if(Object.keys(taken).length) html+='<h3 style="margin-top:8px">Stoccate subite (sue azioni)</h3>'+bar(taken,Math.max(...Object.values(taken)),'var(--danger)');
  document.getElementById('sumBody').innerHTML=html;
  // il commento del maestro
  let mtxt;
  const worst=Object.entries(taken).sort((x,y)=>y[1]-x[1])[0];
  if(hes>=2) mtxt='«Hai esitato '+hes+' volte: in pedana chi non decide ha già deciso di perdere.»';
  else if(!sum.won&&worst) mtxt='«Ti ha toccato '+worst[1]+' volte di '+an(worst[0])+': la risposta la conosci, ripassala in sala.»';
  else if(sum.won&&sum.score[1]===0) mtxt='«Assalto perfetto. Non montarti la testa.»';
  else if(sum.won) mtxt='«Buon lavoro. Ogni stoccata subita è una lezione gratis: rileggile.»';
  else mtxt='«Si perde con l’avversario, mai con la scherma. In guardia di nuovo.»';
  document.getElementById('sumMaestro').innerHTML='<span class="small"><b style="color:var(--brass)">IL MAESTRO</b> — '+mtxt+'</span>';
  document.getElementById('btnSumGo').onclick=()=>{
    if(sum.spar){ openSparring(); return; }
    if(sum.won) openSchool({tournamentWon:sum.tournamentWon});
    else { show('scrHub'); refreshHub();
      document.getElementById('hubSub').textContent=(sum.opp.rival?'«Te l’avevo detto.» — '+sum.opp.nome+' · ':'')+
        'Torneo perso '+sum.score.join('–')+'. Il maestro ti aspetta per ripartire.'; }
  };
  show('scrSummary');
}

/* ============ SCUOLA DI SCHERMA → js/school.js (Fase 2) ============ */
export const STAT_NAMES={vel:'Velocità',tec:'Tecnica',rif:'Riflessi',con:'Concentrazione'};
export const STAT_DESC={vel:'iniziativa e frecciata',tec:'bersaglio e finte',rif:'parate e controtempo',con:'resisti alla pressione'};

export function openVictory(kind){
  const title=document.getElementById('winTitle'), sub=document.getElementById('winSub'),
        next=document.getElementById('btnNextTier');
  if(kind==='mondo'){
    title.textContent='CAMPIONE DEL MONDO';
    sub.textContent=G.name+' domina la finale internazionale di '+WEAPONS[G.weapon].label+' e sale sul tetto del mondo. Da qui in poi: circuito élite, e in ogni finale ti aspetta IL CAMPIONE.';
    next.textContent='Continua → Circuito élite';
  } else if(kind==='circuito'){
    const done=CIRCUITS[G.circuit-1];
    title.textContent='CAMPIONE '+(G.circuit-1===0?'REGIONALE':'NAZIONALE');
    sub.textContent=G.name+' vince il '+done.nome+' di '+WEAPONS[G.weapon].label+'. Si sale di livello: '+currentCircuit().nome+'. Le IA leggono di più e mascherano i tell.';
    next.textContent='Continua → '+currentCircuit().nome;
  } else {
    title.textContent='TORNEO VINTO';
    sub.textContent=G.elite? G.name+' regna sul circuito élite: titolo n° '+G.titles+'.'
      : G.name+' conquista il torneo. Manca ancora un torneo per chiudere il '+currentCircuit().nome+'.';
    next.textContent='Continua → Carriera';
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
    mc.save(); mc.scale(0.5,0.5);
    drawFencer(mc,34,92,-1, unl?a.pal:{suit:'#222633',trim:'#2e3344',mask:'#262b3c'},'guard',0);
    mc.restore();
    const info=document.createElement('div'); info.style.flex='1';
    if(unl){
      const tot=Object.values(rec.counts).reduce((s,v)=>s+v,0)||1;
      const top=Object.entries(rec.counts).sort((x,y)=>y[1]-x[1]).slice(0,3);
      let bars='';
      for(const[act,n]of top){ const p=Math.round(n/tot*100);
        bars+='<div class="small">'+ACT_INFO[act].n+' — '+p+'%</div><div class="bar"><i style="width:'+p+'%"></i></div>'; }
      info.innerHTML='<h3>'+a.nome+'</h3><div class="small">'+a.stile+'</div><div style="height:6px"></div>'+bars+
        '<div class="small" style="color:var(--yellow)">⚡ Debolezza: '+a.debole+'</div>'+
        '<div class="small">Tell evidenziato in giallo durante gli assalti.</div>';
    } else {
      info.innerHTML='<h3>???</h3><div class="small">'+WEAPONS[a.arma].label+' · osservazioni: '+rec.obs+' / '+BALANCE.ARCHIVE_UNLOCK+'</div>'+
        '<div class="bar"><i style="width:'+Math.min(100,rec.obs/BALANCE.ARCHIVE_UNLOCK*100)+'%"></i></div>'+
        '<div class="small">Tira altri tempi contro di lui per compilare la scheda.</div>';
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
  const c=document.getElementById('cvProfile').getContext('2d');
  c.fillStyle='#1c1a2e'; c.fillRect(0,0,480,120);
  c.fillStyle='#403222'; c.fillRect(0,104,480,16);
  c.save(); c.scale(2,2); drawFencer(c,42,52,1,playerPal(),'salute',0); c.restore();
  for(let i=0;i<Math.min(8,G.titles);i++){ c.fillStyle='#d9a441'; c.fillRect(210+i*30,68,12,22); c.fillStyle='#8f6e2e'; c.fillRect(207+i*30,88,18,4); }
  if(!G.titles){ c.fillStyle='#565a78'; c.font=fnt(12); c.fillText('(bacheca vuota)',220,84); }
  let html='';
  for(const k of ['vel','tec','rif','con']){
    let pips=''; for(let i=0;i<Math.min(12,G.stats[k]);i++)pips+='<span class="pip on"></span>';
    html+='<div class="statrow"><span class="sname">'+STAT_NAMES[k]+'</span><span class="sval">'+G.stats[k]+'</span><span class="pips">'+pips+'</span></div>';
  }
  const perkList=Object.keys(G.perks).map(id=>PERKS[id]?PERKS[id].nome:null).filter(Boolean);
  html+='<div class="small" style="margin-top:8px">Perk attivi: '+(perkList.length?perkList.join(' · '):'nessuno — passa da Abilità')+'</div>';
  html+='<div class="small" style="margin-top:4px">Bersaglio valido ('+WEAPONS[G.weapon].label+'): '+WEAPONS[G.weapon].desc+
    (WEAPONS[G.weapon].conv?' · convenzione attiva: nelle doppie decide la priorità.':' · niente convenzione: il colpo doppio vale per entrambi.')+
    '</div><div class="small">Record: '+G.wins+'V – '+G.losses+'S · Titoli: '+G.titles+' · ◆ '+G.pts+'</div>';
  html+='<div class="small">Serie migliore: '+G.bestStreak+' vittorie · Riflessi: '+G.trainBest+'/10 · Avversari battuti: '+
    Object.keys(G.defeated).length+'/'+Object.keys(ARCH).length+'</div>';
  if(G.palmares.length){
    html+='<h3 style="margin-top:8px">Palmarès</h3>';
    for(const p of G.palmares.slice().reverse())
      html+='<div class="small">🏆 '+(p.elite?'Circuito élite':CIRCUITS[p.c].nome)+' · finale vs '+p.vs+' ('+p.score+')</div>';
  }
  document.getElementById('stBody').innerHTML=html;
  show('scrStats');
}
