/* ============================================================
   === COMBAT ===  assalto, turni simultanei, convenzione
   ============================================================ */
import { BALANCE, rnd, clamp, measureBand, heightEdge } from './balance.js';
import { seedStream, useStream, newSeed } from './rng.js';
import { emit } from './events.js';
import { ACT_INFO, WEAPONS, cellFor, flipCode } from './data.js';
import { ARCH } from './archetypes.js';
import { G } from './state.js';
import { aiChoose, oppStats } from './ai.js';
import { newModel, carryFor, carryPut, ctxKeyOf } from './aimodel.js';
import { applyMuts, hasMut } from './mutators.js';
import { seasonResult } from './season.js';
import { saveMeta } from './meta.js';
import { show, setVerdict, refreshBoutUI, openSummary, showPause } from './ui.js';
import { saveGame } from './save.js';
import { sfx, heartbeat, music } from './audio.js';
import { boutMusicName, boutThemeId } from './themes.js';
import { bonus, pressTakenMul, pressDealtMul, breatheAmount, breatheCount,
         sogliaOf, offTargetMul, tellAlways, winsAdvanceTie, furiaPrio,
         on, stileOn, situ, flecheSitu, pressureCap } from './perks.js';
import { t } from './i18n/index.js';

export function distLbl(d){ return t('dist.'+d); }
export function gapToDist(g){ return clamp(g-1,0,4); }   // fascia di chi ha l'allungo medio (178 cm)
/* misura personale del lato s: la distanza è una sola, la misura dipende dall'allungo di chi tira */
export function distOf(s,b=G.bout){ return measureBand(b.pos[1]-b.pos[0], b.h?b.h[s]:null); }
/* statura dell'avversario: tipica dell'archetipo ± qualche cm, deterministica dal seed dell'assalto */
export function oppHeight(opp,a,seed){
  const K=BALANCE.HEIGHT;
  if(opp.cm) return opp.cm;                       // fantasma / incontri con statura fissata
  if(opp.arch==='spe'||(a&&(a.cm===null||a.ghost))) return G.height||K.base;   // Lo Specchio / fantasma: la tua statura
  const base=(a&&a.cm)||K.base, v=((seed>>>5)%(2*K.vary+1))-K.vary;
  return clamp(base+v,K.min-5,K.max+5);
}

export function newBout(opp){
  const a=opp.archObj||ARCH[opp.arch];   // archObj: fantasma (F7) o archetipo sintetico
  const seed=(opp.seed!=null?opp.seed:newSeed())>>>0;   // opp.seed: daily/ghost/replay
  G.bout={
    opp, arch:a, oppStats:oppStats(opp), seed,
    model:newModel(a,carryFor(opp,a)),   // modello dell'avversario (F3)
    weapon:G.weapon, conv:WEAPONS[G.weapon].conv,
    h:[G.height||BALANCE.HEIGHT.base, oppHeight(opp,a,seed)],   // stature in cm: misura personale
    touches:opp.touches||BALANCE.TOUCHES,
    piste:BALANCE.PISTE, muts:opp.muts?opp.muts.slice():[],
    startPos:BALANCE.START_POS.slice(),
    score:[0,0], pos:BALANCE.START_POS.slice(),
    prio:null,                       // 0 = giocatore (sinistra), 1 = avversario
    missed:[false,false], exposed:[false,false],
    pressure:[0,0], consecTaken:[0,0], breathe:[breatheCount(0),breatheCount(1)],
    lastActs:[[],[]],                // storico azioni (per IA adattiva e archivio)
    log:[],                          // un record per tempo (riepilogo di fine assalto)
    phase:'intro', timerT0:0, timerDur:BALANCE.TIMER[G.weapon]*(a.timerMul||1),
    aiChoice:null, tellOn:false, tellType:null,
    anim:null, lamps:[null,null],    // 'hit' | 'off'
    verdict:'', round:0,
    /* passive dell'albero (solo giocatore): memoria fra un tempo e l'altro */
    pk:{ atk1:false, sec:false, pa:false, cr:false, hit1:false, seen:false }
  };
  applyMuts(G.bout);   // regole speciali (stoccate, convenzione, pedana corta)
  { const K=BALANCE.CLOCK, B=G.bout; B.clock=Math.max(K.min,K.perTouch*B.touches);   // secondi di scherma
    // tempi: a 10 stoccate due tempi da 3:00, a 15 tre; in sciabola niente tempi, pausa a metà stoccate
    B.nPer=B.touches>=15?3:B.touches>=10?2:1; B.period=1;
    if(B.nPer>1&&B.weapon!=='sciabola') B.clock=K.period;
    else if(B.nPer>1){ B.nPer=1; B.sabreBreak=Math.ceil(B.touches/2); }
    B.quiet=0; B.offN=[0,0]; B.pcards=[0,0]; B.cards=[[],[]];
    // fatica: solo negli assalti del torneo di carriera
    const career=!!G.bracket&&!opp.spar&&!opp.daily&&!opp.season&&!opp.endless;
    B.en=career?(G.bracket.energy??BALANCE.FATIGUE.start):null; }
  G.bout.overtime=false; G.bout.lotPrio=null; G.bout.winner=null;
  // i mutatori visti almeno una volta entrano nel glossario
  let mutNew=false;
  for(const m of G.bout.muts){ if(!G.meta.mutSeen[m]){ G.meta.mutSeen[m]=true; mutNew=true; } }
  if(mutNew) saveMeta();
  seedStream('bout',seed); useStream('bout');
  G.seedLog.push(seed); if(G.seedLog.length>20) G.seedLog.shift();
  emit('bout:start',{arch:opp.arch,weapon:G.weapon,seed,spar:!!opp.spar});
  show('scrBout');
  document.getElementById('scoutPanel').hidden=true;   // il taccuino si riapre a richiesta
  setVerdict(opp.rival?t('cmb.rival',{name:G.name,opp:opp.nome}):t('cmb.intro'));
  G.bout.anim={type:'salute',t0:performance.now(),dur:1500};
  setTimeout(()=>{ if(G.bout) startChoose(); },1600);
  refreshBoutUI();
}
export function playerStats(){ return G.stats; }
export function statOf(side,k){
  if(side===1) return G.bout.oppStats[k];
  const b=G.bout, F=BALANCE.FATIGUE;   // stremato (energia sotto 25): la velocità conta un punto in meno
  return k==='vel'&&b&&b.en!=null&&b.en<F.low2 ? G.stats[k]-F.velMalus : G.stats[k];
}
/* minuto di pausa: si torna sulle linee, si respira, il maestro legge l'avversario */
const ANSWER={AT:'PR',FA:'CT',PR:'FA',CT:'KT',KT:'PF',PF:'AT',RM:'PR',SF:'AT',SB:'SF',BR:'AT',BA:'PF',HS:'AT'};
function takePause(b,ev,NAME){
  const K=BALANCE.PAUSE, PR=BALANCE.PRESSURE;
  b.pos=b.startPos.slice(); b.missed=[false,false]; b.exposed=[false,false]; b.prio=null;
  for(const s of [0,1]){ b.pressure[s]=clamp(b.pressure[s]-K.press,0,PR.max); b.breathe[s]+=K.breathe; }
  if(b.en!=null) b.en=clamp(b.en+K.energy,0,100);
  const cnt={}; for(const a of b.lastActs[1]) if(a!=='HS') cnt[a]=(cnt[a]||0)+1;
  const top=Object.entries(cnt).sort((x,y)=>y[1]-x[1])[0], tot=b.lastActs[1].length;
  let ans=top?ANSWER[top[0]]:'PR'; if(ans==='AT'&&b.weapon==='spada'&&top&&top[0]==='SF') ans='BA';
  const tip=top?t('pause.tip',{act:ACT_INFO[top[0]].n,n:top[1],tot,ans:ACT_INFO[ans].n}):t('pause.tipNone');
  ev.pause={tip,score:b.score.slice(),period:b.period||2};
  ev.txt+=' '+t('cmb.pause',{tip});
}

/* ---------- fase di scelta ---------- */
export function validActs(side){
  const b=G.bout, d=distOf(side,b);
  const v=new Set(['PR','CT','SB','BR']);
  if(d>=1) v.add('SF');
  if(d>=1&&d<=2){ v.add('AT'); v.add('FA'); v.add('PF'); v.add('KT'); v.add('RM'); }
  else if(d===3){ v.add('AT'); }                 // marcia / frecciata
  else if(d===0){ v.add('AT'); v.add('PF'); v.add('RM'); }
  if(b.weapon==='spada'&&(d===2||d===3)) v.add('BA');   // colpo al braccio: solo spada, braccio teso da lontano
  if((side===0?b.breathe[0]:b.breathe[1])<=0) v.delete('BR');
  return v;
}
/* hook per la lezione col maestro (registrati da tutorial.js) */
export const hooks={ lessonChoose:null, lessonNext:null };

export function startChoose(){
  const b=G.bout; b.phase='choose';
  music(boutMusicName());   // tema del circuito, o tensione su finale/match point (idempotente)
  if(!b.lesson&&!b.mpCued&&b.score.some(s=>s>=b.touches-1)){ b.mpCued=true; sfx.cue(); }
  if(b.lesson&&hooks.lessonChoose){
    b.aiChoice=hooks.lessonChoose(b);   // azione scriptata + istruzioni a schermo
    b.tellOn=false; b.tellType=null; b.chooseDur=9999;
  } else {
    // l'IA sceglie SUBITO: così il tell è veritiero
    b.aiChoice=aiChoose();
    const la=b.lastActs[1], n=la.length;
    const taccuino = on('M4') && n>=2 && la[n-1]===la[n-2] && la[n-1]===b.aiChoice;   // «Taccuino»: alla terza ripetizione
    const showTell = b.arch.tellActs.includes(b.aiChoice)
          && !hasMut(b,'nebbia')                            // mutatore «Nebbia»: mai tell
          && (taccuino || rnd() < BALANCE.TELL_SHOW(G.tier)*(b.arch.tellMul||1))
          && (b.pressure[0] < sogliaOf(0) || tellAlways() || taccuino); // in affanno i tell spariscono (salvo «Occhio lungo»)
    b.tellOn=showTell; b.tellType=b.arch.tell;
    let dur=b.timerDur;
    const freddo = on('M2') && (b.overtime || b.score.some(x=>x>=b.touches-1));   // «Sangue freddo»
    if(b.pressure[0]>sogliaOf(0) && !freddo) dur*=0.7;  // pressione: timer −30%
    if(stileOn('MS2')) dur*=0.8;                        // prezzo di «Preveggenza»
    if(b.en!=null&&b.en<BALANCE.FATIGUE.low1) dur*=BALANCE.FATIGUE.timerMul;   // stanco: meno tempo per scegliere
    b.chooseDur=dur;
    // «Preveggenza»: la prima volta sotto di 2 stoccate vedi la sua prossima azione
    if(stileOn('MS2') && !b.pk.seen && b.score[1]-b.score[0]>=2){
      b.pk.seen=true; setVerdict(t('cmb.preveggenza',{act:ACT_INFO[b.aiChoice].n}));
    }
  }
  b.timerT0=performance.now(); b.lastTickSec=null;
  heartbeat(!b.lesson&&b.pressure[0]>sogliaOf(0));
  document.getElementById('scrBout').classList.add('choosing');
  refreshBoutUI();
}

/* ---------- risoluzione del tempo ---------- */
export function playerAct(a){
  const b=G.bout;
  if(!b||b.phase!=='choose') return;
  if(a!=='HS'&&!validActs(0).has(a)) return;
  if(b.lessonAllow&&!b.lessonAllow.includes(a)) return; // la lezione guida i tasti (anche da tastiera)
  b.phase='resolve';
  document.getElementById('scrBout').classList.remove('choosing');
  refreshBoutUI();
  resolveTurn(a, b.aiChoice);
}
export function isValidRemise(side){ return G.bout.missed[side]; }

export function resolveTurn(aL,aR){
  const b=G.bout, P=BALANCE.P;
  heartbeat(false);
  const ctxKey=ctxKeyOf(b);   // contesto PRE-risoluzione: com'era quando il giocatore ha scelto
  b.lastActs[0].push(aL); b.lastActs[1].push(aR);
  // archivio: osserva l'azione dell'avversario (il maestro della lezione non si scheda)
  const ar=G.archive[b.arch.id]; if(ar){ ar.obs++; ar.counts[aR]=(ar.counts[aR]||0)+1; }
  if(aL==='BR') b.breathe[0]--; if(aR==='BR') b.breathe[1]--;

  const ev={touch:[false,false],off:[false,false],annul:false,penalty:null,txt:'',prio:b.prio,moves:[0,0]};
  const wasExposed=b.exposed.slice(); b.exposed=[false,false];
  const wasMissed=b.missed.slice();  b.missed=[false,false];
  const dS=[distOf(0,b),distOf(1,b)];   // misura personale di ognuno, prima del movimento
  /* vantaggio d'allungo del lato s sull'altro (k: ct/reach/fuga in BALANCE.HEIGHT); il più basso usa −edge */
  const hEdge=(s,k)=> b.h&&!b.lesson ? heightEdge(b.h[s],b.h[1-s],BALANCE.HEIGHT[k]) : 0;
  const S = b.lesson ? {att:0,par:0,ct:0,finta:0,ferro:0} : situ(b,aL,dS[0]);   // passive di situazione (giocatore)
  const pk = b.pk || (b.pk={});

  /* 1 — movimento: i passi si applicano sempre */
  if(aL==='SF') ev.moves[0]=+1; if(aL==='SB') ev.moves[0]=-1;
  if(aR==='SF') ev.moves[1]=-1; if(aR==='SB') ev.moves[1]=+1; // destra avanza verso sinistra
  // iniziativa dal passo avanti: vale per il tempo SUCCESSIVO (attacco in marcia),
  // poi scade. Nella scherma vera la priorità non si «accumula» stando fermi.
  let gained=null;
  if(aL==='SF'&&aR!=='SF') gained=0;
  if(aR==='SF'&&aL!=='SF') gained=1;
  if(aL==='SF'&&aR==='SF') gained = statOf(0,'vel')>statOf(1,'vel')?0:statOf(1,'vel')>statOf(0,'vel')?1:(winsAdvanceTie()?0:null);
  // la presa di ferro dà priorità nel suo tempo (le celle D:L/D:R la codificano già)
  if(aL==='PF'&&aR!=='PF') ev.prio=0; if(aR==='PF'&&aL!=='PF') ev.prio=1;

  /* 2 — caso speciale: punizione dell'ESPOSTO (affondo fallito al tempo prima) */
  let code=null, special=null;
  const offAtt=['AT','FA','PR']; // PR = la "risposta" sull'esposto
  if(wasExposed[0]&&offAtt.includes(aR)&&!['SB','PR'].includes(aL)){
    if(aL==='RM'&&wasMissed[0]){ code='punishVsRemise_R'; } else { special='punish_R'; }
  } else if(wasExposed[1]&&offAtt.includes(aL)&&!['SB','PR'].includes(aR)){
    if(aR==='RM'&&wasMissed[1]){ code='punishVsRemise_L'; } else { special='punish_L'; }
  } else if(wasExposed[0]&&offAtt.includes(aR)&&aL==='SB'){
    special = (rnd()<P.fugaEsposto+statOf(0,'rif')*P.fugaRif+bonus('esposto')+hEdge(1,'fuga'))?'escape_L':'punish_R';
  } else if(wasExposed[1]&&offAtt.includes(aL)&&aR==='SB'){
    special = (rnd()<P.fugaEsposto+statOf(1,'rif')*P.fugaRif-(pk.cr?0.15:0)+hEdge(0,'fuga'))?'escape_R':'punish_L';
  } else if(wasExposed[0]&&offAtt.includes(aR)&&aL==='PR'){
    special = (rnd()<P.parataEsposto+statOf(0,'rif')*P.parataRif+bonus('esposto'))?'parryback_L':'punish_R';
  } else if(wasExposed[1]&&offAtt.includes(aL)&&aR==='PR'){
    special = (rnd()<P.parataEsposto+statOf(1,'rif')*P.parataRif-(pk.cr?0.15:0))?'parryback_R':'punish_L';
  }

  /* 3 — matrice (se nessun caso speciale) */
  if(!special&&!code){
    let {code:c,flip}=cellFor(aL,aR); if(flip)c=flipCode(c);
    // 'V?a:b' — validità della remise di chi la gioca
    if(c&&c.startsWith('V?')){
      const m=c.match(/^V\?(.+):([^:]+)$/);
      const remSide = aL==='RM'?0:1;
      c = wasMissed[remSide]?m[1]:m[2];
    }
    if(c==='V2'){ // remise contro remise
      const v0=wasMissed[0],v1=wasMissed[1];
      c = v0&&v1?'D:I': v0?'L': v1?'R':'N';
    }
    code=c;
    // «Cavatore»: la presa di ferro avversaria non cattura mai: la lama si cava, tempo nullo
    if(stileOn('AS2')&&aR==='PF'&&['FA','PR','CT','KT','RM'].includes(aL)&&(code==='C:ferro_R'||code==='R')){ code='N'; special='cava'; }
  }

  /* 4 — celle contese: le stat decidono (nella lezione l'esito è scriptato) */
  const roll = b.lesson ? () => (b.lessonLuck ?? 0) : rnd;
  function contested(c){
    switch(c){
      // _R = cella vinta dall'avversario se riesce: il tuo attacco (S.att) la rende più difficile
      case 'C:parata_R':{ let p=P.parataVsAtt+statOf(1,'rif')*P.parataRif-S.att; if(b.weapon==='fioretto')p+=0.05; return roll()<p?'R*':'L'; }
      case 'C:parata_L':{ let p=P.parataVsAtt+statOf(0,'rif')*P.parataRif+bonus('parata')+S.par; if(b.weapon==='fioretto')p+=0.05; return roll()<p?'L*':'R'; }
      case 'C:ct_R':{ let p=P.ctVsAtt+statOf(1,'rif')*P.ctRif+(b.weapon==='spada'?P.ctSpadaBonus:0)-S.att+hEdge(1,'ct'); return roll()<p?'R':'L'; }
      case 'C:ct_L':{ let p=P.ctVsAtt+statOf(0,'rif')*P.ctRif+bonus('ct')+S.ct+(b.weapon==='spada'?P.ctSpadaBonus:0)+hEdge(0,'ct'); return roll()<p?'L':'R'; }
      case 'C:finta_L':{ let p=P.fintaVsParata+statOf(0,'tec')*P.fintaTec-statOf(1,'rif')*P.fintaDifRif+bonus('finta')+S.finta+S.att+(b.weapon==='fioretto'?0.05:0); return roll()<p?'L~':'R*'; }
      case 'C:finta_R':{ let p=P.fintaVsParata+statOf(1,'tec')*P.fintaTec-statOf(0,'rif')*P.fintaDifRif-S.par+(b.weapon==='fioretto'?0.05:0); return roll()<p?'R~':'L*'; }
      case 'C:ferro_R':{ let p=P.ferroVsFinta+statOf(1,'rif')*P.ferroRif-S.att; return roll()<p?'R':'L'; }
      case 'C:ferro_L':{ let p=P.ferroVsFinta+statOf(0,'rif')*P.ferroRif+bonus('ferro')+S.ferro; return roll()<p?'L':'R'; }
      case 'C:ktpar_R':{ let p=P.ktParata+statOf(1,'rif')*P.ktRif-S.att; return roll()<p?'R*':'L'; }
      case 'C:ktpar_L':{ let p=P.ktParata+statOf(0,'rif')*P.ktRif+bonus('parata')+S.ct; return roll()<p?'L*':'R'; }
      case 'C:braccio_L':{ if(dS[1]===3) return roll()<P.braccioVsMarcia+statOf(0,'rif')*P.braccioRif+hEdge(0,'reach')?'L':'R'; const p=P.braccioVsAtt+statOf(0,'rif')*P.braccioRif+hEdge(0,'ct'); return roll()<p?'L':'D:I'; }
      case 'C:braccio_R':{ if(dS[0]===3) return roll()<P.braccioVsMarcia+statOf(1,'rif')*P.braccioRif+hEdge(1,'reach')?'R':'L'; const p=P.braccioVsAtt+statOf(1,'rif')*P.braccioRif+hEdge(1,'ct'); return roll()<p?'R':'D:I'; }
      case 'C:braccioSF_L':{ const p=P.braccioVsPasso+statOf(0,'rif')*P.braccioRif+hEdge(0,'reach'); return roll()<p?'L':'MISS'; }
      case 'C:braccioSF_R':{ const p=P.braccioVsPasso+statOf(1,'rif')*P.braccioRif+hEdge(1,'reach'); return roll()<p?'R':'MISS_R'; }
      case 'C:braccioF_L':{ const p=P.braccioVsFinta+statOf(0,'tec')*P.braccioTec; return roll()<p?'L':'R'; }
      case 'C:braccioF_R':{ const p=P.braccioVsFinta+statOf(1,'tec')*P.braccioTec; return roll()<p?'R':'L'; }
      case 'C:ktba_R':{ const p=P.ktBraccio+statOf(1,'rif')*P.ktBraccioRif; return roll()<p?'R*':'N'; }
      case 'C:ktba_L':{ const p=P.ktBraccio+statOf(0,'rif')*P.ktBraccioRif+bonus('parata'); return roll()<p?'L*':'N'; }
      case 'C:kt_R':{ let p=P.ktVsArr+statOf(1,'tec')*P.ktTec; return roll()<p?'R*':'L'; }
      case 'C:kt_L':{ let p=P.ktVsArr+statOf(0,'tec')*P.ktTec+bonus('ct')+S.ct; return roll()<p?'L*':'R'; }
    }
    return c;
  }
  let tag='';
  if(code&&code.startsWith('C:')){ code=contested(code); if(code.endsWith('*')){tag='parata';code=code[0];} if(code.endsWith('~')){tag='finta';code=code[0];} }
  if(!special&&((aL==='BA'&&code==='L')||(aR==='BA'&&code==='R'))) tag=(aL==='SF'||aR==='SF')&&rnd()<0.3?'piede':'braccio';

  /* 4b — attacco contro passo indietro a misura stretta: l'affondo copre il passo
     (la «rottura di misura» funziona solo da misura d'allungo in su) */
  if(!special&&!b.lesson){
    const tired=s=>s===0&&b.en!=null&&b.en<BALANCE.FATIGUE.low1?BALANCE.FATIGUE.reachMalus:0;   // stanco: affondo più corto
    const reach=s=>rnd()<P.reachStretta+statOf(s,'vel')*P.reachVel+(s===0?bonus('reach'):0)+hEdge(s,'reach')-tired(s);
    if(code==='MISS'&&dS[0]<=1&&['AT','FA','PF'].includes(aL)&&aR==='SB'&&reach(0)) code='L';
    else if(code==='MISS_R'&&dS[1]<=1&&['AT','FA','PF'].includes(aR)&&aL==='SB'&&!on('G3')&&reach(1)) code='R';   // «Rottura»: il tuo passo indietro rompe sempre
  }
  /* «Passo-affondo»: dopo il tuo passo avanti su cui lui ha arretrato, il tuo attacco non va a vuoto netto */
  if(!special&&!b.lesson&&pk.pa&&code==='MISS'&&['AT','FA'].includes(aL)&&rnd()<0.55) code='L';

  /* 5 — frecciata / marcia da misura 3 */
  if((code==='L'||code==='D:I')&&['AT'].includes(aL)&&dS[0]===3&&!special){
    if(b.weapon==='sciabola'){
      if(rnd()>=P.flecheBase+statOf(0,'vel')*P.flecheVel+bonus('fleche')+flecheSitu(dS[0])){ code='MISS'; tag='frecciata'; } else tag='frecciata';
    } else { ev.moves[0]+=1; tag='marcia'; }
  }
  if((code==='R'||code==='D:I')&&['AT'].includes(aR)&&dS[1]===3&&!special){
    if(b.weapon==='sciabola'){
      if(rnd()>=P.flecheBase+statOf(1,'vel')*P.flecheVel){ code='MISS_R'; tag='frecciata'; } else tag='frecciata';
    } else { ev.moves[1]-=1; tag='marcia'; }
  }

  /* 6 — esiti */
  const NAME=s=>t(s===0?'cmb.side0':'cmb.side1');
  const an=a=>ACT_INFO[a].n;
  let baseTxt=t('cmb.base',{l:an(aL),r:an(aR)});
  if(special==='punish_L'||special==='punish_R'){
    const w=special.endsWith('_L')?0:1;
    ev.touch[w]=true; ev.prioAward=w;
    baseTxt=t('cmb.punishBase',{a:w===0?an(aL):an(aR)});
    ev.txt=t('cmb.touch',{base:baseTxt,who:NAME(w)});
  } else if(special==='cava'){
    ev.txt=t('cmb.cava',{base:baseTxt});
  } else if(special==='escape_L'||special==='escape_R'){
    ev.txt=t('cmb.escape');
  } else if(special==='parryback_L'||special==='parryback_R'){
    const w=special.endsWith('_L')?0:1; ev.touch[w]=true; ev.prioAward=w; tag='parata';
    ev.txt=t('cmb.parryback',{who:NAME(w)});
  } else switch(true){
    case code==='punishVsRemise_R':{ // risposta contro remise: priorità alla risposta
      if(b.conv){ ev.touch[1]=true; ev.txt=t('cmb.remiseVsRip',{rem:t('cmb.side0lc'),who:NAME(1)}); }
      else { ev.touch[0]=ev.touch[1]=true; ev.txt=t('cmb.remiseVsRipEpee'); }
      break; }
    case code==='punishVsRemise_L':{
      if(b.conv){ ev.touch[0]=true; ev.txt=t('cmb.remiseVsRip',{rem:t('cmb.side1lc'),who:NAME(0)}); }
      else { ev.touch[0]=ev.touch[1]=true; ev.txt=t('cmb.remiseVsRipEpee'); }
      break; }
    case code==='L'||code==='R':{
      const w=code==='L'?0:1; ev.touch[w]=true; ev.prioAward=w;
      const key=tag==='parata'?'cmb.touchParata':tag==='finta'?'cmb.touchFinta':tag==='frecciata'?'cmb.touchFrecciata':tag==='braccio'?'cmb.touchBraccio':tag==='piede'?'cmb.touchPiede':'cmb.touch';
      ev.txt=t(key,{base:baseTxt,who:NAME(w)});
      break; }
    case code==='MISS'||code==='MISS_R':{
      const w=code==='MISS'?0:1;       // chi ha mancato
      b.missed[w]=true; b.exposed[w]=true;
      // l'affondo fallito ti lascia a misura stretta, scoperto
      if(w===0){ ev.moves[0]+= (aR==='SB'?2:1); } else { ev.moves[1]-= (aL==='SB'?2:1); }
      ev.txt=t('cmb.miss',{base:baseTxt,who:t(w===0?'cmb.side0lc':'cmb.side1lc')});
      break; }
    case code==='D:L'||code==='D:R'||code==='D:I':{
      let pr;
      if(code==='D:L')pr=0; else if(code==='D:R')pr=1;
      else { pr=ev.prio;
        // «Attacco sulla preparazione»: lui ha appena preso l'iniziativa col passo avanti, il tuo attacco gliela toglie
        if(on('P1')&&b.prio===1&&['AT','FA'].includes(aL)) pr=0;
        if(pr===null) pr = furiaPrio()?0:statOf(0,'vel')>statOf(1,'vel')?0:statOf(1,'vel')>statOf(0,'vel')?1:null; }
      // SPADA, attacco sulla presa di ferro: chi cava la lama nel tempo della
      // preparazione arriva prima (colpo singolo); altrimenti è una doppia
      const prepAtt = (code==='D:L'&&aR==='PF'&&aL!=='RM') ? 0 : (code==='D:R'&&aL==='PF'&&aR!=='RM') ? 1 : null;
      if(!b.conv&&prepAtt!==null&&rnd()<P.cavazioneSpada+statOf(prepAtt,'vel')*P.cavVel){
        ev.touch[prepAtt]=true; ev.prioAward=prepAtt;
        ev.txt=t('cmb.cavazione',{base:baseTxt,who:NAME(prepAtt)});
      } else if(!b.conv){ // SPADA: niente convenzione
        ev.touch[0]=ev.touch[1]=true;
        if((b.score[0]===b.touches-1&&b.score[1]===b.touches-1)||b.overtime){
          ev.annul=true; ev.touch=[false,false];
          ev.txt=t('cmb.doubleAnnul',{base:baseTxt,n:b.touches-1});
        } else ev.txt=t('cmb.doubleBoth',{base:baseTxt});
      } else if(pr===null){
        ev.txt=t('cmb.simul',{base:baseTxt});
      } else {
        ev.touch[pr]=true; ev.prioAward=pr; ev.dblFrom=1-pr;   // anche l'altro ha toccato (conta se il primo è fuori bersaglio in sciabola)
        const why = code==='D:I' ? t('cmb.whyInit')
          : (aL==='RM'||aR==='RM') ? t('cmb.whyRemise')   // l'azione d'offesa ha priorità sulla rimessa
          : (aL==='PF'||aR==='PF') ? t('cmb.whyPrep')     // attacco sulla preparazione (presa di ferro)
          : t('cmb.whyInit');
        ev.txt=t('cmb.doublePrio',{base:baseTxt,why,who:NAME(pr)});
      }
      break; }
    default: { // 'N'
      if(aL==='SF'&&aR==='SF') ev.txt=t('cmb.bothAdvance');
      else if(aL==='SB'&&aR==='SB') ev.txt=t('cmb.bothRetreat');
      else if(aL==='BR'||aR==='BR') ev.txt=t('cmb.breather',{base:baseTxt});
      else ev.txt=t('cmb.nothing',{base:baseTxt});
    }
  }

  /* 7 — fuori bersaglio (fioretto: alt; sciabola: a vuoto) — mai nella lezione */
  if(b.conv&&!b.lesson){
    const offP=Math.max(0,BALANCE.OFFTARGET[b.weapon]);
    for(const s of [0,1]){
      if(ev.touch[s]&&!ev.annul){
        if(s===0&&tag==='parata'&&on('D2')) continue;   // «Risposta di picco»: la risposta dopo la parata è sempre a bersaglio
        const p=Math.max(0, offP - statOf(s,'tec')*BALANCE.tecOff)*offTargetMul(s);
        if(rnd()<p){
          ev.touch[s]=false; ev.off[s]=true;
          ev.txt=t(b.weapon==='fioretto'?'cmb.offFioretto':'cmb.offSciabola',{who:NAME(s)});
          // SCIABOLA: il colpo fuori bersaglio non si accende e la frase continua:
          // se anche l'altro ha toccato, il suo colpo (se valido) vale
          if(b.weapon==='sciabola'&&ev.dblFrom===1-s){
            const o=1-s, po=Math.max(0, offP - statOf(o,'tec')*BALANCE.tecOff)*offTargetMul(o);
            if(rnd()>=po){ ev.touch[o]=true; ev.prioAward=o; ev.txt=t('cmb.offSciabolaOther',{who:NAME(s),other:NAME(o)}); }
          }
          break;
        }
      }
    }
  }

  /* 8 — movimento e pedana */
  const posFrom=b.pos.slice();   // per l'animazione: da dove partono i tiratori
  b.pos[0]=b.pos[0]+ev.moves[0];
  b.pos[1]=b.pos[1]+ev.moves[1];
  /* 8a — corpo a corpo: in fioretto e sciabola è un'infrazione di chi l'ha provocato (avanzando o
     affondando addosso). Alt: la sua stoccata non vale, cartellino giallo, poi rosso (stoccata all'altro).
     In spada è permesso: alt e si riparte. Se lo provocano tutti e due, nessun cartellino. */
  if(b.pos[1]-b.pos[0]<1&&b.conv&&!b.lesson){
    const f0=ev.moves[0]>0, f1=ev.moves[1]<0, prov= f0&&!f1?0 : f1&&!f0?1 : null;
    if(prov!==null){
      const cards=b.cards||(b.cards=[[],[]]), k=cards[prov].length?'r':'y', o=1-prov;
      cards[prov].push(k); ev.card={side:prov,k};
      ev.touch[prov]=false; ev.off[prov]=false;
      if(k==='r'){ ev.touch[o]=true; ev.prioAward=o; }
      ev.txt=t(k==='y'?'cmb.cardY':'cmb.cardR',{who:NAME(prov),other:NAME(o)});
      b.pos=posFrom.slice();                      // l'arbitro li rimette dove erano prima del tempo
    }
  }
  if(b.pos[1]-b.pos[0]<1){ const mid=(b.pos[0]+b.pos[1])/2; b.pos[0]=Math.floor(mid); b.pos[1]=b.pos[0]+1; }
  if(b.pos[0]<0){ ev.penalty=0; ev.touch=[false,true]; ev.off=[false,false]; ev.txt=t('cmb.penalty',{who:NAME(0),other:NAME(1)}); }
  if(b.pos[1]>b.piste-1){ ev.penalty=1; ev.touch=[true,false]; ev.off=[false,false]; ev.txt=t('cmb.penalty',{who:NAME(1),other:NAME(0)}); }
  b.pos[0]=clamp(b.pos[0],0,b.piste-2);
  b.pos[1]=clamp(b.pos[1],1,b.piste-1);
  const posTo=b.pos.slice();     // dove avviene l'azione (prima del rientro in guardia dopo la stoccata)

  /* 9 — punteggio, pressione, priorità */
  const PR=BALANCE.PRESSURE;
  let scored=false;
  for(const s of [0,1]) if(ev.touch[s]){
    b.score[s]++; scored=true;
    b.consecTaken[s]=0; b.consecTaken[1-s]++;
    b.pressure[s]=clamp(b.pressure[s]+PR.onScore,0,PR.max);
    let gain=PR.onHit+(b.consecTaken[1-s]>1?PR.consec*(b.consecTaken[1-s]-1):0);
    if(b.score[s]===4&&b.score[1-s]<4) gain+=PR.trailingAt4;
    gain*=Math.max(0.3,1-statOf(1-s,'con')*PR.concRiduzione);
    gain*=pressTakenMul(1-s)*pressDealtMul(s);
    if(hasMut(b,'pesante')) gain*=BALANCE.MUT_PESANTE;   // «Ferro pesante»
    if(1-s===0&&b.en!=null&&b.en<BALANCE.FATIGUE.low2) gain*=BALANCE.FATIGUE.pressMul;   // stremato: la pressione sale prima
    if(s===1&&!pk.hit1){ pk.hit1=true; if(on('D0')) gain*=0.5; }   // «Guardia chiusa»: la prima stoccata subita pesa la metà
    b.pressure[1-s]=clamp(b.pressure[1-s]+gain,0,PR.max);
  }
  if(!b.lesson){
    // «Serie»: alla seconda stoccata di fila l'avversario perde un respiro
    if(ev.touch[0]&&!ev.touch[1]&&b.consecTaken[1]===2&&on('A2')&&b.breathe[1]>0) b.breathe[1]--;
    // «Respiro in guardia»: ogni tua parata riuscita ti toglie 8 di pressione
    if(ev.touch[0]&&tag==='parata'&&on('P3')) b.pressure[0]=clamp(b.pressure[0]-8,0,PR.max);
    // «Morsa»: la tua presa di ferro che segna o cattura la finta
    if(stileOn('DS2')&&aL==='PF'&&ev.touch[0]){ b.pressure[1]=clamp(b.pressure[1]+12,0,PR.max); b.pressure[0]=clamp(b.pressure[0]-8,0,PR.max); }
    // «Gioco di gambe»: rompi la misura e lui va a vuoto
    if(stileOn('GS2')&&aL==='SB'&&b.missed[1]) b.pressure[1]=clamp(b.pressure[1]+10,0,PR.max);
  }
  b.pressure[0]=Math.min(b.pressure[0],pressureCap(0));   // «Nervi d'acciaio»: mai in affanno
  if(aL==='BR') b.pressure[0]=clamp(b.pressure[0]+breatheAmount(0),0,PR.max);
  if(aR==='BR') b.pressure[1]=clamp(b.pressure[1]+breatheAmount(1),0,PR.max);
  // fioretto: il fuori bersaglio ferma la frase (alt). Sciabola: non si accende, la frase continua
  const offHalt=b.weapon!=='sciabola'&&(ev.off[0]||ev.off[1]);
  if(scored||offHalt||ev.annul){
    b.prio=null;
    if(scored){ b.pos=b.startPos.slice(); b.missed=[false,false]; b.exposed=[false,false]; }
  } else {
    // «Legamento»: la tua presa di ferro non punita ti dà la priorità nel tempo dopo
    if(on('D4')&&aL==='PF'&&aR!=='PF'&&!b.lesson) gained=0;
    b.prio = gained;   // solo l'iniziativa presa in questo tempo passa al successivo
  }
  /* memoria delle passive per il tempo successivo */
  if(['AT','FA'].includes(aL)) pk.atk1=true;
  pk.sec = aL==='FA'&&aR==='PF'&&ev.touch[1];        // finta presa dal ferro → «Seconda intenzione»
  pk.pa  = on('G2')&&aL==='SF'&&aR==='SB';           // «Passo-affondo»
  pk.cr  = on('G4')&&b.missed[1];                    // «Contro in ritirata»
  if(scored){ pk.pa=false; pk.cr=false; }
  /* 9b — cronometro: il tempo di scherma scorre a ogni tempo (mai nella lezione) */
  if(b.clock!=null&&!b.lesson&&b.winner==null){
    const K=BALANCE.CLOCK;
    if(b.overtime&&b.score[0]!==b.score[1]){          // minuto supplementare: la prima stoccata decide
      b.winner=b.score[0]>b.score[1]?0:1;
    } else if(b.score[0]<b.touches&&b.score[1]<b.touches){
      const quiet=a=>['SF','SB','BR','HS'].includes(a);
      const sec=quiet(aL)&&quiet(aR)?K.stepTempo:K.perTempo;
      b.clock=Math.max(0,b.clock-sec);
      /* non combattività (fioretto e spada): un minuto di scherma senza stoccate. Sanzionato chi in quel
         minuto ha attaccato meno (a parità, tutti e due): P rosso = stoccata all'avversario, poi P nero */
      if(b.weapon!=='sciabola'&&!b.overtime){
        const PS=BALANCE.PASSIVITY;
        if(scored||ev.annul||ev.card){ b.quiet=0; b.offN=[0,0]; }
        else {
          b.quiet=(b.quiet||0)+sec; const n=b.offN||(b.offN=[0,0]);
          if(PS.acts.includes(aL)) n[0]++; if(PS.acts.includes(aR)) n[1]++;
          if(b.quiet>=PS.limit){
            const who=n[0]<n[1]?[0]:n[1]<n[0]?[1]:[0,1], pc=b.pcards||(b.pcards=[0,0]), parts=[];
            for(const s of who){ pc[s]++;
              if(pc[s]===1){ b.score[1-s]++; parts.push(t('cmb.pRed',{who:NAME(s),other:NAME(1-s)})); }
              else { if(b.winner==null) b.winner=1-s; parts.push(t('cmb.pBlack',{who:NAME(s)})); } }
            ev.passivity=who; ev.txt+=' '+t('cmb.passivity')+' '+parts.join(' ');
            b.quiet=0; b.offN=[0,0];
            b.pos=b.startPos.slice(); b.missed=[false,false]; b.exposed=[false,false]; b.prio=null;
          }
        }
      }
      /* tempi: negli assalti lunghi (10, 15) tempi da 3:00 con un minuto di pausa */
      if(b.clock<=0&&b.nPer>1&&b.period<b.nPer&&!b.overtime&&b.winner==null&&b.score[0]<b.touches&&b.score[1]<b.touches){
        b.period++; b.clock=K.period; takePause(b,ev,NAME);
      } else if(b.clock<=0&&b.winner==null){
        if(b.overtime){                               // fine del supplementare: vince chi ha la priorità
          b.winner=b.lotPrio; ev.txt+=' '+t('cmb.overtimeEnd',{who:NAME(b.lotPrio)});
        } else if(b.score[0]!==b.score[1]){           // tempo scaduto: vince chi è avanti
          b.winner=b.score[0]>b.score[1]?0:1; ev.txt+=' '+t('cmb.timeUp',{who:NAME(b.winner)});
        } else {                                      // parità: priorità per sorteggio + 1 minuto
          b.overtime=true; b.clock=K.overtime; b.lotPrio=rnd()<0.5?0:1;
          b.pos=b.startPos.slice(); b.missed=[false,false]; b.exposed=[false,false]; b.prio=null;
          ev.txt+=' '+t('cmb.overtime',{who:NAME(b.lotPrio)});
        }
      }
    }
    // SCIABOLA: la pausa arriva a metà stoccate (8 su 15, 5 su 10)
    if(b.sabreBreak&&!b.breakDone&&b.winner==null&&Math.max(...b.score)>=b.sabreBreak&&Math.max(...b.score)<b.touches){
      b.breakDone=true; takePause(b,ev,NAME);
    }
  }
  /* 9c — fatica della giornata di gara (solo tornei di carriera): costa ogni azione del giocatore */
  if(b.en!=null){ const F=BALANCE.FATIGUE; b.en=clamp(b.en-(F.cost[aL]??0.4)-(tag==='marcia'&&aL==='AT'?F.marcia:0),0,100); }
  const offLamp=b.weapon!=='sciabola';   // in sciabola non esiste la lampada bianca
  b.lamps=[ev.touch[0]?'hit':(ev.off[0]&&offLamp)?'off':null, ev.touch[1]?'hit':(ev.off[1]&&offLamp)?'off':null];
  if(b.log) b.log.push({aL,aR,tL:ev.touch[0],tR:ev.touch[1]});
  emit('turn:resolved',{aL,aR,ev,dist:dS[0],ctxKey,spar:!!b.opp.spar,lesson:!!b.lesson});

  /* 10 — animazione e verdetto */
  b.anim={type:'clash',aL,aR,ev,t0:performance.now(),dur:950,from:posFrom,to:posTo,dS};
  b.tellOn=false;
  saveGame(); // persiste le osservazioni dell'archivio anche a metà assalto
  setTimeout(()=>{ if(!G.bout) return;
    setVerdict(ev.txt);
    if(ev.pause) showPause(ev.pause);
    if((ev.touch[0]||ev.touch[1])&&G.options.vibra&&navigator.vibrate) navigator.vibrate(ev.touch[0]&&!ev.touch[1]?[30,40,30]:60);
    if(ev.touch[0]||ev.touch[1]){ sfx.touch(); if(!b.lesson&&boutThemeId()==='arena') sfx.roar(); }
    else if(ev.off[0]||ev.off[1]) sfx.off();
    else if(tag==='parata'||aL==='PF'||aR==='PF'||special==='parryback_L'||special==='parryback_R') sfx.clink();
    else if(['AT','FA','RM'].includes(aL)||['AT','FA','RM'].includes(aR)) sfx.swish();
    else if(ev.moves[0]||ev.moves[1]) sfx.step();
    b.phase='verdict'; refreshBoutUI();
    const over=boutOver(b);
    document.getElementById('contBtn').classList.add('on');
    document.getElementById('contBtn').textContent = over ? t(playerWon(b)?'bout.win':'bout.lose') : t('bout.next');
  },1000);
}
export function nextTempo(){
  const b=G.bout; if(!b||b.phase!=='verdict')return;
  document.getElementById('contBtn').classList.remove('on');
  if(b.lesson&&hooks.lessonNext){ hooks.lessonNext(); return; }
  if(boutOver(b)){ endBout(); return; }
  b.lamps=[null,null]; b.anim=null;
  { const sp=document.getElementById('scoutPanel'); if(sp.dataset.pause){ delete sp.dataset.pause; sp.hidden=true; } }
  startChoose();
}
/* fine assalto: stoccate raggiunte, oppure deciso dal cronometro (b.winner) */
export function boutOver(b){ return b.winner!=null||b.score[0]>=b.touches||b.score[1]>=b.touches; }
export function playerWon(b){ return b.winner!=null?b.winner===0:b.score[0]>b.score[1]; }
export function clockLbl(s){ s=Math.max(0,Math.ceil(s)); return (s/60|0)+':'+String(s%60).padStart(2,'0'); }
export function endBout(){
  const b=G.bout, won=playerWon(b);
  heartbeat(false);
  carryPut(b);   // Veterano/Campione/rivale: ricorda le tue abitudini per il prossimo match
  if(won) sfx.win(); else sfx.lose();
  const sum={won, score:b.score.slice(), log:b.log||[], opp:b.opp, spar:!!b.opp.spar};
  emit('bout:end',{won,score:b.score.slice(),log:b.log||[],touches:b.touches||BALANCE.TOUCHES,
    arch:b.opp.arch,weapon:b.weapon||G.weapon,spar:!!b.opp.spar,lesson:!!b.lesson});
  useStream('gen');
  if(b.opp.spar){
    // sparring: nessun effetto su carriera e record; ◆ +1 solo alla prima vittoria per archetipo
    if(won&&!G.sparRewarded[b.opp.arch]){ G.sparRewarded[b.opp.arch]=true; G.pts+=1; sum.sparReward=true; emit('pts:earned',{n:1,src:'spar'}); }
    G.bout=null; saveGame(); openSummary(sum); return;
  }
  if(b.opp.daily){
    // sfida del giorno: niente carriera; premio solo alla prima vittoria del giorno
    sum.daily=true;
    if(won){ G.defeated[b.opp.arch]=true;
      if(!G.daily.won){ G.daily.won=true;
        const D=BALANCE.ECON.DAILY;
        G.pts+=D.pts; G.meta.gems=(G.meta.gems||0)+D.gems;
        sum.dailyReward={pts:D.pts,gems:D.gems};
        emit('pts:earned',{n:D.pts,src:'daily'});
      }
    }
    G.bout=null; saveGame(); openSummary(sum); return;
  }
  if(b.opp.season){
    // stagione élite: Elo, roster simulato, eventuale corona/chiusura (season.js)
    sum.season=true;
    if(won){
      G.defeated[b.opp.arch]=true;
      G.streak++; if(G.streak>G.bestStreak)G.bestStreak=G.streak;
      G.wins++;
      G.pts+=BALANCE.LEVELUP_PTS; emit('pts:earned',{n:BALANCE.LEVELUP_PTS,src:'match'});
    } else { G.streak=0; G.losses++; }
    const res=seasonResult(won,b.opp);
    sum.prDelta=res.delta;
    if(res.crown) sum.crown=res.crown;
    if(res.end) sum.seasonEnd=res.end;
    G.bout=null; saveGame(); openSummary(sum); return;
  }
  if(b.opp.endless){
    // pedana infinita: mini-boss (ogni 5) e boss (ogni 10) sono checkpoint e danno scelta ◆/✦
    const n=b.opp.n, kind=b.opp.kind, EE=BALANCE.ECON.ENDLESS;
    sum.endless=true; sum.n=n; sum.kind=kind;
    if(won){
      G.defeated[b.opp.arch]=true;
      G.endless.streak=n;
      if(n>G.endless.best) G.endless.best=n;
      if(kind!=='norm'){ G.endless.checkpoint=n;
        sum.choice = kind==='boss'?{pts:EE.bossPts,gems:EE.bossGems}:{pts:EE.miniPts,gems:EE.miniGems}; }
    } else {
      G.endless.streak=G.endless.checkpoint;
      sum.endlessBack=G.endless.checkpoint;
    }
    G.bout=null; saveGame(); openSummary(sum); return;
  }
  if(won){
    G.defeated[b.opp.arch]=true;
    G.streak++; if(G.streak>G.bestStreak)G.bestStreak=G.streak;
    if(b.en!=null){ const F=BALANCE.FATIGUE; sum.energy=Math.round(b.en);
      G.bracket.energy=clamp(b.en+F.recover+G.stats.con*F.recoverCon,0,100); sum.energyNext=Math.round(G.bracket.energy); }
    G.wins++; G.bracket.results[G.bracket.round]=b.score.join('–');
    G.bracket.round++;
    sum.tournamentWon=G.bracket.round>=G.bracket.opps.length;
    if(sum.tournamentWon){
      G.palmares.push({c:G.circuit,t:G.tourn,elite:G.elite,vs:b.opp.nome,arch:b.opp.arch,score:b.score.join('–')});
      if(G.palmares.length>40)G.palmares.shift();
    }
    // il primo finalista battuto diventa il rivale ricorrente (mai Il Campione)
    if(sum.tournamentWon&&!G.rival&&b.opp.arch!=='cam') G.rival={arch:b.opp.arch,nome:b.opp.nome,pal:b.opp.pal};
    if(sum.tournamentWon) emit('tournament:won',{arch:b.opp.arch});
    G.pts+=BALANCE.LEVELUP_PTS; emit('pts:earned',{n:BALANCE.LEVELUP_PTS,src:'match'});
    G.bout=null;
    saveGame();
  } else {
    G.streak=0;
    G.losses++; G.bout=null; G.bracket=null;
    saveGame();
  }
  openSummary(sum);
}

/* ---------- timeout ---------- */
export function tickTimer(now){
  const b=G.bout; if(!b||b.phase!=='choose')return;
  if(b.lesson){ document.getElementById('timerTxt').textContent='·'; return; }
  const el=(now-b.timerT0)/1000, left=b.chooseDur-el;
  const w=document.getElementById('timerWrap');
  const pct=clamp(left/b.chooseDur,0,1)*100;
  w.style.background='conic-gradient(var(--brass) '+pct+'%, #333 0)';
  const sec=Math.ceil(Math.max(0,left));
  document.getElementById('timerTxt').textContent=sec;
  if(sec<=3&&sec>0&&b.lastTickSec!==sec){ b.lastTickSec=sec; sfx.tick(); }
  if(left<=0){ playerHesitate(); }
}
export function playerHesitate(){
  const b=G.bout; if(!b||b.phase!=='choose')return;
  b.phase='resolve';
  document.getElementById('scrBout').classList.remove('choosing');
  resolveTurn('HS', b.aiChoice);
}
