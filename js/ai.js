/* ============================================================
   === IA ===  scelta azione avversario e statistiche scalate
   ============================================================ */
import { BALANCE, rnd, pick } from './balance.js';
import { ARCH } from './archetypes.js';
import { G } from './state.js';
import { distOf, validActs } from './combat.js';
import { modelBlend, ghostWeights, ghostCtxKey } from './aimodel.js';

export function oppStats(opp){ // statistiche IA scalate da difficoltà
  const d=opp.diff, a=opp.archObj||ARCH[opp.arch]||{};
  const s={vel:3,tec:3,rif:3,con:3};
  for(const k in (a.bias||{})) s[k]+=a.bias[k];
  for(const k in s) s[k]=Math.round(s[k]+d*0.9);
  return s;
}

export function aiChoose(){
  const b=G.bout, gap=b.pos[1]-b.pos[0];
  const last=b.lastActs[0].slice(-6), all=b.lastActs[0];
  const atAll=all.filter(a=>a==='AT').length;
  const ctx={
    dist:distOf(1,b), prio:b.prio,               // la SUA misura (dipende dalla sua statura)
    danger:Math.min(distOf(1,b),distOf(0,b)),     // la misura più corta delle due: da lì in giù si rischia
    taller:(b.h?b.h[1]-b.h[0]:0),                 // cm in più (o in meno) del giocatore
    iMissed:b.missed[1], myPress:b.pressure[1],
    pisteLow: b.pos[1] >= (b.piste||BALANCE.PISTE)-3,
    heFeints: last.filter(a=>a==='FA').length>=2,
    heArrests: last.filter(a=>a==='CT').length>=2,
    heBinds: last.filter(a=>a==='PF').length>=2,
    heArms: last.filter(a=>a==='BA').length>=2,  // spada: cerca il braccio
    heAttacks: last.filter(a=>a==='AT').length>=2 || (atAll>=3 && atAll/Math.max(1,all.length)>=0.35),
    heParries: last.filter(a=>a==='PR').length>=3,
    // aspetta e basta: para e non attacca mai (chi alterna con l'attacco non si va a prendere)
    heWaits: last.filter(a=>a==='PR').length>=4 && !last.includes('AT')
  };
  const valid=validActs(1);
  // personalità di base: archetipo, oppure profilo del fantasma
  let w = b.arch.ghost ? ghostWeights(b.arch.profile, ghostCtxKey(b)) : b.arch.base(ctx);
  // in modalità legacy: vecchio contatore anti-spam (A/B col modello nuovo)
  if(BALANCE.AI_LEGACY){
    const adapt=(0.9+G.tier*0.5)*(b.arch.adaptMul||1);
    const last5=last.slice(-5);
    const spam={AT:'PR',FA:'CT',PR:'FA',CT:'KT',KT:'PF',PF:'AT',SB:'SF'};
    for(const a in spam){ if(last5.filter(x=>x===a).length>=3 && w[spam[a]]!=null) w[spam[a]]+=4*adapt; }
  }
  // risposte di scuola alle abitudini evidenti (regole tattiche; il fantasma resta fedele al profilo)
  if(!b.arch.ghost){
    // contro chi attacca sempre: parata; il ferro si fa anticipare, e a misura stretta arretrare non basta
    if(ctx.heAttacks&&ctx.dist<=2){ w.PR=(w.PR||0)+2; w.PF=(w.PF||0)*0.5; if(ctx.dist<=1) w.SB=(w.SB||0)*0.5; }
    // contro chi para sempre: finta o legamento, non l'attacco diretto
    // (aspettare chi aspetta non porta nulla: meno parate, arresti e controtempi)
    if(ctx.heParries){ if(ctx.dist<=2){ w.FA=(w.FA||0)+3; w.PF=(w.PF||0)+1.5; } w.AT=(w.AT||0)*0.5;
      for(const k of ['PR','CT','KT']) w[k]=(w[k]||0)*0.5; }
    // contro chi finge sempre: parata e controtempo ci cascano; meglio l'arresto o il ferro sulla finta
    if(ctx.heFeints&&ctx.dist<=2){ w.PR=(w.PR||0)*0.7; w.KT=(w.KT||0)*0.4; }
    // contro chi lega sempre il ferro: attacco sulla preparazione; parata, arresto e controtempo ci cascano
    if(ctx.heBinds&&ctx.dist<=2){ w.AT=(w.AT||0)+3; w.PR=(w.PR||0)*0.6; w.CT=(w.CT||0)*0.4; w.KT=(w.KT||0)*0.4; }
  }
  // misura per altezza: con stature diverse le due misure non coincidono
  if(!b.arch.ghost&&b.h&&b.h[0]!==b.h[1]){
    const his=distOf(0,b), mine=ctx.dist;
    if(mine<his&&mine>=2&&mine<=3){ w.AT=(w.AT||0)+2; w.CT=(w.CT||0)+1; w.SF=(w.SF||0)*0.5; }   // io arrivo, lui no: colpisci da lontano
    else if(mine>his){ w.SF=(w.SF||0)*0.6; w.SB=(w.SB||0)+1.5; w.PR=(w.PR||0)+1; if(ctx.taller<0) w.CT=(w.CT||0)+1; }   // lui arriva, io no: non camminargli addosso, aspettalo
    if(ctx.taller>=8&&mine<=1){ w.SB=(w.SB||0)+2; w.CT=(w.CT||0)+1; }                            // il lungo, troppo vicino, ritrova la distanza
    if(ctx.taller<=-8&&mine<=1){ w.AT=(w.AT||0)+1; w.FA=(w.FA||0)+1; w.SB=(w.SB||0)*0.6; }        // il basso, da vicino, è a casa
  }
  // colpo al braccio (spada): i lunghi lo usano di più; contro chi avanza o finge spesso, di più ancora
  if(valid.has('BA')&&!b.arch.ghost){
    let x=0.6+((b.arch.cm||0)>=185?0.8:0);
    if(last.filter(a=>a==='SF').length>=2) x+=2;
    if(ctx.heFeints) x+=1;
    if(ctx.heBinds) x*=0.3;
    w.BA=(w.BA||0)+x;
  }
  // contro chi cerca il braccio: niente passi dentro il suo ferro, controtempo o legamento, o rompi la misura
  if(ctx.heArms&&!b.arch.ghost){ w.SF=(w.SF||0)*0.4; w.KT=(w.KT||0)+2; w.PF=(w.PF||0)+2; w.SB=(w.SB||0)+1.5; }
  // esposto? punisci (regola tattica, non adattamento)
  if(b.exposed[0]){ w.AT=(w.AT||0)+4; w.PR=(w.PR||0)+2; }
  // modulazione per distanza (vincoli morbidi): non si para l'aria a fuori misura
  if(ctx.danger>=4){ for(const k of ['PR','CT','PF','KT','RM']) w[k]=0; w.SF=(w.SF||1)+2; }
  else if(ctx.danger===3){ for(const k of ['PR','CT','PF','KT','RM']) w[k]=(w[k]||0)*0.35; }
  // chi aspetta in parata si va a prendere: si entra in misura (poi finta), non si arretra né si attacca da lontano
  if(ctx.heWaits&&ctx.dist>=3&&!b.arch.ghost){ w.SF=(w.SF||0)+4; w.SB=(w.SB||0)*0.2; w.AT=(w.AT||0)*0.3;
    for(const k of ['PR','CT']) w[k]=(w[k]||0)*0.3; }
  if(ctx.heAttacks&&ctx.danger<=2) w.SF=(w.SF||0)*0.3; // non camminare addosso a chi attacca sempre
  if(ctx.heAttacks&&ctx.danger===3){ w.SF=(w.SF||0)*0.25; w.SB=(w.SB||0)+2.5; w.PR=(w.PR||0)+1.5; }
  // SPADA a misura di marcia: il passo avanti non dà priorità ed è il bersaglio dell'attacco in marcia.
  // Pazienza: aspettare in parata o in arresto (più forte nei lettori: Veterano, Campione)
  if(b.weapon==='spada'&&ctx.danger===3&&!b.arch.ghost&&!ctx.heWaits){
    const k=Math.min(2,b.arch.adaptMul||1);
    w.SF=(w.SF||0)*(1-0.3*k); w.PR=(w.PR||0)+0.6*k; w.CT=(w.CT||0)+0.6*k;
  }
  // set effettivo: rispetta la modulazione (niente resurrezione di azioni azzerate)
  const eff=[...valid].filter(a=>(w[a]||0)>0);
  const pool2=eff.length?eff:[...valid];
  // --- modello dell'avversario: fonde EV(matrice) con la personalità ---
  const blend=modelBlend(b,w,pool2);
  if(blend&&blend.force&&pool2.includes(blend.force)) return blend.force;
  if(blend&&blend.w) w=blend.w;
  // noise floor: ogni avversario resta esplorabile
  const noise=Math.max(BALANCE.AI_NOISE_MIN, (BALANCE.AI_NOISE_BASE-G.tier*BALANCE.AI_NOISE_STEP)*(b.arch.noiseMul||1));
  if(rnd()<noise){ let pool=pool2.filter(a=>a!=='BR');
    if(ctx.danger>=4) pool=pool.filter(a=>!['PR','CT'].includes(a));
    return pick(pool.length?pool:pool2); }
  let tot=0; const ws=[];
  for(const a of pool2){ const x=Math.max(0,w[a]||0); ws.push([a,x]); tot+=x; }
  if(tot<=0) return 'SB';
  let r=rnd()*tot;
  for(const[a,x]of ws){ r-=x; if(r<=0) return a; }
  return ws[ws.length-1][0];
}
