/* ============================================================
   === META ===  stato GLOBALE fra i 3 slot arma (chiave a parte
   'minifencing.meta'): achievement sbloccati, flag cross-arma,
   stato dei settimanali. Non fa parte del save per-arma e non
   viene azzerato da resetCareer.
   ============================================================ */
import { G } from './state.js';

const KEY='minifencing.meta';
const VERSION=2;   // v2: gems ✦ + owned (negozio) + wk.spar/wk.train (rubinetti settimanali)

export function emptyMeta(){ return { v:VERSION, ach:{}, wpnTourn:{}, gems:0, owned:{}, mutSeen:{}, wk:{week:null,counts:{},claimed:{},spar:{},train:0} }; }

export function loadMeta(){
  try{
    const raw=localStorage.getItem(KEY);
    const m=raw?JSON.parse(raw):null;
    G.meta = (m&&typeof m==='object') ? Object.assign(emptyMeta(),m) : emptyMeta();
    if(!G.meta.wk) G.meta.wk={week:null,counts:{},claimed:{},spar:{},train:0};
    if(!G.meta.wk.spar) G.meta.wk.spar={};
    if(!G.meta.ach) G.meta.ach={};
    if(!G.meta.wpnTourn) G.meta.wpnTourn={};
    if(!G.meta.owned) G.meta.owned={};
    if(!G.meta.mutSeen) G.meta.mutSeen={};
    if(typeof G.meta.gems!=='number') G.meta.gems=0;
    G.meta.v=VERSION;
  }catch(e){ G.meta=emptyMeta(); }
  return G.meta;
}
export function saveMeta(){
  try{ localStorage.setItem(KEY, JSON.stringify(G.meta)); }catch(e){ /* quota: si gioca senza persistere la meta */ }
}
