/* ============================================================
   === WEEKLY ===  3 obiettivi a settimana, uguali per tutti
   (seed deterministico dalla settimana ISO → nessun server).
   Progresso = accumulatore globale G.meta.wk.counts, azzerato
   a ogni settimana. Auto-riscossione: al raggiungimento scatta
   la ricompensa ◆ una tantum.
   ============================================================ */
import { BALANCE } from './balance.js';
import { rngFrom, hashSeed } from './rng.js';
import { G } from './state.js';
import { on } from './events.js';
import { TRACK_EVENTS, deltasFor, applyDeltas } from './track.js';
import { saveMeta } from './meta.js';
import { saveGame } from './save.js';
import { sfx } from './audio.js';
import { t } from './i18n/index.js';

/* template: id, chiave contatore, intervallo del bersaglio, arma-specifico? */
const POOL=[
  {id:'win',      key:'bout.won',         min:3, max:6},
  {id:'winW',     key:'bout.won.',        min:2, max:4, wpn:true},
  {id:'rip',      key:'touch.for.act.PR', min:6, max:12},
  {id:'perfect',  key:'bout.perfect',     min:1, max:3},
  {id:'comeback', key:'bout.comeback',    min:1, max:2},
  {id:'tourn',    key:'tourn.won',        min:1, max:3},
  {id:'touch',    key:'touch.for',        min:20,max:40},
  {id:'spar',     key:'bout.spar.won',    min:2, max:5},
  {id:'train',    key:'train.pass',       min:1, max:3},
  {id:'noatk',    key:'bout.noattack',    min:1, max:2},
  {id:'feint',    key:'turn.act.FA',      min:10,max:20},
  {id:'bind',     key:'turn.act.PF',      min:8, max:16}
];
const WPN=['fioretto','spada','sciabola'];

/* chiave settimana ISO 8601 (es. 2026-W28) */
export function weekKey(date){
  const d=date?new Date(date):new Date();
  const dt=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  const day=dt.getUTCDay()||7; dt.setUTCDate(dt.getUTCDate()+4-day);
  const yStart=new Date(Date.UTC(dt.getUTCFullYear(),0,1));
  const wk=Math.ceil((((dt-yStart)/86400000)+1)/7);
  return dt.getUTCFullYear()+'-W'+String(wk).padStart(2,'0');
}
/* 3 obiettivi deterministici dalla settimana (uguali per ogni giocatore) */
export function pickObjectives(wk){
  const rng=rngFrom(hashSeed(wk));
  const idx=POOL.map((_,i)=>i);
  for(let i=idx.length-1;i>0;i--){ const j=(rng()*(i+1))|0; const tmp=idx[i]; idx[i]=idx[j]; idx[j]=tmp; }
  return idx.slice(0,BALANCE.WEEKLY.count).map(i=>{
    const tpl=POOL[i];
    const target=tpl.min+((rng()*(tpl.max-tpl.min+1))|0);
    const w=tpl.wpn?WPN[(rng()*3)|0]:null;
    return { base:tpl.id, key:tpl.wpn?tpl.key+w:tpl.key, target, w };
  });
}
function objLabel(o){ return t('wk.obj.'+o.base,{n:o.target, w:o.w?t('wpn.'+o.w):''}); }

export function ensureWeek(){
  const wk=weekKey();
  if(G.meta.wk.week!==wk){ G.meta.wk={week:wk,counts:{},claimed:{},spar:{},train:0}; saveMeta(); }
}
/* obiettivi correnti con progresso e stato (per la UI) */
export function weeklyObjectives(){
  ensureWeek();
  return pickObjectives(G.meta.wk.week).map((o,i)=>{
    const raw=G.meta.wk.counts[o.key]||0;
    return { i, base:o.base, target:o.target, w:o.w, label:objLabel(o),
      progress:Math.min(raw,o.target), done:raw>=o.target, claimed:!!G.meta.wk.claimed[i] };
  });
}
export function weeklyAllDone(){ return weeklyObjectives().every(o=>o.done); }

function award(pts,gems){ G.pts+=pts; G.meta.gems=(G.meta.gems||0)+gems; sfx.badge(); }
/* verifica i raggiungimenti e riscuote le ricompense una tantum */
export function checkWeekly(){
  ensureWeek();
  const E=BALANCE.ECON, objs=pickObjectives(G.meta.wk.week);
  let all=true, changed=false;
  objs.forEach((o,i)=>{
    const raw=G.meta.wk.counts[o.key]||0;
    if(raw>=o.target){ if(!G.meta.wk.claimed[i]){ G.meta.wk.claimed[i]=1; award(BALANCE.WEEKLY.reward,E.WK_GEMS);
      pushToast(t('wk.toast',{obj:objLabel(o),n:BALANCE.WEEKLY.reward,g:E.WK_GEMS})); changed=true; } }
    else all=false;
  });
  if(all && !G.meta.wk.claimed.bonus){ G.meta.wk.claimed.bonus=1; award(BALANCE.WEEKLY.bonus,E.WK_GEMS_BONUS);
    pushToast(t('wk.toastBonus',{n:BALANCE.WEEKLY.bonus,g:E.WK_GEMS_BONUS})); changed=true; }
  if(changed){ saveMeta(); saveGame(); }
}

/* toast: import differito per evitare cicli con ui.js */
let _toast=null;
function pushToast(txt){ if(_toast) _toast(txt); }
export function initWeekly(toastFn){
  _toast=toastFn;
  if(initWeekly._done) return; initWeekly._done=true;
  ensureWeek();
  for(const type of TRACK_EVENTS) on(type,e=>{ ensureWeek(); applyDeltas(G.meta.wk.counts,deltasFor(type,e)); checkWeekly(); });
  /* rubinetti settimanali ripetibili (fix dello stallo di fine gioco) */
  on('bout:end',sparWeekReward);
  on('train:end',trainWeekReward);
}
/* prima vittoria in sparring della settimana, per archetipo: +◆ */
export function sparWeekReward(e){
  if(!e.spar||!e.won||e.lesson) return false;
  ensureWeek();
  if(G.meta.wk.spar[e.arch]) return false;
  G.meta.wk.spar[e.arch]=1;
  G.pts+=BALANCE.ECON.SPAR_WEEK_PTS; sfx.badge();
  pushToast(t('wk.sparToast',{n:BALANCE.ECON.SPAR_WEEK_PTS})); saveMeta(); saveGame();
  return true;
}
/* primo superamento dei riflessi della settimana: +✦ */
export function trainWeekReward(e){
  if(!e.passed) return false;
  ensureWeek();
  if(G.meta.wk.train) return false;
  G.meta.wk.train=1;
  G.meta.gems=(G.meta.gems||0)+BALANCE.ECON.TRAIN_WEEK_GEMS; sfx.badge();
  pushToast(t('wk.trainToast',{g:BALANCE.ECON.TRAIN_WEEK_GEMS})); saveMeta();
  return true;
}
