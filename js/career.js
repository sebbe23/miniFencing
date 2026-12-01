/* ============================================================
   === CARRIERA ===  circuiti, tornei, tabellone, rivale
   ============================================================ */
import { BALANCE, rnd } from './balance.js';
import { ARCH, OPP_NAMES, OPP_PALS } from './archetypes.js';
import { G } from './state.js';
import { t } from './i18n/index.js';

export const CIRCUITS=[
  { get nome(){return t('circ.0')}, tornei:2, incontri:3, pool:['agg','att','fin'],                   theme:'palestra' },
  { get nome(){return t('circ.1')}, tornei:2, incontri:4, pool:['agg','att','fin','man','mur'],       theme:'palazzetto' },
  { get nome(){return t('circ.2')}, tornei:2, incontri:4, pool:['agg','att','fin','man','mur','vet','imp'], theme:'arena' }
];
export function currentCircuit(){ return CIRCUITS[Math.min(G.circuit,CIRCUITS.length-1)]; }
export function roundName(i,tot){ return [t('round.0'),t('round.1'),t('round.2'),t('round.3')].slice(-tot)[i]; }

export function newBracket(){
  const c=currentCircuit();
  const pool=c.pool.slice();
  const opps=[];
  for(let i=0;i<c.incontri;i++){
    const last=i===c.incontri-1;
    const champHere=G.elite&&last;                 // finale élite: sempre Il Campione
    const rivalHere=!!G.rival&&(G.elite ? i===c.incontri-2 : last); // in élite il rivale scende in semifinale
    let archId;
    if(champHere) archId='cam';
    else if(rivalHere) archId=G.rival.arch;
    else{
      if(!pool.length) pool.push(...c.pool);
      archId=pool.splice((rnd()*pool.length)|0,1)[0];
    }
    const ni=(G.tier+i)%3;
    const o={ arch:archId, nome:OPP_NAMES[archId][ni],
      pal:OPP_PALS[ni]||ARCH[archId].pal, diff:i + G.tier*BALANCE.TIER_DIFF };
    if(rivalHere){ o.nome=G.rival.nome; o.pal=G.rival.pal; o.diff+=1; o.rival=true; }
    if(champHere){ o.pal=ARCH.cam.pal; o.diff+=1.5; }
    if(last) o.last=true;                  // finale: sfondo e musica da gran serata
    if(last&&G.circuit>=2) o.touches=10;   // finale internazionale: 10 stoccate
    opps.push(o);
  }
  G.bracket={round:0,results:[],opps,energy:BALANCE.FATIGUE.start};   // energia della giornata di gara
}

/* nodi del percorso carriera, derivati dai contatori (nessuno stato extra):
   tutto ciò che precede il puntatore (circuit,tourn) è vinto. */
export function careerNodes(){
  const nodes=[];
  for(let ci=0;ci<CIRCUITS.length;ci++){
    const c=CIRCUITS[ci];
    for(let t=0;t<c.tornei;t++){
      let state='locked';
      if(G.elite||ci<G.circuit||(ci===G.circuit&&t<G.tourn)) state='won';
      else if(ci===G.circuit&&t===G.tourn) state='current';
      nodes.push({circuit:ci,tourn:t,nome:c.nome,pool:c.pool,incontri:c.incontri,state,
        finale10:ci>=2, rival:!!G.rival&&state==='current'});
    }
  }
  nodes.push({elite:true,nome:t('brk.eyebrowElite'),pool:CIRCUITS[2].pool.concat('cam'),
    incontri:CIRCUITS[2].incontri, state:G.elite?'current':'locked',
    finale10:true, titoliElite:Math.max(0,G.titles-6), rival:!!G.rival&&G.elite});
  return nodes;
}

/* dopo una finale vinta: aggiorna titoli e progressione.
   Ritorna il tipo di traguardo: 'torneo' | 'circuito' | 'mondo'. */
export function advanceCareer(){
  G.titles++; G.tier++; // il bracket completato resta per il podio; lo azzera chi riparte
  const c=currentCircuit();
  G.tourn++;
  if(G.tourn>=c.tornei){
    if(G.circuit<CIRCUITS.length-1){ G.circuit++; G.tourn=0; return 'circuito'; }
    G.tourn=c.tornei-1;              // circuito élite: si resta all'internazionale
    if(!G.elite){ G.elite=true; return 'mondo'; }
  }
  return 'torneo';
}
