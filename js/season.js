/* ============================================================
   === SEASON ===  Stagione élite (F7). Da Campione del Mondo la
   carriera diventa una stagione di 16 incontri con rating
   Elo-lite (PR), un roster di 19 NPC + Il Campione e divisioni
   Bronzo→Argento→Oro→Maestro.
   - Tra un tuo incontro e l'altro il roster si sfida da solo,
     in modo DETERMINISTICO dal seed della stagione → classifica
     viva senza server.
   - Il Campione accetta la sfida solo da rango Maestro; batterlo
     è la corona.
   - Ogni 4 incontri una regola speciale (mutatore) deterministica.
   - Fine stagione: premi per divisione, voce a palmarès, soft
     reset del rating e roster rimescolato.
   ============================================================ */
import { BALANCE, rnd, clamp } from './balance.js';
import { rngFrom, hashSeed, newSeed } from './rng.js';
import { G } from './state.js';
import { ARCH, OPP_NAMES, OPP_PALS } from './archetypes.js';
import { drawMuts } from './mutators.js';
import { newBout } from './combat.js';
import { show } from './ui.js';
import { saveGame } from './save.js';
import { saveMeta } from './meta.js';
import { emit } from './events.js';
import { t } from './i18n/index.js';

const S=()=>BALANCE.SEASON;
const NPC_POOL=['agg','att','fin','man','mur','vet','imp'];

export function division(r){
  const D=S().DIV;
  return r>=D[2]?'maestro':r>=D[1]?'oro':r>=D[0]?'argento':'bronzo';
}
export function diffOf(r){ return clamp(S().DIFF_A+(r-S().DIFF_R0)/S().DIFF_B,3,14); }
function expected(ra,rb){ return 1/(1+Math.pow(10,(rb-ra)/400)); }

/* roster deterministico dal seed: 19 NPC con rating a scala + jitter */
export function makeRoster(seed){
  const rng=rngFrom(hashSeed('roster|'+seed));
  const cand=[];
  for(const a of NPC_POOL) for(let ni=0;ni<3;ni++) cand.push({arch:a,ni});
  for(let i=cand.length-1;i>0;i--){ const j=(rng()*(i+1))|0; const tmp=cand[i]; cand[i]=cand[j]; cand[j]=tmp; }
  const roster=cand.slice(0,19).map((c,i)=>({ arch:c.arch, ni:c.ni, nome:OPP_NAMES[c.arch][c.ni],
    r:Math.round(S().NPC_LO+i*(S().NPC_HI-S().NPC_LO)/18+rng()*30) }));
  return roster;
}
export function newSeason(num,startRating){
  const seed=newSeed();
  G.season={ num, seed, m:0, rating:Math.round(startRating), roster:makeRoster(seed), crowned:false };
}
export function ensureSeason(){
  if(!G.elite) return null;
  if(!G.season||!G.season.roster) newSeason(1, S().BASE+Math.min(20,G.titles)*12);
  return G.season;
}

/* il roster si sfida da solo: 6 accoppiamenti deterministici da (seed, incontro) */
export function simNpcRound(sea){
  const rng=rngFrom(hashSeed(sea.seed+'|round|'+sea.m));
  for(let k=0;k<6;k++){
    const i=(rng()*sea.roster.length)|0;
    let j=(rng()*sea.roster.length)|0; if(j===i) j=(j+1)%sea.roster.length;
    const A=sea.roster[i], B=sea.roster[j];
    const win=rng()<expected(A.r,B.r)?1:0;
    const d=Math.round(S().K_NPC*(win-expected(A.r,B.r)));
    A.r+=d; B.r-=d;
  }
}
/* mutatore della «settimana» di stagione (slice da 4 incontri; la prima è pulita) */
export function seasonMuts(sea){
  const slice=(sea.m/S().MUT_EVERY)|0;
  if(slice<1) return [];
  return drawMuts(rngFrom(hashSeed(sea.seed+'|mut|'+slice)),G.weapon,1);
}
/* prossimo avversario: vicino al tuo rating; il Campione solo da Maestro */
export function seasonOpp(){
  const sea=ensureSeason();
  const div=division(sea.rating);
  if(div==='maestro'&&!sea.crowned&&(sea.m>=S().LEN-2||rnd()<0.4)){
    return { arch:'cam', nome:OPP_NAMES.cam[0], pal:ARCH.cam.pal, diff:diffOf(S().CAM),
      season:true, r:S().CAM, idx:-1, last:true, muts:seasonMuts(sea) };
  }
  const near=sea.roster.map((o,idx)=>({o,idx,d:Math.abs(o.r-sea.rating)}))
    .sort((a,b)=>a.d-b.d).slice(0,5);
  const pickI=near[(rnd()*near.length)|0];
  const o=pickI.o;
  return { arch:o.arch, nome:o.nome, pal:OPP_PALS[o.ni]||ARCH[o.arch].pal, diff:diffOf(o.r),
    season:true, r:o.r, idx:pickI.idx, muts:seasonMuts(sea) };
}
export function startSeasonMatch(){ newBout(seasonOpp()); }

/* esito di un incontro di stagione: Elo, simulazione roster, eventuale chiusura */
export function seasonResult(won,opp){
  const sea=G.season, K=S().K;
  const exp=expected(sea.rating,opp.r);
  const delta=Math.round(K*((won?1:0)-exp));
  sea.rating+=delta;
  if(opp.idx>=0) sea.roster[opp.idx].r-=delta;
  const out={delta};
  if(opp.arch==='cam'&&won&&!sea.crowned){
    sea.crowned=true;
    G.meta.crowns=(G.meta.crowns||0)+1;
    G.pts+=S().CROWN.pts; G.meta.gems=(G.meta.gems||0)+S().CROWN.gems;
    emit('pts:earned',{n:S().CROWN.pts,src:'crown'});
    out.crown=S().CROWN;
    saveMeta();
  }
  sea.m++;
  simNpcRound(sea);
  if(sea.m>=S().LEN) out.end=endSeason();
  return out;
}
export function standings(){
  const sea=ensureSeason();
  const rows=sea.roster.map(o=>({nome:o.nome,arch:o.arch,r:o.r}));
  rows.push({nome:OPP_NAMES.cam[0],arch:'cam',r:S().CAM,cam:true});
  rows.push({nome:G.name,r:sea.rating,you:true});
  rows.sort((a,b)=>b.r-a.r);
  return rows;
}
export function playerRank(){ return standings().findIndex(x=>x.you)+1; }

export function endSeason(){
  const sea=G.season, div=division(sea.rating), rank=playerRank();
  const [pts,gems]=S().REWARD[div];
  G.pts+=pts; G.meta.gems=(G.meta.gems||0)+gems;
  emit('pts:earned',{n:pts,src:'season'});
  if(div==='oro'||div==='maestro') G.meta.seasonOro=(G.meta.seasonOro||0)+1;
  G.palmares.push({season:sea.num,rank,r:sea.rating});
  if(G.palmares.length>40)G.palmares.shift();
  const info={num:sea.num,rank,div,pts,gems,rating:sea.rating};
  newSeason(sea.num+1, Math.round((sea.rating+S().BASE)/2));   // soft reset + roster nuovo
  saveMeta();
  return info;
}

/* ---------- schermata classifica ---------- */
export function openSeason(){
  const sea=ensureSeason(); if(!sea){ show('scrHub'); return; }
  document.getElementById('seaTitle').textContent=t('season.title',{n:sea.num});
  document.getElementById('seaSub').textContent=t('season.sub',{m:Math.min(sea.m+1,S().LEN),len:S().LEN,
    div:t('season.div.'+division(sea.rating)),r:sea.rating})+(sea.crowned?' · '+t('season.crowned'):'');
  const muts=seasonMuts(sea), mutBox=document.getElementById('seaMut');
  mutBox.hidden=!muts.length;
  if(muts.length) mutBox.innerHTML='<span class="small">'+t('season.mutWeek',{mut:muts.map(m=>t('mut.'+m)).join(' + ')})+'</span>';
  const rows=standings();
  let html='<h3>'+t('season.standings')+'</h3>';
  const meIdx=rows.findIndex(x=>x.you);
  rows.forEach((x,i)=>{
    if(i>11&&i!==meIdx) return;   // top 12 + la tua riga
    html+='<div class="searow'+(x.you?' you':'')+'"><span class="srank">'+(i+1)+'</span>'+
      '<span class="sname">'+(x.you?'▶ '+x.nome:x.nome)+(x.cam?' 👑':'')+'</span>'+
      '<span class="sval">'+x.r+'</span></div>';
  });
  document.getElementById('seaTable').innerHTML=html;
  document.getElementById('btnSeasonGo').disabled=false;
  show('scrSeason');
}
