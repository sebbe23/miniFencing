/* ============================================================
   === SAVE ===  persistenza localStorage, uno slot per arma
   ============================================================ */
import { BALANCE, clamp } from './balance.js';
import { G, emptyArchive } from './state.js';

const PREFIX='minifencing.save.';
const LEGACY_PREFIX='toccata.save.';   // pre-rebrand: migrata al primo accesso (copia-verifica), poi rimossa
const VERSION=7;   // v7: nuovo albero della Scuola (vecchi perk rimborsati), statura (height, facoltativa: default 178) · v6: season · v5: endless+daily · v4: aimem+profile · v3: counters+seedLog · v2: pts/perks/lessons/trainPassed (da v1)
const SLOT_WEAPONS=['fioretto','spada','sciabola'];

export function saveGame(){
  if(!G.weapon) return;
  const s={
    version:VERSION, name:G.name, weapon:G.weapon,
    stats:G.stats, height:G.height, pts:G.pts, perks:G.perks, stili:G.stili, refundNote:G.refundNote, lessons:G.lessons,
    trainPassed:G.trainPassed, trainBest:G.trainBest,
    wins:G.wins, losses:G.losses, titles:G.titles, tier:G.tier,
    circuit:G.circuit, tourn:G.tourn, rival:G.rival, elite:G.elite,
    bracket:G.bracket?{round:G.bracket.round,results:G.bracket.results,opps:G.bracket.opps,energy:G.bracket.energy}:null,
    archive:G.archive, options:G.options, lessonDone:G.lessonDone,
    defeated:G.defeated, sparRewarded:G.sparRewarded, palmares:G.palmares,
    streak:G.streak, bestStreak:G.bestStreak, appearance:G.appearance,
    counters:G.counters, seedLog:G.seedLog,
    aimem:G.aimem, profile:G.profile,
    endless:G.endless, daily:G.daily, season:G.season
  };
  try{ localStorage.setItem(PREFIX+G.weapon, JSON.stringify(s)); }catch(e){ /* storage pieno o negato: si gioca senza save */ }
}
export function loadGame(weapon){
  const s=readSave(weapon); if(!s) return false;
  G.weapon=weapon; G.name=s.name;
  G.stats=s.stats;
  G.height=Number.isFinite(s.height)?clamp(s.height,BALANCE.HEIGHT.min,BALANCE.HEIGHT.max):BALANCE.HEIGHT.base;   // statura (assente nei save precedenti)
  G.pts = s.pts!=null ? s.pts : (s.pendingPts||0);          // v1: i punti in sospeso diventano portafoglio
  G.perks = s.perks||{};
  G.stili = Array.isArray(s.stili)?s.stili.filter(id=>G.perks[id]):[];
  G.refundNote = s.refundNote||0;
  if((s.version||1)<7){
    // v7: il vecchio albero 3×3 sparisce. I perk comprati tornano ◆ (2/3/4 per livello del ramo)
    const OLD={A1:2,A2:3,A3:4,D1:2,D2:3,D3:4,M1:2,M2:3,M3:4};
    let n=0; for(const id of Object.keys(G.perks)) n+=OLD[id]||0;
    G.perks={}; G.stili=[];
    if(n>0){ G.pts+=n; G.refundNote=n; }
  }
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
  G.aimem=s.aimem||{}; G.profile=s.profile&&s.profile.trans?s.profile:{trans:{},n:0};   // v4
  G.endless=s.endless||{streak:0,checkpoint:0,best:0};                                   // v5
  G.daily=s.daily||{day:null,won:false,plays:0};
  G.season=s.season||null;                                                               // v6 (i vecchi élite entrano in stagione 1 al primo accesso)
  G.counters=s.counters||backfillCounters(s);   // v3: pre-esistenti derivati dai totali
  G.seedLog=s.seedLog||[];
  G.appearance=Object.assign({suit:null,mask:null,blade:null,glove:null,deco:null,title:null}, s.appearance||{});
  G.bout=null; G.train=null;
  return true;
}
export function readSave(weapon){
  try{
    let raw=localStorage.getItem(PREFIX+weapon);
    if(!raw){
      raw=localStorage.getItem(LEGACY_PREFIX+weapon); if(!raw) return null;
      try{
        localStorage.setItem(PREFIX+weapon,raw);
        if(localStorage.getItem(PREFIX+weapon)===raw) localStorage.removeItem(LEGACY_PREFIX+weapon);
      }catch(e){ /* quota piena: si gioca dalla legacy */ }
    }
    const s=JSON.parse(raw);
    if(!s||s.version>VERSION||!s.stats) return null;
    return s;
  }catch(e){ return null; }
}
function backfillCounters(s){
  const c={};
  if(s.wins) c['bout.won']=s.wins;
  if(s.losses) c['bout.lost']=s.losses;
  if(s.titles) c['tourn.won']=s.titles;
  return c;
}
export function deleteSave(weapon){ try{ localStorage.removeItem(PREFIX+weapon); localStorage.removeItem(LEGACY_PREFIX+weapon); }catch(e){} }

/* ---------- backup: export/import di tutti gli slot (blob testuale) ---------- */
function checksum(s){ let h=0; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))>>>0; return h.toString(16); }
export function exportAll(){
  const data={app:'minifencing',version:VERSION,date:Date.now(),slots:{}};
  for(const w of SLOT_WEAPONS){ const s=readSave(w); if(s) data.slots[w]=s; }
  const json=JSON.stringify(data);
  return 'MF1.'+btoa(unescape(encodeURIComponent(json)))+'.'+checksum(json);
}
export function importAll(str){
  try{
    const m=String(str).trim().match(/^MF1\.([A-Za-z0-9+/=]+)\.([0-9a-f]+)$/);
    if(!m) return {ok:false,err:'formato'};
    const json=decodeURIComponent(escape(atob(m[1])));
    if(checksum(json)!==m[2]) return {ok:false,err:'checksum'};
    const data=JSON.parse(json);
    if(data.app!=='minifencing'||data.version>VERSION||!data.slots) return {ok:false,err:'contenuto'};
    let n=0;
    for(const w of SLOT_WEAPONS){
      const s=data.slots[w];
      if(s&&s.stats){ localStorage.setItem(PREFIX+w,JSON.stringify(s)); n++; }
    }
    return {ok:true,slots:n};
  }catch(e){ return {ok:false,err:'parse'}; }
}
