/* ============================================================
   === INPUT & BOOT ===
   ============================================================ */
import { ACTS, ACT_INFO } from './data.js';
import { G, resetCareer } from './state.js';
import { newBracket } from './career.js';
import { newBout, playerAct, nextTempo, tickTimer } from './combat.js';
import { show, refreshHub, refreshTitle, refreshOpts, askConfirm, openBracket, openCareer, openArchive, openStats, renderScout } from './ui.js';
import { openSchool } from './school.js';
import { readSave, saveGame } from './save.js';
import { unlock, sfx, music } from './audio.js';
import { startLesson, abortLesson, openLessons, openGlossary, closeGlossary } from './tutorial.js';
import { renderBout, drawTitle, drawPodium } from './scenes.js';
import { startTrain, trainTap, trainReset, tickTrain, renderTrain } from './training.js';
import { openSparring } from './sparring.js';
import { openCustomize } from './customize.js';

document.querySelectorAll('.wpick button').forEach(b=>{
  b.onclick=()=>{ document.querySelectorAll('.wpick button').forEach(x=>x.classList.remove('sel'));
    b.classList.add('sel'); G.weapon=b.dataset.w;
    document.getElementById('btnStart').disabled=false; };
});
G.weapon='fioretto';
document.querySelector('.wpick button[data-w="fioretto"]')?.classList.add('sel');
function pickedName(){ return (document.getElementById('inName').value.trim()||'Tiratore').slice(0,14); }
function startNewCareer(then){
  const w=G.weapon||'fioretto';
  const go=()=>{ resetCareer(w,pickedName()); saveGame(); then(); };
  if(readSave(w)) askConfirm('Esiste già una carriera di '+w+': iniziarne una nuova la sovrascriverà. Continuare?',go);
  else go();
}
document.getElementById('btnStart').onclick=()=>{ startNewCareer(()=>{ show('scrHub'); refreshHub(); }); };
document.getElementById('btnQuick').onclick=()=>{ startNewCareer(()=>{ G.lessonDone=true; newBracket(); newBout(G.bracket.opps[G.bracket.round]); }); };
document.getElementById('btnTorneo').onclick=openCareer;
document.getElementById('btnCarBack').onclick=()=>{ show('scrHub'); refreshHub(); };
document.getElementById('btnSchool').onclick=()=>openSchool(null);
document.getElementById('btnBrkBack').onclick=openCareer;
document.getElementById('btnFight').onclick=()=>{
  const fight=()=>newBout(G.bracket.opps[G.bracket.round]);
  if(!G.lessonDone) askConfirm('Prima volta in pedana: vuoi prima la lezione del maestro? (consigliata)',
    ()=>startLesson('cap1'), ()=>{ G.lessonDone=true; saveGame(); fight(); });
  else fight();
};
document.getElementById('btnLesson').onclick=openLessons;
document.getElementById('btnLessBack').onclick=()=>{ show('scrHub'); refreshHub(); };
document.getElementById('btnGloss').onclick=openGlossary;
document.getElementById('btnBoutGloss').onclick=openGlossary;
document.getElementById('btnScout').onclick=()=>{
  const p=document.getElementById('scoutPanel');
  if(p.hidden) renderScout(); else p.hidden=true;
};
document.getElementById('btnGlossBack').onclick=closeGlossary;
document.getElementById('btnTrain').onclick=()=>{ trainReset(); show('scrTrain'); };
document.getElementById('btnTrainBack').onclick=()=>{ G.train=null; show('scrHub'); refreshHub(); };
document.getElementById('btnTrainGo').onclick=startTrain;
document.getElementById('cvTrain').addEventListener('pointerdown',trainTap);
document.getElementById('btnSpar').onclick=openSparring;
document.getElementById('btnSparBack').onclick=()=>{ show('scrHub'); refreshHub(); };
document.getElementById('btnArchive').onclick=openArchive;
document.getElementById('btnArchBack').onclick=()=>{ show('scrHub'); refreshHub(); };
document.getElementById('btnStats').onclick=openStats;
document.getElementById('btnStatsBack').onclick=()=>{ show('scrHub'); refreshHub(); };
document.getElementById('btnCustom').onclick=openCustomize;
document.getElementById('btnCustomBack').onclick=openStats;
/* hub: quadranti e overlay di gruppo */
function closeHubOverlays(){ document.querySelectorAll('.hubOverlay').forEach(o=>o.hidden=true); }
function openHubOverlay(id){ closeHubOverlays(); document.getElementById(id).hidden=false; }
document.getElementById('btnHubTrain').onclick=()=>openHubOverlay('ovlTrain');
document.getElementById('btnHubAthlete').onclick=()=>openHubOverlay('ovlAthlete');
document.getElementById('btnHubArchives').onclick=()=>openHubOverlay('ovlArchives');
document.getElementById('btnHubOpts').onclick=()=>openHubOverlay('ovlOpts');
document.querySelectorAll('.hubOverlay').forEach(o=>{
  o.addEventListener('click',e=>{ if(e.target===o) closeHubOverlays(); }); // tap fuori
  o.querySelector('.ovlClose').onclick=closeHubOverlays;
});
document.getElementById('btnHubCustom').onclick=openCustomize;
document.getElementById('btnNextTier').onclick=()=>{ G.bracket=null; saveGame(); openCareer(); };
document.getElementById('btnWinHub').onclick=()=>{ G.bracket=null; saveGame(); show('scrHub'); refreshHub(); };
document.getElementById('btnQuit').onclick=()=>{
  if(G.bout&&G.bout.lesson){ askConfirm('Interrompere la lezione?',abortLesson); return; }
  if(G.bout&&G.bout.opp.spar){ askConfirm('Interrompere lo sparring?',()=>{ G.bout=null; openSparring(); }); return; }
  askConfirm('Abbandonare l’assalto? Conterà come torneo perso.',()=>{ G.losses++; G.streak=0; G.bout=null; G.bracket=null; saveGame(); show('scrHub'); refreshHub(); });
};
document.getElementById('contBtn').onclick=nextTempo;
/* opzioni audio/vibrazione */
document.getElementById('optSfx').onclick=()=>{ G.options.sfx=!G.options.sfx; saveGame(); refreshOpts(); };
document.getElementById('optMusic').onclick=()=>{ G.options.music=!G.options.music; saveGame(); refreshOpts(); music(G.options.music?'hub':null); };
document.getElementById('optVibra').onclick=()=>{ G.options.vibra=!G.options.vibra; saveGame(); refreshOpts(); if(G.options.vibra&&navigator.vibrate)navigator.vibrate(40); };
refreshOpts();
/* sblocco AudioContext al primo gesto + suono tap sui bottoni */
addEventListener('pointerdown',function first(){ unlock(); if(G.screen!=='scrBout') music(G.screen==='scrWin'?'win':'hub'); removeEventListener('pointerdown',first); });
document.addEventListener('pointerdown',e=>{ if(e.target.closest('button')) sfx.tap(); });
for(const a of ACTS){ const id=ACT_INFO[a].btn; if(!id)continue;
  document.getElementById(id).addEventListener('pointerdown',e=>{ e.preventDefault(); playerAct(a); });
}
document.addEventListener('keydown',e=>{
  if(G.screen==='scrBout'){
    const map={'1':'AT','2':'FA','3':'PR','4':'CT','5':'PF','6':'RM','b':'BR','B':'BR',
               'ArrowRight':'SF','ArrowLeft':'SB'};
    if(map[e.key]){ e.preventDefault(); playerAct(map[e.key]); }
    if(e.key==='Enter'){ e.preventDefault(); nextTempo(); }
  } else if(G.screen==='scrTrain'&&e.key===' '){ e.preventDefault(); trainTap(); }
  else if(G.screen==='scrHub'&&e.key==='Escape') closeHubOverlays();
});
/* loop principale */
function loop(now){
  if(G.screen==='scrBout'&&G.bout){ tickTimer(now); renderBout(now); }
  if(G.screen==='scrTrain'){ tickTrain(now); renderTrain(now); }
  if(G.screen==='scrWin') drawPodium();
  requestAnimationFrame(loop);
}
drawTitle();
refreshTitle();
// il titolo è l'unica canvas one-shot disegnata prima che VT323 sia garantito: ridisegno a font pronto
document.fonts.ready.then(()=>{ drawTitle(); });
requestAnimationFrame(loop);
/* service worker (PWA): solo su https o localhost */
if('serviceWorker' in navigator && (location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))){
  addEventListener('load',()=>{ navigator.serviceWorker.register('./sw.js').catch(()=>{}); });
}
