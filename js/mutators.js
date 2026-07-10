/* ============================================================
   === MUTATORS ===  regole speciali componibili (F6).
   Applicati a un assalto via opp.muts=[id,...]; gli effetti
   entrano in newBout (applyMuts) o nei punti dedicati di
   combat.js (nebbia, pesante). Pool consapevole dell'arma:
   «inversa» non ha senso in spada.
   ============================================================ */
import { BALANCE } from './balance.js';
import { t } from './i18n/index.js';

export const MUTS=[
  { id:'sudden',   ico:'☠',  ok:w=>true },          // 1 stoccata secca
  { id:'maratona', ico:'🏁', ok:w=>true },          // a 8 stoccate
  { id:'nebbia',   ico:'🌫', ok:w=>true },          // niente tell
  { id:'corta',    ico:'📏', ok:w=>true },          // pedana corta (10)
  { id:'pesante',  ico:'🏋', ok:w=>true },          // pressione ×1.5
  { id:'inversa',  ico:'🔃', ok:w=>w!=='spada' }    // convenzione ribaltata
];
export const hasMut=(b,id)=>!!(b&&b.muts&&b.muts.includes(id));
export const mutName=id=>t('mut.'+id);
export const mutIco=id=>(MUTS.find(m=>m.id===id)||{}).ico||'';
export function mutLine(muts){ return (muts||[]).map(id=>mutIco(id)+' '+mutName(id)).join(' · '); }

/* effetti strutturali a inizio assalto (chiamata da newBout, dopo il setup) */
export function applyMuts(b){
  if(!b.muts||!b.muts.length) return;
  if(hasMut(b,'sudden')) b.touches=1;
  else if(hasMut(b,'maratona')) b.touches=8;
  if(hasMut(b,'inversa')) b.conv=!b.conv;
  if(hasMut(b,'corta')){ b.piste=10; b.pos=[3,6]; b.startPos=[3,6]; }
}

/* estrazione di n mutatori compatibili con l'arma da un PRNG dato
   (deterministico se il chiamante passa un rng con seed) */
export function drawMuts(rng,weapon,n){
  let pool=MUTS.filter(m=>m.ok(weapon)).map(m=>m.id);
  const out=[];
  while(out.length<n&&pool.length){
    const id=pool[(rng()*pool.length)|0];
    out.push(id);
    pool=pool.filter(x=>x!==id&&!(id==='sudden'&&x==='maratona')&&!(id==='maratona'&&x==='sudden'));
  }
  return out;
}
