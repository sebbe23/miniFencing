/* ============================================================
   === PERKS ===  Scuola di scherma: perk, soglie stat, spesa
   Tutti gli effetti valgono solo per il giocatore (side 0).
   ============================================================ */
import { BALANCE } from './balance.js';
import { G } from './state.js';
import { emit } from './events.js';
import { t } from './i18n/index.js';

/* nome/desc localizzati via getter (testi in js/i18n/);
   costo crescente col livello del ramo: 2 → 3 → 4 ◆ */
const perk=(id,ramo,costo,req,ico)=>({ ramo, costo, req, ico,
  get nome(){return t('perk.'+id+'.nome')}, get desc(){return t('perk.'+id+'.desc')} });
export const PERKS={
  A1:perk('A1','attacco',2,null,'➹'),
  A2:perk('A2','attacco',3,'A1','⚡'),
  A3:perk('A3','attacco',4,'A2','🔥'),
  D1:perk('D1','difesa',2,null,'⛨'),
  D2:perk('D2','difesa',3,'D1','⚙'),
  D3:perk('D3','difesa',4,'D2','↺'),
  M1:perk('M1','mente',2,null,'💨'),
  M2:perk('M2','mente',3,'M1','🌬'),
  M3:perk('M3','mente',4,'M2','👁')
};
export const BRANCHES=[
  { id:'attacco', get nome(){return t('branch.attacco')}, ico:'⚔',  perks:['A1','A2','A3'] },
  { id:'difesa',  get nome(){return t('branch.difesa')},  ico:'⛨',  perks:['D1','D2','D3'] },
  { id:'mente',   get nome(){return t('branch.mente')},   ico:'◉',  perks:['M1','M2','M3'] }
];

/* soglie stat: bonus automatici e nominati */
const thr=(stat,at)=>({ at,
  get nome(){return t('thr.'+stat+'.'+at+'.nome')}, get desc(){return t('thr.'+stat+'.'+at+'.desc')} });
export const THRESHOLDS={
  vel:[ thr('vel',5), thr('vel',8) ],
  tec:[ thr('tec',5), thr('tec',8) ],
  rif:[ thr('rif',5), thr('rif',8) ],
  con:[ thr('con',5), thr('con',8) ]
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
  emit('perk:bought',{id}); emit('pts:spent',{n:PERKS[id].costo,src:'perk'});
  return true;
}
/* costo ◆ del punto stat che porta al valore `next` (curva: 1 fino a 8, poi 2 e 3, cap 10) */
export function statCost(next){
  const E=BALANCE.ECON;
  return next<=8?E.STAT_BASE:next===9?E.STAT_9:E.STAT_10;
}
/* +1 stat (costo a curva). Ritorna la soglia appena varcata (per il banner) o null. */
export function buyStat(k){
  if(G.stats[k]>=BALANCE.ECON.STAT_CAP) return {ok:false,cap:true};
  const cost=statCost(G.stats[k]+1);
  if(G.pts<cost) return {ok:false};
  G.pts-=cost; G.stats[k]++;
  emit('stat:raised',{stat:k,val:G.stats[k]}); emit('pts:spent',{n:cost,src:'stat'});
  const cross=(THRESHOLDS[k]||[]).find(t=>t.at===G.stats[k])||null;
  return {ok:true, cross};
}
/* respec: rimborsa tutti i punti stat sopra il 3 al valore nominale, meno la tassa.
   I perk NON si respeccano: sono identità. */
export function respecRefund(){
  let refund=0;
  for(const k of ['vel','tec','rif','con']) for(let v=4;v<=G.stats[k];v++) refund+=statCost(v);
  return refund;
}
export function respecStats(){
  const refund=respecRefund(), net=refund-BALANCE.ECON.RESPEC_COST;
  if(net<=0) return {ok:false};
  G.stats={vel:3,tec:3,rif:3,con:3};
  G.pts+=net;
  emit('pts:spent',{n:BALANCE.ECON.RESPEC_COST,src:'respec'});
  return {ok:true, net};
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
