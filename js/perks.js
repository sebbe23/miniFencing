/* ============================================================
   === PERKS ===  Scuola di scherma: perk, soglie stat, spesa
   Tutti gli effetti valgono solo per il giocatore (side 0).
   ============================================================ */
import { BALANCE } from './balance.js';
import { G } from './state.js';

export const PERKS={
  A1:{ ramo:'attacco', nome:'Punta viva',        costo:2, req:null,  ico:'➹',
       desc:'La finta inganna la parata +8%; frecciata +8%.' },
  A2:{ ramo:'attacco', nome:'Pressing',          costo:2, req:'A1',  ico:'⚡',
       desc:'Quando segni, l’avversario prende +25% di pressione.' },
  A3:{ ramo:'attacco', nome:'Furia',             costo:3, req:'A2',  ico:'🔥',
       desc:'Nelle doppie senza priorità assegnata, il punto è tuo.' },
  D1:{ ramo:'difesa',  nome:'Parata di misura',  costo:2, req:null,  ico:'⛨',
       desc:'La parata ferma l’attacco +8%.' },
  D2:{ ramo:'difesa',  nome:'Guardia di ferro',  costo:2, req:'D1',  ico:'⚙',
       desc:'La presa di ferro cattura la finta +12%.' },
  D3:{ ramo:'difesa',  nome:'Ripresa d’anticipo',costo:3, req:'D2',  ico:'↺',
       desc:'Da scoperto: parata in extremis e fuga +15%.' },
  M1:{ ramo:'mente',   nome:'Respiro profondo',  costo:2, req:null,  ico:'💨',
       desc:'Il respiro recupera 46 di pressione invece di 34.' },
  M2:{ ramo:'mente',   nome:'Terzo respiro',     costo:2, req:'M1',  ico:'🌬',
       desc:'3 respiri per assalto invece di 2.' },
  M3:{ ramo:'mente',   nome:'Occhio lungo',      costo:3, req:'M2',  ico:'👁',
       desc:'I tell restano visibili anche sotto pressione alta.' }
};
export const BRANCHES=[
  { id:'attacco', nome:'Attacco', ico:'⚔',  perks:['A1','A2','A3'] },
  { id:'difesa',  nome:'Difesa',  ico:'⛨',  perks:['D1','D2','D3'] },
  { id:'mente',   nome:'Mente',   ico:'◉',  perks:['M1','M2','M3'] }
];

/* soglie stat: bonus automatici e nominati */
export const THRESHOLDS={
  vel:[ {at:5, nome:'Scatto',          desc:'nel doppio passo avanti alla pari, l’iniziativa è tua'},
        {at:8, nome:'Gambe di molla',  desc:'marcia e frecciata +8%'} ],
  tec:[ {at:5, nome:'Punta precisa',   desc:'fuori bersaglio dimezzato'},
        {at:8, nome:'Mano di velluto', desc:'finte +5%'} ],
  rif:[ {at:5, nome:'Occhio pronto',   desc:'controtempo +6%'},
        {at:8, nome:'Riflessi felini', desc:'parate +5%'} ],
  con:[ {at:5, nome:'Calma di sala',   desc:'pressione subita −10%'},
        {at:8, nome:'Ghiaccio',        desc:'vai in affanno a 80 di pressione, non a 70'} ]
};

export function hasPerk(id){ return !!G.perks[id]; }
export function thrOn(stat,at){ return G.stats[stat]>=at; }
export function canBuy(id){
  const p=PERKS[id];
  return !!(p && !G.perks[id] && G.pts>=p.costo && (!p.req||G.perks[p.req]));
}
export function buyPerk(id){
  if(!canBuy(id)) return false;
  G.pts-=PERKS[id].costo; G.perks[id]=true;
  return true;
}
/* +1 stat (costo 1). Ritorna la soglia appena varcata (per il banner) o null. */
export function buyStat(k){
  if(G.pts<1) return {ok:false};
  G.pts--; G.stats[k]++;
  const cross=(THRESHOLDS[k]||[]).find(t=>t.at===G.stats[k])||null;
  return {ok:true, cross};
}

/* ---------- modificatori consultati da combat.js (solo side 0) ---------- */
export function bonus(key){
  let b=0;
  switch(key){
    case 'finta':  if(hasPerk('A1'))b+=0.08; if(thrOn('tec',8))b+=0.05; break;
    case 'fleche': if(hasPerk('A1'))b+=0.08; if(thrOn('vel',8))b+=0.08; break;
    case 'parata': if(hasPerk('D1'))b+=0.08; if(thrOn('rif',8))b+=0.05; break;
    case 'ferro':  if(hasPerk('D2'))b+=0.12; break;
    case 'ct':     if(thrOn('rif',5))b+=0.06; break;
    case 'esposto':if(hasPerk('D3'))b+=0.15; break;
  }
  return b;
}
export function pressTakenMul(side){ return side===0&&thrOn('con',5)?0.9:1; }
export function pressDealtMul(side){ return side===0&&hasPerk('A2')?1.25:1; }
export function breatheAmount(side){ return side===0&&hasPerk('M1')?-46:BALANCE.PRESSURE.breathe; }
export function breatheCount(side){ return side===0&&hasPerk('M2')?3:2; }
export function sogliaOf(side){ return side===0&&thrOn('con',8)?80:BALANCE.PRESSURE.soglia; }
export function offTargetMul(side){ return side===0&&thrOn('tec',5)?0.5:1; }
export function tellAlways(){ return hasPerk('M3'); }        // tell anche sopra soglia
export function winsAdvanceTie(){ return thrOn('vel',5); }   // SF|SF alla pari
export function furiaPrio(){ return hasPerk('A3'); }         // D:I senza priorità → giocatore
