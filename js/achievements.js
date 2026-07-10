/* ============================================================
   === ACHIEVEMENTS ===  trofei dichiarativi valutati sui contatori
   (track.js) e su qualche flag cross-arma (meta.js). Lo sblocco
   è GLOBALE fra i 3 slot. Il primo passaggio su un save esistente
   è silenzioso (nessun premio/toast retroattivo); gli sblocchi
   successivi danno ◆ + toast + fanfara.
   ============================================================ */
import { BALANCE } from './balance.js';
import { G } from './state.js';
import { on } from './events.js';
import { TRACK_EVENTS } from './track.js';
import { saveMeta } from './meta.js';
import { saveGame } from './save.js';
import { sfx } from './audio.js';
import { t } from './i18n/index.js';

const WPN=['fioretto','spada','sciabola'];
export const ACH_CATS=['fond','armi','stile','maestria','carriera','coll'];

/* def: cond(c,G,meta)->bool  OPPURE  key+tiers[{at,reward}] (a livelli) */
const A=[
  // Fondamentali
  {id:'first_win',  cat:'fond', ico:'🗡️', cond:c=>(c['bout.won']||0)>=1, reward:1},
  {id:'first_rip',  cat:'fond', ico:'⛨',  cond:c=>(c['touch.for.act.PR']||0)>=1, reward:1},
  {id:'first_tourn',cat:'fond', ico:'🏆', cond:c=>(c['tourn.won']||0)>=1, reward:1},
  {id:'first_perk', cat:'fond', ico:'🎖', cond:(c,g)=>Object.keys(g.perks).length>=1, reward:1},
  {id:'graduate',   cat:'fond', ico:'📚', cond:c=>(c['lesson.done']||0)>=8, reward:2},
  {id:'trainer',    cat:'fond', ico:'🎯', key:'train.pass', tiers:[{at:1,reward:1},{at:5,reward:2}]},
  // Armi
  {id:'win_foil',   cat:'armi', ico:'🤺', cond:c=>(c['bout.won.fioretto']||0)>=1, reward:1},
  {id:'win_epee',   cat:'armi', ico:'⚔️', cond:c=>(c['bout.won.spada']||0)>=1, reward:1},
  {id:'win_sabre',  cat:'armi', ico:'🩸', cond:c=>(c['bout.won.sciabola']||0)>=1, reward:1},
  {id:'triathlete', cat:'armi', ico:'🎽', cond:(c,g,m)=>WPN.every(w=>m.wpnTourn[w]), reward:3},
  // Stile
  {id:'noattack',   cat:'stile', ico:'🛡️', cond:c=>(c['bout.noattack']||0)>=1, reward:2},
  {id:'comeback',   cat:'stile', ico:'🔥', cond:c=>(c['bout.comeback']||0)>=1, reward:2},
  {id:'perfect',    cat:'stile', ico:'💎', key:'bout.perfect',     tiers:[{at:1,reward:1},{at:5,reward:2},{at:15,reward:3}]},
  {id:'riposteur',  cat:'stile', ico:'⛨',  key:'touch.for.act.PR', tiers:[{at:10,reward:1},{at:50,reward:2},{at:150,reward:3}]},
  {id:'sparring',   cat:'stile', ico:'🤼', key:'bout.spar.won',    tiers:[{at:5,reward:1},{at:25,reward:2}]},
  // Maestria
  {id:'beat_vet',   cat:'maestria', ico:'🎖', cond:c=>(c['vs.vet.won']||0)>=1, reward:2},
  {id:'beat_cam',   cat:'maestria', ico:'👑', cond:c=>(c['vs.cam.won']||0)>=1, reward:3},
  {id:'world',      cat:'maestria', ico:'🌍', cond:(c,g)=>!!g.elite, reward:3},
  {id:'reflexes',   cat:'maestria', ico:'⚡', cond:(c,g)=>g.trainBest>=9, reward:2},
  // Carriera
  {id:'wins',       cat:'carriera', ico:'🏅', key:'bout.won',   tiers:[{at:10,reward:1},{at:50,reward:2},{at:150,reward:3}]},
  {id:'titles',     cat:'carriera', ico:'🏆', key:'tourn.won',  tiers:[{at:3,reward:1},{at:10,reward:2},{at:25,reward:3}]},
  {id:'touches',    cat:'carriera', ico:'🎯', key:'touch.for',  tiers:[{at:50,reward:1},{at:250,reward:2},{at:750,reward:3}]},
  {id:'streak',     cat:'carriera', ico:'🔗', cond:(c,g)=>g.bestStreak>=8, reward:2},
  // Collezione (solo archetipi del circuito: i boss dell'endless non sono richiesti)
  {id:'nemesis',    cat:'coll', ico:'☠️', cond:(c,g)=>['agg','att','fin','man','mur','vet','cam','imp'].every(id=>g.defeated[id]), reward:3},
  {id:'archivist',  cat:'coll', ico:'📓', cond:(c,g)=>['agg','att','fin','man','mur','vet','cam','imp'].every(id=>g.archive[id]&&g.archive[id].obs>=8), reward:2}
];
export const ACH_TOTAL=A.reduce((n,d)=>n+(d.tiers?d.tiers.length:1),0);
const MEDAL=['🥉','🥈','🥇'];

let _toast=null;
function pushToast(txt){ if(_toast) _toast(txt); }
function achName(def,tier){ return t('ach.'+def.id+'.name')+(tier>=0&&def.tiers.length>1?' '+MEDAL[tier]:''); }

function unlock(id,def,tier,silent){
  G.meta.ach[id]=Date.now();
  if(silent) return;
  const reward=tier>=0?def.tiers[tier].reward:def.reward;
  const gems=reward*BALANCE.ECON.GEM_ACH_MULT;
  G.pts+=reward; G.meta.gems=(G.meta.gems||0)+gems; sfx.badge();
  pushToast(t('ach.toast',{name:achName(def,tier),n:reward,g:gems}));
  saveMeta(); saveGame();
}
/* valuta tutti i trofei; silent=true → solo marcatura (sweep retroattivo) */
export function evaluate(silent){
  const c=G.counters, m=G.meta;
  for(const def of A){
    if(def.tiers){
      for(let k=0;k<def.tiers.length;k++){ const id=def.id+'.'+k;
        if(!m.ach[id] && (c[def.key]||0)>=def.tiers[k].at) unlock(id,def,k,silent); }
    } else if(!m.ach[def.id] && def.cond(c,G,m)) unlock(def.id,def,-1,silent);
  }
}
export function sweepSilent(){ evaluate(true); saveMeta(); }

export function achCount(){ let n=0; for(const id in G.meta.ach) n++; return n; }

/* vista pronta per la UI: righe per categoria con stato e progresso */
export function achievementView(){
  const c=G.counters, m=G.meta, rows=[];
  for(const def of A){
    const name=t('ach.'+def.id+'.name'), desc=t('ach.'+def.id+'.desc');
    if(def.tiers){
      let reached=-1; for(let k=0;k<def.tiers.length;k++) if(m.ach[def.id+'.'+k]) reached=k;
      const nextTier=def.tiers[reached+1];
      rows.push({ id:def.id, cat:def.cat, ico:def.ico, name, desc,
        done:reached===def.tiers.length-1,
        tier:reached>=0?MEDAL[Math.min(reached,2)]:'',
        progress: nextTier?{cur:Math.min(c[def.key]||0,nextTier.at),max:nextTier.at}:null });
    } else {
      rows.push({ id:def.id, cat:def.cat, ico:def.ico, name, desc, done:!!m.ach[def.id], tier:'', progress:null });
    }
  }
  return rows;
}

export function initAchievements(toastFn){
  _toast=toastFn;
  if(initAchievements._done) return; initAchievements._done=true;
  for(const type of TRACK_EVENTS) on(type,e=>{
    if(type==='tournament:won'&&G.weapon){ G.meta.wpnTourn[G.weapon]=true; }
    evaluate(false);
  });
}
