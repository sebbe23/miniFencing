/* ============================================================
   === INPUT & BOOT ===
   ============================================================ */
import { ACTS, ACT_INFO } from './data.js';
import { G, resetCareer } from './state.js';
import { newBracket } from './career.js';
import { newBout, playerAct, nextTempo, tickTimer } from './combat.js';
import { show, refreshHub, refreshTitle, refreshOpts, askConfirm, openBracket, openCareer, openArchive, openStats, renderScout, toast, openTrophies } from './ui.js';
import { openSchool } from './school.js';
import { readSave, saveGame, exportAll, importAll } from './save.js';
import { initTrack } from './track.js';
import { initAIModel } from './aimodel.js';
import { loadMeta } from './meta.js';
import { initWeekly } from './weekly.js';
import { initAchievements } from './achievements.js';
import { openShop } from './shop.js';
import { startDaily } from './daily.js';
import { openEndless, startEndless, endlessUnlocked } from './endless.js';
import { startSeasonMatch } from './season.js';
import { unlock, sfx, music } from './audio.js';
import { startLesson, abortLesson, openLessons, openGlossary, closeGlossary } from './tutorial.js';
import { renderBout, drawTitle, drawPodium, tickScreen, drawBlades, drawScreen, drawAppIcon, drawLogo } from './scenes.js';
import { watchIcons } from './icons.js';
import { startTrain, trainTap, trainReset, tickTrain, renderTrain } from './training.js';
import { openSparring } from './sparring.js';
import { openCustomize } from './customize.js';
import { t, applyDom, locale, setLocale, locales } from './i18n/index.js';

applyDom();   // testi statici di index.html (data-i18n) nella lingua corrente
watchIcons(document.getElementById('app'));   // emoji → icone pixel, anche nei testi che arrivano dopo
drawBlades();

document.querySelectorAll('.wpick button').forEach(b=>{
  b.onclick=()=>{ document.querySelectorAll('.wpick button').forEach(x=>x.classList.remove('sel'));
    b.classList.add('sel'); G.weapon=b.dataset.w;
    document.getElementById('btnStart').disabled=false; };
});
G.weapon='fioretto';
document.querySelector('.wpick button[data-w="fioretto"]')?.classList.add('sel');
function pickedName(){ return (document.getElementById('inName').value.trim()||t('title.nameDefault')).slice(0,14); }
document.getElementById('inName').value=t('title.nameDefault');
function startNewCareer(then){
  const w=G.weapon||'fioretto';
  const go=()=>{ resetCareer(w,pickedName()); saveGame(); then(); };
  if(readSave(w)) askConfirm(t('modal.overwrite',{weapon:w}),go);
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
  if(!G.lessonDone) askConfirm(t('less.firstTime'),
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
document.getElementById('btnTrophies').onclick=openTrophies;
document.getElementById('btnTrophyBack').onclick=()=>{ show('scrHub'); refreshHub(); };
document.getElementById('btnShop').onclick=openShop;
document.getElementById('btnShopBack').onclick=()=>{ show('scrHub'); refreshHub(); };
/* schermate-scheda: basta un tap su un punto non interattivo per uscire
   (i flussi di gioco — pedana, riepilogo, scuola, tabellone — restano schermate piene) */
function backHub(){ show('scrHub'); refreshHub(); }
const SHEETS={
  scrGloss:()=>closeGlossary(),
  scrArchive:backHub, scrStats:backHub, scrTrophies:backHub, scrShop:backHub,
  scrLessons:backHub, scrSpar:backHub, scrEndless:backHub, scrSeason:backHub,
  scrCustom:()=>openStats()
};
for(const id of Object.keys(SHEETS)){
  const el=document.getElementById(id);
  el.classList.add('sheet');
  el.addEventListener('click',e=>{
    if(e.target.closest('button,input,textarea,canvas,a')) return;
    SHEETS[id]();
  });
}
document.getElementById('btnCustom').onclick=openCustomize;
document.getElementById('btnCustomBack').onclick=openStats;
/* hub: quadranti e overlay di gruppo */
function closeHubOverlays(){ document.querySelectorAll('.hubOverlay').forEach(o=>o.hidden=true); }
function openHubOverlay(id){ closeHubOverlays(); document.getElementById(id).hidden=false; }
document.getElementById('btnAvoi').onclick=()=>openHubOverlay('ovlAvoi');
document.getElementById('btnDaily').onclick=()=>{ closeHubOverlays(); startDaily(); };
document.getElementById('btnEndless').onclick=()=>{ if(!endlessUnlocked())return; closeHubOverlays(); openEndless(); };
document.getElementById('btnEndlessGo').onclick=startEndless;
document.getElementById('btnEndlessBack').onclick=()=>{ show('scrHub'); refreshHub(); };
document.getElementById('btnSeasonGo').onclick=startSeasonMatch;
document.getElementById('btnSeasonBack').onclick=()=>{ show('scrHub'); refreshHub(); };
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
  if(G.bout&&G.bout.lesson){ askConfirm(t('modal.abortLesson'),abortLesson); return; }
  if(G.bout&&G.bout.opp.spar){ askConfirm(t('spar.abortConfirm'),()=>{ G.bout=null; openSparring(); }); return; }
  askConfirm(t('modal.abandonBout'),()=>{ G.losses++; G.streak=0; G.bout=null; G.bracket=null; saveGame(); show('scrHub'); refreshHub(); });
};
document.getElementById('contBtn').onclick=nextTempo;
/* opzioni audio/vibrazione */
document.getElementById('optSfx').onclick=()=>{ G.options.sfx=!G.options.sfx; saveGame(); refreshOpts(); };
document.getElementById('optMusic').onclick=()=>{ G.options.music=!G.options.music; saveGame(); refreshOpts(); music(G.options.music?'hub':null); };
document.getElementById('optVibra').onclick=()=>{ G.options.vibra=!G.options.vibra; saveGame(); refreshOpts(); if(G.options.vibra&&navigator.vibrate)navigator.vibrate(40); };
/* backup: esporta/importa tutti gli slot come codice testuale */
function bakMsg(txt){ const m=document.getElementById('bakMsg'); m.hidden=false; m.textContent=txt; }
document.getElementById('optExport').onclick=()=>{
  const ta=document.getElementById('bakText');
  ta.hidden=false; ta.value=exportAll(); ta.dataset.exported=ta.value; ta.focus(); ta.select();
  try{ navigator.clipboard&&navigator.clipboard.writeText(ta.value); }catch(e){}
  bakMsg(t('opt.exportMsg'));
};
document.getElementById('optImport').onclick=()=>{
  const ta=document.getElementById('bakText');
  if(ta.hidden||!ta.value.trim()||ta.value===ta.dataset.exported){
    ta.hidden=false; ta.value=''; ta.dataset.exported=''; ta.focus();
    bakMsg(t('opt.importHint'));
    return;
  }
  askConfirm(t('opt.importConfirm'),()=>{
    const r=importAll(ta.value);
    bakMsg(r.ok?t('opt.importOk',{n:r.slots}):t('opt.importErr',{err:r.err}));
    if(r.ok){ show('scrTitle'); refreshTitle(); }
  });
};
/* lingua: cicla i locali e ricarica (lo stato è già persistito a ogni azione) */
document.getElementById('optLang').onclick=()=>{
  const ls=locales(), next=ls[(ls.indexOf(locale())+1)%ls.length];
  if(setLocale(next)) location.reload();
};
refreshOpts();
loadMeta();          // stato globale fra gli slot (trofei, settimanali)
initTrack();         // i contatori si aggiornano per primi
initWeekly(toast);   // poi accumulatore settimanale e auto-riscossione
initAchievements(toast);
initAIModel();
/* sblocco AudioContext al primo gesto + suono tap sui bottoni */
addEventListener('pointerdown',function first(){ unlock(); if(G.screen!=='scrBout') music(G.screen==='scrWin'?'win':'hub'); removeEventListener('pointerdown',first); });
document.addEventListener('pointerdown',e=>{ if(e.target.closest('button')) sfx.tap(); });
for(const a of ACTS){ const id=ACT_INFO[a].btn; if(!id)continue;
  document.getElementById(id).addEventListener('pointerdown',e=>{ e.preventDefault(); playerAct(a); });
}
document.addEventListener('keydown',e=>{
  if(G.screen==='scrBout'){
    const map={'1':'AT','2':'FA','3':'PR','4':'CT','5':'PF','6':'RM','7':'KT','8':'BA','b':'BR','B':'BR',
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
  tickScreen(now);
  requestAnimationFrame(loop);
}
drawTitle();
refreshTitle();
// il titolo è l'unica canvas one-shot disegnata prima che VT323 sia garantito: ridisegno a font pronto
document.fonts.ready.then(()=>{ drawTitle(); });
/* rotazione e ridimensionamento: la scena della schermata attiva prende la nuova misura */
addEventListener('resize',()=>{ if(G.screen&&G.screen!=='scrBout') drawScreen(G.screen); });
/* splash d'avvio: icona e logo, poi via appena il gioco è pronto */
(function splash(){
  const el=document.getElementById('splash'); if(!el) return;
  const cv=el.querySelector('canvas'); const x=cv.getContext('2d'); x.imageSmoothingEnabled=false;
  x.fillStyle='#0b0d1c'; x.fillRect(0,0,cv.width,cv.height);
  const ic=document.createElement('canvas'); ic.width=96; ic.height=96; drawAppIcon(ic.getContext('2d'),96,96,false);
  x.drawImage(ic,(cv.width-96)>>1,0); drawLogo(x,cv.width/2,108,0);
  setTimeout(()=>{ const x2=ic.getContext('2d'); drawAppIcon(x2,96,96,true); x.drawImage(ic,(cv.width-96)>>1,0); },350);
  const t0=performance.now();
  Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]).then(()=>{
    setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(),400); },Math.max(0,700-(performance.now()-t0))); });
})();
requestAnimationFrame(loop);
/* service worker (PWA): solo su https o localhost */
if('serviceWorker' in navigator && (location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))){
  addEventListener('load',()=>{ navigator.serviceWorker.register('./sw.js').catch(()=>{}); });
}
