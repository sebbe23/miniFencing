/* ============================================================
   === SAVE ===  persistenza localStorage, uno slot per arma
   ============================================================ */
import { BALANCE } from './balance.js';
import { G, emptyArchive } from './state.js';

const PREFIX='toccata.save.';
const VERSION=2;   // v2: pts/perks/lessons/trainPassed (migra da v1: pendingPts→pts)

export function saveGame(){
  if(!G.weapon) return;
  const s={
    version:VERSION, name:G.name, weapon:G.weapon,
    stats:G.stats, pts:G.pts, perks:G.perks, lessons:G.lessons,
    trainPassed:G.trainPassed, trainBest:G.trainBest,
    wins:G.wins, losses:G.losses, titles:G.titles, tier:G.tier,
    circuit:G.circuit, tourn:G.tourn, rival:G.rival, elite:G.elite,
    bracket:G.bracket?{round:G.bracket.round,results:G.bracket.results,opps:G.bracket.opps}:null,
    archive:G.archive, options:G.options, lessonDone:G.lessonDone,
    defeated:G.defeated, sparRewarded:G.sparRewarded, palmares:G.palmares,
    streak:G.streak, bestStreak:G.bestStreak, appearance:G.appearance
  };
  try{ localStorage.setItem(PREFIX+G.weapon, JSON.stringify(s)); }catch(e){ /* storage pieno o negato: si gioca senza save */ }
}
export function loadGame(weapon){
  const s=readSave(weapon); if(!s) return false;
  G.weapon=weapon; G.name=s.name;
  G.stats=s.stats;
  G.pts = s.pts!=null ? s.pts : (s.pendingPts||0);          // v1: i punti in sospeso diventano portafoglio
  G.perks = s.perks||{};
  G.lessons = s.lessons || (s.lessonDone ? {cap1:true} : {});
  G.trainPassed=!!s.trainPassed; G.trainBest=s.trainBest||0;
  G.wins=s.wins; G.losses=s.losses; G.titles=s.titles; G.tier=s.tier;
  G.circuit=s.circuit||0; G.tourn=s.tourn||0; G.rival=s.rival||null; G.elite=!!s.elite;
  G.bracket=s.bracket;
  G.archive=Object.assign(emptyArchive(),s.archive);
  G.options=Object.assign({},G.options,s.options);
  G.lessonDone=!!s.lessonDone;
  G.defeated=s.defeated||{};
  if(s.defeated===undefined&&(s.wins||0)>0){
    // backfill per save pre-sparring: stima dagli archetipi osservati a fondo (euristica, gli obs crescono anche perdendo)
    for(const id of Object.keys(G.archive)) if(G.archive[id].obs>=BALANCE.ARCHIVE_UNLOCK) G.defeated[id]=true;
  }
  G.sparRewarded=s.sparRewarded||{};
  G.palmares=s.palmares||[];
  G.streak=s.streak||0; G.bestStreak=s.bestStreak||0;
  G.appearance=Object.assign({suit:null,mask:null,blade:null,glove:null,deco:null,title:null}, s.appearance||{});
  G.bout=null; G.train=null;
  return true;
}
export function readSave(weapon){
  try{
    const raw=localStorage.getItem(PREFIX+weapon); if(!raw) return null;
    const s=JSON.parse(raw);
    if(!s||s.version>VERSION||!s.stats) return null;
    return s;
  }catch(e){ return null; }
}
export function deleteSave(weapon){ try{ localStorage.removeItem(PREFIX+weapon); }catch(e){} }
