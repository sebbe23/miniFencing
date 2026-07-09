/* ============================================================
   === RNG ===  PRNG con seed (mulberry32) e stream nominati.
   Regola permanente: un assalto è funzione pura di
   (stato iniziale, azioni di entrambi, seed dell'assalto).
   Il gameplay attinge dallo stream attivo ('bout' in pedana,
   'gen' altrove); il random cosmetico (audio, particelle)
   resta su Math.random e non tocca gli stream.
   ============================================================ */
function mulberry32(seed){
  let a=seed>>>0;
  return ()=>{
    a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
export function newSeed(){ return (Math.random()*0x100000000)>>>0; }
/* PRNG indipendente dallo stream attivo (settimanali, daily): non tocca il gameplay */
export function rngFrom(seed){ return mulberry32(seed>>>0); }
/* hash stringa → seed a 32 bit (per derivare un seed da una chiave-settimana/data) */
export function hashSeed(str){ let h=2166136261>>>0; for(let i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }

const streams={ gen:mulberry32(newSeed()) };
let active='gen';

export function seedStream(name,seed){ streams[name]=mulberry32(seed>>>0); }
export function useStream(name){ active=streams[name]?name:'gen'; }
export function activeStream(){ return active; }
/* estrae dallo stream attivo — è la `rnd` esportata da balance.js */
export function rndStream(){ return streams[active](); }
