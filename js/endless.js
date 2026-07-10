/* ============================================================
   === ENDLESS ===  Pedana infinita (F6). Si sblocca da
   Campione del Mondo. Serie di incontri a difficoltà
   crescente: ogni 5 un MINI-BOSS, ogni 10 un BOSS; entrambi
   sono checkpoint (una sconfitta riporta lì, non a zero) e
   danno una ricompensa A SCELTA: ◆ o ✦.
   Il mini-boss «Lo Specchio» gioca il TUO profilo (ghost F3).
   ============================================================ */
import { BALANCE, rnd, pick } from './balance.js';
import { G } from './state.js';
import { ARCH, OPP_NAMES, OPP_PALS } from './archetypes.js';
import { makeGhost } from './aimodel.js';
import { drawMuts } from './mutators.js';
import { rngFrom, newSeed } from './rng.js';
import { newBout } from './combat.js';
import { show } from './ui.js';
import { t } from './i18n/index.js';

const POOL=['agg','att','fin','man','mur','vet','imp'];
const BOSSES=['ful','chi','cam'];

export const endlessUnlocked=()=>!!G.elite;
export function nextKind(n){ return n%10===0?'boss':n%5===0?'mini':'norm'; }

/* genera l'avversario dell'incontro n = streak+1 */
export function endlessOpp(){
  const n=G.endless.streak+1, kind=nextKind(n), E=BALANCE.ECON.ENDLESS;
  let archId, muts=[];
  if(kind==='boss') archId=BOSSES[(((n/10)|0)-1)%BOSSES.length];
  else if(kind==='mini') archId=((((n-5)/10)|0)%2===0)?'spe':'imp';
  else archId=pick(POOL);
  const diff=E.base+n*E.step+(kind==='boss'?1.5:kind==='mini'?0.8:0);
  const ni=(n+G.tier)%3;
  const opp={ arch:archId, nome:OPP_NAMES[archId][ni], pal:OPP_PALS[ni]||ARCH[archId].pal,
    diff:Math.round(diff*10)/10, endless:true, n, kind };
  if(kind!=='norm') opp.last=true;                    // gran serata su mini-boss e boss
  if(kind==='boss'){ opp.muts=drawMuts(rngFrom(newSeed()),G.weapon,1); opp.touches=BALANCE.TOUCHES; }
  if(archId==='spe'){
    opp.nome=t('endless.mirrorName',{name:G.name});
    if(G.profile&&G.profile.n>=20) opp.archObj=makeGhost(G.profile,{arma:G.weapon,pal:ARCH.spe.pal});
    opp.pal=ARCH.spe.pal;
  }
  return opp;
}
export function startEndless(){ newBout(endlessOpp()); }

/* ---------- schermata ---------- */
export function openEndless(){
  const n=G.endless.streak+1, kind=nextKind(n);
  document.getElementById('endStreak').textContent=G.endless.streak;
  document.getElementById('endCheck').textContent=G.endless.checkpoint;
  document.getElementById('endBest').textContent=G.endless.best;
  document.getElementById('endNext').innerHTML=t('endless.next',{n})+' — <b style="color:var(--brass)">'+
    t(kind==='boss'?'endless.kindBoss':kind==='mini'?'endless.kindMini':'endless.kindNorm')+'</b>'+
    '<br><span class="small">'+t('endless.hint')+'</span>';
  show('scrEndless');
}
