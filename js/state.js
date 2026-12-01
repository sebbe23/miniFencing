/* ============================================================
   === STATE ===  stato di gioco (persistito da save.js)
   ============================================================ */
import { BALANCE } from './balance.js';
import { ARCH } from './archetypes.js';

export function emptyArchive(){
  return Object.fromEntries(Object.keys(ARCH).map(k=>[k,{obs:0,counts:{}}]));
}
export const G = {
  screen:'title', weapon:null, name:'Tiratore',
  stats:{vel:3,tec:3,rif:3,con:3},
  height:178,                  // statura in cm (Personalizza): decide l'allungo e la misura personale
  pts:0,                       // punti allenamento (portafoglio: vittorie, lezioni, riflessi)
  perks:{},                    // {nodeId:true} — nodi presi nell'albero della Scuola
  stili:[],                    // Stili portati in pedana (1, o 2 con un ramo completo)
  refundNote:0,                // ◆ rimborsati dal vecchio albero (avviso da mostrare una volta)
  lessons:{},                  // {capId:true} — capitoli completati
  trainPassed:false,           // premio una-tantum dei riflessi già riscosso
  trainBest:0,                 // record del minigioco riflessi
  wins:0, losses:0, titles:0,
  tier:0,                      // tornei vinti: scala la difficoltà IA
  circuit:0, tourn:0,          // progressione carriera (circuito, torneo nel circuito)
  rival:null,                  // {arch,nome,pal} — appare in ogni finale
  elite:false,                 // campione del mondo: circuito élite
  bracket:null,                // {round, opps:[..], results:[]}
  defeated:{},                 // {archId:true} — battuto almeno una volta in torneo (sblocca lo sparring)
  sparRewarded:{},             // {archId:true} — premio ◆ dello sparring già riscosso
  palmares:[],                 // [{c,t,elite,vs,arch,score}] — finali vinte (max 40)
  streak:0, bestStreak:0,      // vittorie consecutive in carriera
  appearance:{suit:null,mask:null,blade:null,glove:null,deco:null,title:null}, // null = default; solo estetica
  archive:emptyArchive(),
  aimem:{},                    // {archId:{transC,samples}} — carry IA tra i match (Veterano/Campione/rivale)
  profile:{trans:{},n:0},      // profilo del giocatore per arma → fantasma (F3/F7, hook online)
  endless:{streak:0,checkpoint:0,best:0},   // pedana infinita (F6)
  daily:{day:null,won:false,plays:0},       // sfida del giorno (F6)
  season:null,                              // stagione élite (F7): {num,seed,m,rating,roster,crowned}
  counters:{},                 // contatori piatti (track.js): base per achievement/settimanali/ghost
  seedLog:[],                  // seed degli ultimi assalti (replay/verifica)
  meta:{ v:2, ach:{}, wpnTourn:{}, gems:0, owned:{}, mutSeen:{}, wk:{week:null,counts:{},claimed:{},spar:{},train:0} }, // GLOBALE fra gli slot (meta.js), non azzerato da resetCareer
  options:{ music:true, sfx:true, vibra:true },
  lessonDone:false,
  bout:null, train:null
};
export function resetCareer(weapon,name){
  G.weapon=weapon; G.name=name;
  G.stats={vel:3,tec:3,rif:3,con:3}; G.pts=0; G.height=BALANCE.HEIGHT.base;
  G.perks={}; G.stili=[]; G.refundNote=0; G.lessons={}; G.trainPassed=false; G.trainBest=0;
  G.wins=0; G.losses=0; G.titles=0; G.tier=0;
  G.circuit=0; G.tourn=0; G.rival=null; G.elite=false;
  G.lessonDone=false;
  G.bracket=null; G.bout=null; G.train=null;
  G.archive=emptyArchive();
  G.aimem={}; G.profile={trans:{},n:0};
  G.endless={streak:0,checkpoint:0,best:0};
  G.daily={day:null,won:false,plays:0};
  G.season=null;
  G.counters={}; G.seedLog=[];
  G.defeated={}; G.sparRewarded={}; G.palmares=[];
  G.streak=0; G.bestStreak=0;
  G.appearance={suit:null,mask:null,blade:null,glove:null,deco:null,title:null};
}
export function archUnlocked(id){ const r=G.archive[id]; return !!r && r.obs >= BALANCE.ARCHIVE_UNLOCK; }
