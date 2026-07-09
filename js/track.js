/* ============================================================
   === TRACK ===  contatori persistiti (G.counters), alimentati
   dal bus eventi. Base dati per achievement, obiettivi
   settimanali, stagioni e profilo giocatore (ghost).
   Chiavi piatte 'a.b.c'; le lezioni scriptate non contano.
   `deltasFor(type,e)` è puro: lo riusa anche l'accumulatore
   settimanale (weekly.js) per uno specchio azzerato ogni settimana.
   ============================================================ */
import { on } from './events.js';
import { G } from './state.js';

export function bump(key,n=1){ G.counters[key]=(G.counters[key]||0)+n; }
export function cnt(key){ return G.counters[key]||0; }
export function applyDeltas(map,deltas){ for(const [k,n] of deltas) map[k]=(map[k]||0)+n; }

/* delta di contatori per un evento (puro, nessun effetto collaterale) */
export function deltasFor(type,e){
  const d=[];
  if(type==='turn:resolved'){
    if(e.lesson) return d;
    d.push(['turn.total',1]); d.push(['turn.act.'+e.aL,1]);
    if(e.ev.touch[0]){ d.push(['touch.for',1]); d.push(['touch.for.act.'+e.aL,1]); }
    if(e.ev.touch[1]) d.push(['touch.against',1]);
    if(e.ev.touch[0]&&e.ev.touch[1]) d.push(['touch.double',1]);
    if(e.ev.off[0]) d.push(['touch.off',1]);
    if(e.ev.penalty===1) d.push(['touch.penalty.for',1]);
  } else if(type==='bout:end'){
    if(e.lesson) return d;
    if(e.spar){ if(e.won) d.push(['bout.spar.won',1]); return d; }
    d.push([e.won?'bout.won':'bout.lost',1]);
    if(!e.won){ d.push(['vs.'+e.arch+'.lost',1]); return d; }
    d.push(['bout.won.'+e.weapon,1]); d.push(['vs.'+e.arch+'.won',1]);
    if(e.score[1]===0) d.push(['bout.perfect',1]);
    // rimonta: a un punto dal ko a zero, poi vittoria
    let s0=0,s1=0,comeback=false;
    for(const tp of e.log){ if(tp.tL)s0++; if(tp.tR)s1++; if(s0===0&&s1>=e.touches-1) comeback=true; }
    if(comeback) d.push(['bout.comeback',1]);
    if(e.log.length&&e.log.every(tp=>!['AT','FA','RM'].includes(tp.aL))) d.push(['bout.noattack',1]);
  } else if(type==='tournament:won'){ d.push(['tourn.won',1]);
  } else if(type==='pts:earned'){ d.push(['pts.earned',e.n]);
  } else if(type==='pts:spent'){ d.push(['pts.spent',e.n]);
  } else if(type==='stat:raised'){ d.push(['stat.raised',1]);
  } else if(type==='perk:bought'){ d.push(['perk.bought',1]);
  } else if(type==='lesson:done'){ d.push(['lesson.done',1]);
  } else if(type==='train:end'){ d.push(['train.runs',1]); d.push(['train.hits',e.hits]); if(e.passed) d.push(['train.pass',1]); }
  return d;
}

export const TRACK_EVENTS=['turn:resolved','bout:end','tournament:won','pts:earned','pts:spent','stat:raised','perk:bought','lesson:done','train:end'];

export function initTrack(){
  if(initTrack._done) return; initTrack._done=true;
  for(const type of TRACK_EVENTS) on(type,e=>applyDeltas(G.counters,deltasFor(type,e)));
}
