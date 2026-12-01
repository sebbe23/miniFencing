/* ============================================================
   === AIMODEL ===  modello dell'avversario (F3).
   L'IA osserva i tempi RISOLTI (mai il commit corrente) e:
   - trans/transC: conteggi azione-giocatore per contesto
     (fine: dist|prio|pressione|ultima azione · coarse: dist|prio),
     con decadimento → domina il comportamento recente;
   - tempi "bruciati": quali proprie azioni vengono punite;
   - EV: valore atteso di ogni mossa dalla MATRICE (i ribilanciamenti
     del combat ri-tarano l'IA gratis);
   - blend: w = (1−α)·personalità + α·softmax(EV), con α = alpha
     archetipo × curva tier × confidenza, cap AI_ALPHA_MAX (mai
     un oracolo); noise floor conservato in ai.js.
   - carry: memoria compressa tra i match (Veterano/Campione/rivale);
   - profilo del giocatore (per arma) → fantasma: un archetipo
     sintetico che gioca come te (hook online/F7).
   Fairness: i tell restano veritieri (a valle della scelta);
   nessuna inflazione di stat. Tutte le manopole in balance.js.
   ============================================================ */
import { BALANCE, rnd, clamp, measureBand } from './balance.js';
import { MATRIX, cellFor, flipCode, ACTS } from './data.js';
import { G } from './state.js';
import { on } from './events.js';
import { bonus } from './perks.js';

// misura personale del lato s (0 = giocatore): con le stature diverse, ognuno ha la sua
const distOf=(b,s=0)=>measureBand(b.pos[1]-b.pos[0], b.h?b.h[s]:null);
const bandOf=p=>p>=70?'h':p>=40?'m':'l';
const lastOf=arr=>arr.length?arr[arr.length-1]:'-';
const sum=o=>{ let s=0; for(const k in o) s+=o[k]; return s; };

/* contesto dal punto di vista del GIOCATORE (side 0): serve sia
   all'IA per predirlo, sia al profilo/fantasma per replicarlo */
export function ctxKeyOf(b){
  return distOf(b)+'|'+(b.prio===null?'n':b.prio)+'|'+bandOf(b.pressure[0])+'|'+lastOf(b.lastActs[0]);
}
export function coarseKeyOf(b){ return distOf(b)+'|'+(b.prio===null?'n':b.prio); }
/* stesso contesto ma dal punto di vista del lato 1 (per il fantasma) */
export function ghostCtxKey(b){
  const pr=b.prio===null?'n':(b.prio===1?0:1);
  return distOf(b,1)+'|'+pr+'|'+bandOf(b.pressure[1])+'|'+lastOf(b.lastActs[1]);
}

/* ---------- modello per assalto ---------- */
export function newModel(arch,carry){
  const m={ adapt:(arch&&arch.adapt)||{}, trans:{}, transC:{}, uses:{}, burnt:{}, samples:0, read:0, lastTop:null };
  if(carry&&carry.transC){ m.transC=JSON.parse(JSON.stringify(carry.transC)); m.samples=carry.samples||0; }
  return m;
}
function decayMap(o,d){ for(const k in o){ if(typeof o[k]==='object') decayMap(o[k],d); else { o[k]*=d; if(o[k]<0.05) delete o[k]; } } }

export function observe(m,e){
  if(!m) return;
  const d=m.adapt.decay!=null?m.adapt.decay:BALANCE.AI_DECAY;
  decayMap(m.trans,d); decayMap(m.transC,d); decayMap(m.uses,d); decayMap(m.burnt,d);
  m.samples=m.samples*d+1;
  const fine=e.ctxKey||'-', coarse=fine.split('|').slice(0,2).join('|');
  (m.trans[fine]=m.trans[fine]||{})[e.aL]=(m.trans[fine][e.aL]||0)+1;
  (m.transC[coarse]=m.transC[coarse]||{})[e.aL]=(m.transC[coarse][e.aL]||0)+1;
  m.uses[e.aR]=(m.uses[e.aR]||0)+1;
  if(e.ev&&e.ev.touch[0]) m.burnt[e.aR]=(m.burnt[e.aR]||0)+1;   // il giocatore ha punito questa mia azione
  // secondo ordine (Campione): sto venendo contro-letto sulle scelte del modello?
  if(m.lastTop&&e.aR===m.lastTop){ m.read=e.ev&&e.ev.touch[0]?m.read*0.8+1:m.read*0.9; }
  if(m.read>2.2){ decayMap(m.trans,0.7); decayMap(m.transC,0.7); m.read*=0.6; }  // letture stantie: dimentica in fretta
}

/* P(azione giocatore | contesto), Laplace + backoff sul contesto grosso */
export function predict(m,fine,coarse){
  const depth=m.adapt.depth||0, K=BALANCE.AI_LAPLACE;
  let src=depth>0?m.trans[fine]:null;
  if(!src||sum(src)<BALANCE.AI_MIN_SAMPLES) src=m.transC[coarse];
  if(!src) return null;
  const n=sum(src); if(n<BALANCE.AI_MIN_SAMPLES) return null;
  const P={};
  for(const a of ACTS) P[a]=((src[a]||0)+K)/(n+K*ACTS.length);
  return P;
}

/* ---------- payoff di MATRIX[a|m] dal punto di vista dell'IA (side 1) ---------- */
function contested2(code,b){ // EV della cella contesa per l'IA
  const P=BALANCE.P, s0=G.stats, s1=b.oppStats, foil=b.weapon==='fioretto';
  switch(code){
    case 'C:parata_R': return 2*clamp(P.parataVsAtt+s1.rif*P.parataRif+(foil?0.05:0),0,1)-1;
    case 'C:parata_L': return 1-2*clamp(P.parataVsAtt+s0.rif*P.parataRif+bonus('parata')+(foil?0.05:0),0,1);
    case 'C:ct_R':     return 2*clamp(P.ctVsAtt+s1.rif*P.ctRif+(b.weapon==='spada'?P.ctSpadaBonus:0),0,1)-1;
    case 'C:ct_L':     return 1-2*clamp(P.ctVsAtt+s0.rif*P.ctRif+bonus('ct')+(b.weapon==='spada'?P.ctSpadaBonus:0),0,1);
    case 'C:finta_L':  return 1-2*clamp(P.fintaVsParata+s0.tec*P.fintaTec-s1.rif*P.fintaDifRif+bonus('finta')+(foil?0.05:0),0,1);
    case 'C:finta_R':  return 2*clamp(P.fintaVsParata+s1.tec*P.fintaTec-s0.rif*P.fintaDifRif+(foil?0.05:0),0,1)-1;
    case 'C:ferro_R':  return 2*clamp(P.ferroVsFinta+s1.rif*P.ferroRif,0,1)-1;
    case 'C:ferro_L':  return 1-2*clamp(P.ferroVsFinta+s0.rif*P.ferroRif+bonus('ferro'),0,1);
    case 'C:ktpar_R':  return 2*clamp(P.ktParata+s1.rif*P.ktRif,0,1)-1;
    case 'C:ktpar_L':  return 1-2*clamp(P.ktParata+s0.rif*P.ktRif+bonus('parata'),0,1);
    case 'C:braccio_R': return clamp(P.braccioVsAtt+s1.rif*P.braccioRif,0,1);     // altrimenti doppia (EV 0 in spada)
    case 'C:braccio_L': return -clamp(P.braccioVsAtt+s0.rif*P.braccioRif,0,1);
    case 'C:braccioSF_R': { const p=clamp(P.braccioVsPasso+s1.rif*P.braccioRif,0,1); return p-0.5*(1-p); }   // se manca resto scoperto
    case 'C:braccioSF_L': { const p=clamp(P.braccioVsPasso+s0.rif*P.braccioRif,0,1); return 0.5*(1-p)-p; }
    case 'C:braccioF_R': return 2*clamp(P.braccioVsFinta+s1.tec*P.braccioTec,0,1)-1;
    case 'C:braccioF_L': return 1-2*clamp(P.braccioVsFinta+s0.tec*P.braccioTec,0,1);
    case 'C:ktba_R':   return clamp(P.ktBraccio+s1.rif*P.ktBraccioRif,0,1);
    case 'C:ktba_L':   return -clamp(P.ktBraccio+s0.rif*P.ktBraccioRif+bonus('parata'),0,1);
    case 'C:kt_R':     return 2*clamp(P.ktVsArr+s1.tec*P.ktTec,0,1)-1;
    case 'C:kt_L':     return 1-2*clamp(P.ktVsArr+s0.tec*P.ktTec+bonus('ct'),0,1);
  }
  return 0;
}
export function payoff(m,a,b){ // m = azione IA, a = azione giocatore
  let {code,flip}=cellFor(a,m); if(flip)code=flipCode(code);
  return evalCode(code,m,a,b);
}
function evalCode(code,m,a,b){
  if(code===undefined||code===null) return 0;
  if(code==='L') return -1;
  if(code==='R') return +1;
  if(code==='N') return 0;
  if(code==='MISS') return +0.5;     // il giocatore resta scoperto
  if(code==='MISS_R') return -0.5;   // io resto scoperto
  if(code==='V2') return 0;
  if(code.startsWith('V?')){
    const mm=code.match(/^V\?(.+):([^:]+)$/);
    const v=a==='RM'?b.missed[0]:b.missed[1];
    return evalCode(v?mm[1]:mm[2],m,a,b);
  }
  if(code==='D:L') return b.conv?-0.8:0;
  if(code==='D:R') return b.conv?+0.8:0;
  if(code==='D:I'){
    if(!b.conv) return 0;
    if(b.prio===1) return +0.8; if(b.prio===0) return -0.8;
    const dv=b.oppStats.vel-G.stats.vel; return dv>0?0.4:dv<0?-0.4:0;
  }
  if(code.startsWith('C:')) return contested2(code,b);
  return 0;
}

/* ---------- blend: pesi finali (o mossa forzata dal mixup) ---------- */
export function modelBlend(b,baseW,valid){
  const m=b.model; if(!m||BALANCE.AI_LEGACY) return null;
  const conf=m.samples/(m.samples+BALANCE.AI_CONF_K);
  const tierMul=clamp(BALANCE.AI_TIER_A+G.tier*BALANCE.AI_TIER_B,0,1);
  const alpha=Math.min(BALANCE.AI_ALPHA_MAX,(m.adapt.alpha!=null?m.adapt.alpha:0.25)*tierMul*conf);
  if(alpha<=0.01) return null;
  const P=predict(m,ctxKeyOf(b),coarseKeyOf(b));
  if(!P) return null;
  // EV per ogni mia mossa valida, meno la penalità dei tempi bruciati
  const ev={};
  for(const mv of valid){
    let e=0; for(const a of ACTS){ if(P[a]>0.001) e+=P[a]*payoff(mv,a,b); }
    e-=BALANCE.AI_BURNT*((m.burnt[mv]||0)/((m.uses[mv]||0)+1));
    ev[mv]=e;
  }
  const rank=[...valid].sort((x,y)=>ev[y]-ev[x]);
  m.lastTop=rank[0];
  // mixup (Campione): gioca la 2ª miglior EV per non farsi ridurre a tabella
  const mix=(m.adapt.mixup||0)*(1+Math.min(2,m.read));
  if(mix>0&&rank.length>1&&rnd()<mix) return {force:rank[1]};
  // softmax(EV) e blend con la personalità normalizzata
  const q={}; let qs=0;
  for(const mv of valid){ q[mv]=Math.exp(ev[mv]/BALANCE.AI_TEMP); qs+=q[mv]; }
  let bs=0; for(const mv of valid) bs+=Math.max(0,baseW[mv]||0);
  if(qs<=0||bs<=0) return null;
  const w={};
  for(const mv of valid) w[mv]=(1-alpha)*Math.max(0,baseW[mv]||0)/bs + alpha*q[mv]/qs;
  return {w,alpha};
}

/* ---------- carry tra i match (Veterano/Campione/rivale) ---------- */
function carryEligible(b){ return !!(b.model&&!b.opp.spar&&!b.lesson&&((b.arch.adapt&&b.arch.adapt.carry)||b.opp.rival)); }
export function carryFor(opp,arch){
  if(!((arch.adapt&&arch.adapt.carry)||opp.rival)) return null;
  return G.aimem[opp.arch]||null;
}
export function carryPut(b){
  if(!carryEligible(b)) return;
  const tc={}; // arrotonda e conserva solo il contesto grosso (≈1KB max)
  for(const k in b.model.transC){ tc[k]={}; for(const a in b.model.transC[k]){ const v=Math.round(b.model.transC[k][a]*10)/10; if(v>0.2) tc[k][a]=v; } }
  G.aimem[b.opp.arch]={transC:tc,samples:Math.min(6,Math.round(b.model.samples*10)/10)};
}

/* ---------- profilo del giocatore → fantasma ---------- */
function profileObserve(e){
  if(!G.profile) return;
  const p=G.profile;
  (p.trans[e.ctxKey]=p.trans[e.ctxKey]||{})[e.aL]=(p.trans[e.ctxKey][e.aL]||0)+1;
  p.n++;
  if(p.n%40===0) decayMap(p.trans,0.9);   // limite di crescita: dominano le abitudini recenti
}
export function ghostWeights(profile,key){
  const K=BALANCE.AI_LAPLACE;
  let src=profile.trans[key];
  if(!src||sum(src)<2){ // backoff sul contesto grosso aggregando
    const coarse=key.split('|').slice(0,2).join('|'); src={};
    for(const k in profile.trans){ if(k.startsWith(coarse+'|')) for(const a in profile.trans[k]) src[a]=(src[a]||0)+profile.trans[k][a]; }
  }
  const w={}; for(const a of ACTS) w[a]=(src[a]||0)+K*0.5;   // piccolo floor: mai del tutto prevedibile
  return w;
}
export function makeGhost(profile,opts){
  const o=opts||{};
  return { id:'ghost', ghost:true, profile, arma:o.arma||G.weapon,
    tellActs:[], tell:null, bias:o.bias||{},
    pal:o.pal||{suit:'#6a7aa8',trim:'#c9d2f0',mask:'#aeb6d0'},
    adapt:{alpha:0.15,decay:0.9,depth:0},
    base:()=>({AT:2,FA:1,PR:1.5,CT:0.8,PF:0.8,RM:0.5,SF:2,SB:1,BR:0}) }; // fallback se il profilo è vuoto
}

/* ---------- sottoscrizione al bus ---------- */
export function initAIModel(){
  if(initAIModel._done) return; initAIModel._done=true;
  on('turn:resolved',e=>{
    if(e.lesson||!G.bout) return;
    observe(G.bout.model,e);
    profileObserve(e);
  });
}
