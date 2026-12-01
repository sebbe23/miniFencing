/* ============================================================
   === PERKS ===  Scuola di scherma: albero a rete, Stili, soglie stat
   Albero (0.0.4): centro «In guardia» + 4 rami (attacco N, gambe E,
   difesa S, mente O). Ogni ramo: ingresso → due vie (passiva → passiva →
   Stile). 4 ponti collegano rami vicini. Si compra un nodo se tocca un
   nodo già preso. Gli Stili cambiano una regola con un prezzo: in assalto
   se ne porta uno (due con un ramo completo).
   Tutti gli effetti valgono solo per il giocatore (side 0).
   ============================================================ */
import { BALANCE } from './balance.js';
import { G } from './state.js';
import { emit } from './events.js';
import { t } from './i18n/index.js';

/* ramo: angolo sul disegno (gradi, y verso il basso) */
export const RAMI={
  atk:{ ang:-90, col:'#ff6b5e', get nome(){return t('ramo.atk')} },
  gam:{ ang:0,   col:'#39d672', get nome(){return t('ramo.gam')} },
  dif:{ ang:90,  col:'#7fb4ff', get nome(){return t('ramo.dif')} },
  men:{ ang:180, col:'#c59bff', get nome(){return t('ramo.men')} }
};
export const RAMO_IDS=Object.keys(RAMI);
/* via: lato -1 guarda il ramo precedente in senso orario, +1 il successivo */
export const viaNome=(ramo,s)=>t('via.'+ramo+'.'+(s<0?'m':'p'));

/* t: 'c' centro · 0 ingresso · 1,2 passive · 3 Stile · 'p' ponte · 's' soglia di statistica */
const nd=(id,ramo,s,tier,costo,ico,extra)=>Object.assign({ id, ramo, s, t:tier, costo, ico,
  get nome(){return tier==='s'?t('thr.'+this.stat+'.'+this.at+'.nome'):t('node.'+id+'.nome')},
  get desc(){return tier==='s'?t('thr.'+this.stat+'.'+this.at+'.desc'):t('node.'+id+'.desc')},
  get prezzo(){return tier===3?t('node.'+id+'.prezzo'):''} }, extra||{});
export const PERKS={
  C:  nd('C',null,0,'c',0,'mask'),
  A0: nd('A0','atk',0,0,1,'sword'),
  A1: nd('A1','atk',1,1,2,'bolt'),   A2: nd('A2','atk',1,2,3,'bolt'),   AS1:nd('AS1','atk',1,3,4,'star'),
  A3: nd('A3','atk',-1,1,2,'sword'), A4: nd('A4','atk',-1,2,3,'sword'), AS2:nd('AS2','atk',-1,3,4,'star'),
  G0: nd('G0','gam',0,0,1,'foot'),
  G1: nd('G1','gam',-1,1,2,'foot'),  G2: nd('G2','gam',-1,2,3,'foot'),  GS1:nd('GS1','gam',-1,3,4,'star'),
  G3: nd('G3','gam',1,1,2,'foot'),   G4: nd('G4','gam',1,2,3,'foot'),   GS2:nd('GS2','gam',1,3,4,'star'),
  D0: nd('D0','dif',0,0,1,'shield'),
  D1: nd('D1','dif',-1,1,2,'shield'),D2: nd('D2','dif',-1,2,3,'shield'),DS1:nd('DS1','dif',-1,3,4,'star'),
  D3: nd('D3','dif',1,1,2,'ferro'),  D4: nd('D4','dif',1,2,3,'ferro'),  DS2:nd('DS2','dif',1,3,4,'star'),
  M0: nd('M0','men',0,0,1,'wind'),
  M1: nd('M1','men',-1,1,2,'wind'),  M2: nd('M2','men',-1,2,3,'clock'), MS1:nd('MS1','men',-1,3,4,'star'),
  M3: nd('M3','men',1,1,2,'eye'),    M4: nd('M4','men',1,2,3,'eye'),    MS2:nd('MS2','men',1,3,4,'star'),
  /* soglie delle statistiche: nodi sull'asse del ramo, chiedono la stat al livello */
  A5: nd('A5','atk',0,'s',1,'stat',{stat:'tec',at:5}), A8: nd('A8','atk',0,'s',2,'stat',{stat:'tec',at:8}),
  G5: nd('G5','gam',0,'s',1,'stat',{stat:'vel',at:5}), G8: nd('G8','gam',0,'s',2,'stat',{stat:'vel',at:8}),
  D5: nd('D5','dif',0,'s',1,'stat',{stat:'rif',at:5}), D8: nd('D8','dif',0,'s',2,'stat',{stat:'rif',at:8}),
  M5: nd('M5','men',0,'s',1,'stat',{stat:'con',at:5}), M8: nd('M8','men',0,'s',2,'stat',{stat:'con',at:8}),
  P1: nd('P1','ponte',0,'p',3,'bridge',{ang:-45, rami:['atk','gam'], adj:['A2','G2']}),
  P2: nd('P2','ponte',0,'p',3,'bridge',{ang:45,  rami:['gam','dif'], adj:['G4','D2']}),
  P3: nd('P3','ponte',0,'p',3,'bridge',{ang:135, rami:['dif','men'], adj:['D4','M2']}),
  P4: nd('P4','ponte',0,'p',3,'bridge',{ang:-135,rami:['men','atk'], adj:['M4','A4']})
};
export const NODE_IDS=Object.keys(PERKS);
export const isStile=id=>!!PERKS[id]&&PERKS[id].t===3;
/* posizioni sul disegno (centro 0,0; raggio esterno ~186) */
{ const R=[54,100,144,186], SPR=[0,20,24,24], rad=d=>d*Math.PI/180;
  for(const p of Object.values(PERKS)){
    if(p.t==='c'){ p.x=0; p.y=0; continue; }
    if(p.t==='p'){ p.x=150*Math.cos(rad(p.ang)); p.y=150*Math.sin(rad(p.ang)); continue; }
    if(p.t==='s'){ const r=p.at===5?120:166, a=rad(RAMI[p.ramo].ang); p.x=r*Math.cos(a); p.y=r*Math.sin(a); continue; }
    const a=RAMI[p.ramo].ang+p.s*SPR[p.t];
    p.x=R[p.t]*Math.cos(rad(a)); p.y=R[p.t]*Math.sin(rad(a));
  }
}
/* archi e adiacenze */
export const EDGES=[];
export const ADJ=Object.fromEntries(NODE_IDS.map(id=>[id,new Set()]));
{ const link=(a,b)=>{ EDGES.push([a,b]); ADJ[a].add(b); ADJ[b].add(a); };
  const find=(r,s,tier)=>Object.values(PERKS).find(p=>p.ramo===r&&p.t===tier&&(tier===0||p.s===s)).id;
  for(const r of RAMO_IDS){
    link('C',find(r,0,0));
    for(const s of [-1,1]){ link(find(r,0,0),find(r,s,1)); link(find(r,s,1),find(r,s,2)); link(find(r,s,2),find(r,s,3)); }
    const s5=Object.values(PERKS).find(p=>p.ramo===r&&p.t==='s'&&p.at===5).id;
    const s8=Object.values(PERKS).find(p=>p.ramo===r&&p.t==='s'&&p.at===8).id;
    link(find(r,0,0),s5); link(s5,s8);
  }
  for(const p of Object.values(PERKS)) if(p.t==='p') p.adj.forEach(a=>link(p.id,a));
}
export const TREE_TOTAL=Object.values(PERKS).reduce((s,p)=>s+p.costo,0);   // 100 ◆
export const NODES_TOTAL=NODE_IDS.length-1;                                 // 40 (senza il centro)

/* gradi: per numero di nodi presi */
export const GRADI=[[0,'allievo'],[6,'schermidore'],[15,'istruttore'],[25,'maestro'],[40,'granmaestro']];
export function nodesOwned(){ return Object.keys(G.perks).filter(id=>PERKS[id]&&id!=='C').length; }
export function gradoOf(n=nodesOwned()){
  let i=0; GRADI.forEach((g,k)=>{ if(n>=g[0]) i=k; });
  return { i, id:GRADI[i][1], get nome(){return t('grado.'+GRADI[i][1])},
    next:GRADI[i+1]?{at:GRADI[i+1][0], get nome(){return t('grado.'+GRADI[i+1][1])}}:null };
}
export function ramoDone(r){ return Object.values(PERKS).every(p=>p.ramo!==r||G.perks[p.id]); }
export function stileSlots(){ return 1+(RAMO_IDS.some(ramoDone)?1:0); }

/* soglie stat: nodi dell'albero (si imparano quando la stat arriva al livello) */
export const THRESHOLDS={vel:[],tec:[],rif:[],con:[]};
for(const p of Object.values(PERKS)) if(p.t==='s') THRESHOLDS[p.stat].push(p);
for(const k in THRESHOLDS) THRESHOLDS[k].sort((a,b)=>a.at-b.at);
export const thrNode=(stat,at)=>THRESHOLDS[stat].find(p=>p.at===at);

/* il centro è sempre preso */
export function hasPerk(id){ return id==='C'||!!G.perks[id]; }
/* uno Stile vale solo se è nello slot */
export function stileOn(id){ return !!G.perks[id] && (G.stili||[]).includes(id); }
/* passiva attiva: le passive sempre, gli Stili solo se portati in pedana */
export function on(id){ return isStile(id)?stileOn(id):hasPerk(id); }
/* soglia attiva: nodo preso e statistica ancora al livello (il respec la spegne finché non risali) */
export function thrOn(stat,at){ const n=thrNode(stat,at); return !!n && !!G.perks[n.id] && G.stats[stat]>=at; }
export function reachable(id){ return [...ADJ[id]].some(hasPerk); }
export function statOk(id){ const p=PERKS[id]; return p.t!=='s'||G.stats[p.stat]>=p.at; }
export function canBuy(id){
  const p=PERKS[id];
  return !!(p && id!=='C' && !G.perks[id] && G.pts>=p.costo && reachable(id) && statOk(id));
}
export function buyPerk(id){
  if(!canBuy(id)) return false;
  G.pts-=PERKS[id].costo; G.perks[id]=true;
  // il primo Stile va subito nello slot libero
  if(isStile(id)){ G.stili=G.stili||[]; if(G.stili.length<stileSlots()) G.stili.push(id); }
  emit('perk:bought',{id}); emit('pts:spent',{n:PERKS[id].costo,src:'perk'});
  return true;
}
/* porta/togli uno Stile dallo slot (gratis, fuori dall'assalto) */
export function toggleStile(id){
  if(!isStile(id)||!G.perks[id]) return false;
  G.stili=(G.stili||[]).filter(x=>G.perks[x]);
  if(G.stili.includes(id)){ G.stili=G.stili.filter(x=>x!==id); return true; }
  if(G.stili.length>=stileSlots()) G.stili.shift();
  G.stili.push(id); return true;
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
   I nodi dell'albero NON si respeccano: sono identità. */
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

/* ---------- modificatori consultati da combat.js / aimodel.js (solo side 0) ----------
   bonus(): parte FISSA (sempre vera), usata anche dall'IA per stimare le celle.
   I bonus di situazione (primo attacco, misura, linea di fondo…) li calcola
   combat.js a ogni tempo con situ(). */
export function bonus(key){
  let b=0;
  switch(key){
    case 'finta':  if(on('A3'))b+=0.08; if(thrOn('tec',8))b+=0.05; if(stileOn('DS2'))b-=0.08; break;
    case 'fleche': if(on('A3'))b+=0.08; if(thrOn('vel',8))b+=0.08; break;
    case 'parata': if(on('D1'))b+=0.08; if(thrOn('rif',8))b+=0.05; if(stileOn('AS2'))b-=0.10; break;
    case 'ferro':  if(on('D3'))b+=0.12; break;
    case 'ct':     if(thrOn('rif',5))b+=0.06; break;
    case 'esposto':if(on('P2'))b+=0.15; break;
    case 'reach':  if(on('G0'))b+=0.08; break;
  }
  return b;
}
export function pressTakenMul(side){ return side!==0?1:(thrOn('con',5)?0.9:1)*(stileOn('AS1')?1.2:1); }
export function pressDealtMul(side){ return side===0&&on('A1')?1.25:1; }
export function breatheAmount(side){ return side===0&&on('M0')?-46:BALANCE.PRESSURE.breathe; }
export function breatheCount(side){ if(side!==0) return 2; if(stileOn('MS1')) return 1; return on('M1')?3:2; }
export function sogliaOf(side){ return side===0&&thrOn('con',8)?80:BALANCE.PRESSURE.soglia; }
export function pressureCap(side){ return side===0&&stileOn('MS1')?sogliaOf(0)-1:BALANCE.PRESSURE.max; }
export function offTargetMul(side){ return side===0&&thrOn('tec',5)?0.5:1; }
export function tellAlways(){ return on('M3'); }            // tell anche sopra soglia
export function winsAdvanceTie(){ return thrOn('vel',5); }   // SF|SF alla pari
export function furiaPrio(){ return stileOn('AS1'); }        // D:I senza priorità → giocatore

/* bonus di situazione del tempo corrente per il giocatore.
   b = assalto, aL = azione del giocatore, d0 = distanza a inizio tempo.
   att: riduce la riuscita delle difese avversarie contro il tuo attacco;
   par/ct/finta/ferro: si sommano alla tua riuscita nelle celle contese. */
export function situ(b,aL,d0){
  const s={att:0,par:0,ct:0,finta:0,ferro:0};
  const pk=b.pk||{};
  const attacking=aL==='AT'||aL==='FA';
  if(on('A0')&&attacking&&!pk.atk1) s.att+=0.10;                         // Primo tempo
  if(on('A4')&&aL==='AT'&&pk.sec) s.att+=0.15;                           // Seconda intenzione
  if(aL==='AT'&&d0===3){ if(on('G1')) s.att+=0.10; if(stileOn('GS1')) s.att+=0.20; }   // Allungo / Freccia
  if(stileOn('GS1')&&attacking&&d0===0) s.att-=0.10;                      // prezzo di Freccia
  if(stileOn('GS2')&&attacking&&(d0===1||d0===2)) s.att-=0.05;            // prezzo di Gioco di gambe
  if(stileOn('DS1')){ const v=b.pos[0]<=2?0.15:-0.05; s.par+=v; s.ct+=v; } // Spalle al muro
  if(on('P4')&&aL==='FA'){ const la=b.lastActs[0], n=la.length;           // Invito (lastActs già include il tempo corrente)
    if(n>=3&&la[n-2]==='PR'&&la[n-3]==='PR') s.finta+=0.12; }
  return s;
}
export function flecheSitu(d0){ let v=0; if(d0===3){ if(on('G1'))v+=0.10; if(stileOn('GS1'))v+=0.20; } return v; }
