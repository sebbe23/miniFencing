/* ============================================================
   === EVENTS ===  bus di gioco. Combat/carriera/scuola/allenamento
   emettono; track.js (contatori) e i sistemi futuri (achievement,
   settimanali, modello IA, ghost) si sottoscrivono.
   Eventi canonici: bout:start, turn:resolved, bout:end,
   tournament:won, pts:earned, pts:spent, stat:raised, perk:bought,
   lesson:done, train:end.
   ============================================================ */
const subs={};
export function on(type,fn){ (subs[type]||(subs[type]=[])).push(fn); }
export function off(type,fn){
  const l=subs[type]; if(!l) return;
  const i=l.indexOf(fn); if(i>=0) l.splice(i,1);
}
export function emit(type,payload){
  const l=subs[type]; if(!l) return;
  for(const f of l.slice()){ try{ f(payload); }catch(e){ /* un consumer rotto non ferma il gioco */ } }
}
