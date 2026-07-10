/* ============================================================
   === DAILY ===  sfida del giorno (F6). Un assalto fisso al
   giorno, generato in modo DETERMINISTICO dalla data:
   avversario, difficoltà, mutatori e seed uguali per tutti
   (payoff del determinismo di F1 — zero server).
   Retry liberi; il premio (◆+✦) solo alla prima vittoria.
   ============================================================ */
import { rngFrom, hashSeed } from './rng.js';
import { G } from './state.js';
import { ARCH, OPP_NAMES, OPP_PALS } from './archetypes.js';
import { MUTS, drawMuts } from './mutators.js';
import { newBout } from './combat.js';
import { t } from './i18n/index.js';

const POOL=['agg','att','fin','man','mur','vet','imp'];

export function todayKey(d){
  const dt=d?new Date(d):new Date();
  return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');
}
/* specifica del giorno: pura funzione di (data, arma) */
export function dailySpec(day,weapon){
  const rng=rngFrom(hashSeed('daily|'+day));
  const arch=POOL[(rng()*POOL.length)|0];
  const diff=Math.round((2.5+rng()*3.5)*10)/10;
  const nMuts=1+(rng()<0.4?1:0);
  const muts=drawMuts(rng,weapon,nMuts);
  const ni=(rng()*3)|0;
  const seed=(rng()*0x100000000)>>>0;
  return { arch, diff, muts, seed, ni };
}
export function ensureDaily(){
  const day=todayKey();
  if(G.daily.day!==day) G.daily={day,won:false,plays:0};
}
export function dailyDone(){ ensureDaily(); return G.daily.won; }
/* riga descrittiva per il menu «A Voi!» */
export function dailyLabel(){
  const sp=dailySpec(todayKey(),G.weapon);
  return t('daily.line',{arch:ARCH[sp.arch].nome,muts:sp.muts.map(m=>t('mut.'+m)).join(' + ')||'—'});
}
export function startDaily(){
  ensureDaily(); G.daily.plays++;
  const sp=dailySpec(G.daily.day,G.weapon);
  newBout({ arch:sp.arch, nome:OPP_NAMES[sp.arch][sp.ni], pal:OPP_PALS[sp.ni]||ARCH[sp.arch].pal,
    diff:sp.diff, muts:sp.muts, seed:sp.seed, daily:true, last:true });
}
