/* ============================================================
   === SCUOLA DI SCHERMA ===  albero perk, anteprima numerica,
   spesa stat con soglie. Estratto da ui.js (Fase 2 espansione).
   ============================================================ */
import { BALANCE, clamp } from './balance.js';
import { G } from './state.js';
import { advanceCareer } from './career.js';
import { PERKS, RAMI, RAMO_IDS, EDGES, ADJ, THRESHOLDS, NODES_TOTAL, viaNome, isStile,
         hasPerk, canBuy, buyPerk, buyStat, reachable, statOk, stileOn, toggleStile, stileSlots,
         nodesOwned, gradoOf, thrNode,
         statCost, respecStats, respecRefund,
         bonus, breatheAmount, breatheCount } from './perks.js';
import { show, refreshHub, openBracket, openVictory, askConfirm, STAT_NAMES, STAT_DESC } from './ui.js';
import { openSeason } from './season.js';
import { saveGame } from './save.js';
import { sfx } from './audio.js';
import { t } from './i18n/index.js';

let selPerk=null;   // nodo selezionato nel pannello dettaglio (per sessione di schermata)

function schBanner(txt){
  const b=document.getElementById('schBanner');
  b.hidden=true; void b.offsetWidth;   // riavvia l'animazione bannerin
  b.textContent=txt; b.hidden=false;
  clearTimeout(schBanner._t); schBanner._t=setTimeout(()=>{ b.hidden=true; },2600);
}

/* ---------- anteprima numerica ----------
   Avversario di riferimento «alla pari»: rispecchia oppStats (ai.js)
   con diff = tier*TIER_DIFF (la finale del circuito attuale) e senza bias. */
function refRif(){ return Math.round(3 + G.tier*BALANCE.TIER_DIFF*0.9); }
const pct=x=>Math.round(clamp(x,0.02,0.98)*100)+'%';
/* probabilità delle celle contese lato giocatore: stesse formule di combat.js (contested) */
function probs(){
  const P=BALANCE.P, s=G.stats, w=G.weapon, r=refRif();
  return {
    finta:  P.fintaVsParata + s.tec*P.fintaTec - r*P.fintaDifRif + bonus('finta') + (w==='fioretto'?0.05:0),
    fleche: P.flecheBase + s.vel*P.flecheVel + bonus('fleche'),
    parata: P.parataVsAtt + s.rif*P.parataRif + bonus('parata') + (w==='fioretto'?0.05:0),
    ferro:  P.ferroVsFinta + s.rif*P.ferroRif + bonus('ferro'),
    ct:     P.ctVsAtt + s.rif*P.ctRif + bonus('ct') + (w==='spada'?P.ctSpadaBonus:0),
    fuga:   P.fugaEsposto + s.rif*P.fugaRif + bonus('esposto'),
    parEsp: P.parataEsposto + s.rif*P.parataRif + bonus('esposto'),
    reach:  P.reachStretta + s.vel*P.reachVel + bonus('reach')
  };
}
/* righe numeriche prima→dopo per i nodi che toccano una probabilità fissa */
function perkLines(pid){
  const p=probs();
  switch(pid){
    case 'A3':{ const l=[{lbl:t('sch.line.finta'),val:pct(p.finta)}];
      if(G.weapon==='sciabola') l.push({lbl:t('sch.line.fleche'),val:pct(p.fleche)});
      return l; }
    case 'A8': return [{lbl:t('sch.line.finta'),val:pct(p.finta)}];
    case 'G8': return G.weapon==='sciabola'?[{lbl:t('sch.line.fleche'),val:pct(p.fleche)}]:[];
    case 'G0': return [{lbl:t('sch.line.reach'),val:pct(p.reach)}];
    case 'D1': case 'D8': return [{lbl:t('sch.line.parata'),val:pct(p.parata)}];
    case 'D5': return [{lbl:t('sch.line.ct'),val:pct(p.ct)}];
    case 'D3': return [{lbl:t('sch.line.ferro'),val:pct(p.ferro)}];
    case 'P2': return [{lbl:t('sch.line.fuga'),val:pct(p.fuga)},{lbl:t('sch.line.parEsp'),val:pct(p.parEsp)}];
    case 'M0': return [{lbl:t('sch.line.breathe'),val:String(-breatheAmount(0))}];
    case 'M1': return [{lbl:t('sch.line.breaths'),val:String(breatheCount(0))}];
  }
  return [];
}
/* prima/dopo: calcola le righe con e senza il nodo (toggle temporaneo, stato ripristinato).
   Le soglie contano solo se la statistica è al livello: l'anteprima la rispetta. */
export function previewPerk(pid){
  const had=Object.prototype.hasOwnProperty.call(G.perks,pid);
  delete G.perks[pid]; const before=perkLines(pid);
  G.perks[pid]=true;   const after=perkLines(pid);
  if(had) G.perks[pid]=true; else delete G.perks[pid];
  return before.map((b,i)=>({lbl:b.lbl, before:b.val, after:after[i].val}));
}

/* ---------- disegno dell'albero (SVG, icone pixel 7×7) ---------- */
const ICO={
  mask:["..###..",".#####.","##.#.##","#.#.#.#","##.#.##",".#####.","..###.."],
  sword:["......#",".....#.","#...#..",".#.#...","..#....",".#.#...","#......"],
  bolt:["....##.","...##..","..##...",".#####.","...##..","..##...",".##...."],
  shield:["#######","#######","#######","#######",".#####.","..###..","...#..."],
  ferro:["#.....#",".#...#.","..#.#..","...#...","..#.#..",".#...#.","#.....#"],
  wind:["####...","....#..","#####..",".......","######.","......#","....##."],
  eye:[".......","..###..",".#...#.","#..#..#",".#...#.","..###..","......."],
  clock:["..###..",".#.#.#.","#..#..#","#..##.#","#.....#",".#...#.","..###.."],
  foot:["...#...","....#..","#######","....#..","...#...",".......","#.#.#.#"],
  star:["...#...","..###..","#######",".#####.","..###..",".##.##.","#.....#"],
  bridge:[".......","#.....#","#######","#.#.#.#","#.....#","#.....#","......."],
  stat:[".......","......#",".....##","....###","...####","..#####","......."]
};
const f1=v=>v.toFixed(1);
function icon(name,cx,cy,px,fill){
  const g=ICO[name]; let s='';
  for(let y=0;y<7;y++)for(let x=0;x<7;x++) if(g[y][x]==='#')
    s+='<rect x="'+f1(cx+(x-3.5)*px)+'" y="'+f1(cy+(y-3.5)*px)+'" width="'+px+'" height="'+px+'" fill="'+fill+'"/>';
  return s;
}
const colOf=p=>p.ramo&&RAMI[p.ramo]?RAMI[p.ramo].col:p.t==='p'?'#d9a441':'#ece5d3';
function treeSVG(fx){
  let h='';
  [54,100,144,186].forEach(r=>h+='<circle cx="0" cy="0" r="'+r+'" fill="none" stroke="#3a4066" stroke-width="1" stroke-dasharray="2 6" opacity=".6"/>');
  // etichette dei rami: in alto/in basso dritte, ai lati ruotate lungo il bordo (non coprono i nodi)
  for(const r of RAMO_IDS){ const a=RAMI[r].ang*Math.PI/180, vert=Math.abs(Math.cos(a))<.1, lbl=RAMI[r].nome.toUpperCase();
    if(vert) h+='<text class="tlbl" x="0" y="'+(Math.sin(a)<0?-200:211)+'" text-anchor="middle" fill="'+RAMI[r].col+'">'+lbl+'</text>';
    else { const x=Math.cos(a)>0?204:-204;
      h+='<text class="tlbl" x="0" y="0" text-anchor="middle" transform="translate('+x+' 0) rotate('+(Math.cos(a)>0?90:-90)+')" fill="'+RAMI[r].col+'">'+lbl+'</text>'; } }
  for(const [a,b] of EDGES){ const A=PERKS[a],B=PERKS[b], ha=hasPerk(a), hb=hasPerk(b);
    const col=ha&&hb?'#d9a441':(ha||hb)?'#8f6e2e':'#3a4066';
    h+='<line x1="'+f1(A.x)+'" y1="'+f1(A.y)+'" x2="'+f1(B.x)+'" y2="'+f1(B.y)+'" stroke="'+col+'" stroke-width="'+(ha&&hb?4:3)+'"'+(A.t==='p'||B.t==='p'?' stroke-dasharray="3 4"':'')+'/>'; }
  for(const p of Object.values(PERKS)){
    const own=hasPerk(p.id), buy=canBuy(p.id), c=colOf(p), sel=selPerk===p.id;
    const big=p.t===3||p.t==='c'?17:p.t===0||p.t==='s'?13:15;
    const stroke=own?'#d9a441':buy?'#ffd84d':'#3a4066', fill=own?'#d9a441':'#1b1f37';
    const cls='tnode '+(own?'owned':buy?'buyable':'locked')+(sel?' sel':'')+(fx&&fx.perk===p.id?' justBought':'');
    const X=f1(p.x), Y=f1(p.y);
    let shape;
    if(p.t===3) shape='<rect class="ring" x="'+f1(p.x-big*.78)+'" y="'+f1(p.y-big*.78)+'" width="'+f1(big*1.56)+'" height="'+f1(big*1.56)+'" transform="rotate(45 '+X+' '+Y+')" fill="'+fill+'" stroke="'+stroke+'" stroke-width="3"/>';
    else if(p.t==='p') shape='<rect class="ring" x="'+f1(p.x-big+2)+'" y="'+f1(p.y-big+2)+'" width="'+(2*big-4)+'" height="'+(2*big-4)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="3" stroke-dasharray="4 2"/>';
    else if(p.t==='s') shape='<rect class="ring" x="'+f1(p.x-big)+'" y="'+f1(p.y-big)+'" width="'+(2*big)+'" height="'+(2*big)+'" rx="3" fill="'+fill+'" stroke="'+stroke+'" stroke-width="3"/>';
    else shape='<circle class="ring" cx="'+X+'" cy="'+Y+'" r="'+big+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="3"/>';
    const halo=buy?'<circle class="halo" cx="'+X+'" cy="'+Y+'" r="'+(big+6)+'" fill="none" stroke="#ffd84d" stroke-width="2"/>':'';
    const selr=sel?'<circle cx="'+X+'" cy="'+Y+'" r="'+(big+9)+'" fill="none" stroke="#ece5d3" stroke-width="2" stroke-dasharray="3 3"/>':'';
    const eqr=stileOn(p.id)?'<circle cx="'+X+'" cy="'+Y+'" r="'+(big+4)+'" fill="none" stroke="#ffd84d" stroke-width="3"/>':'';
    const op=own||buy||sel?1:.55;
    h+='<g class="'+cls+'" data-id="'+p.id+'" tabindex="0" role="button" aria-label="'+p.nome+'" opacity="'+op+'">'+halo+selr+eqr+shape+
      icon(p.ico,p.x,p.y,p.t===3||p.t==='c'?3:2.6,own?'#1a1408':c)+'</g>';
  }
  return '<svg class="tsvg" viewBox="-215 -215 430 430" role="group" aria-label="'+t('sch.eyebrow')+'">'+h+'</svg>';
}
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
function whereOf(p){
  if(p.t==='c') return t('sch.whereCenter');
  if(p.t==='p') return t('sch.wherePonte',{a:RAMI[p.rami[0]].nome,b:RAMI[p.rami[1]].nome});
  if(p.t==='s') return t('sch.whereSoglia',{ramo:RAMI[p.ramo].nome,stat:STAT_NAMES[p.stat]});
  if(p.t===0) return t('sch.whereEntry',{ramo:RAMI[p.ramo].nome});
  return t('sch.whereVia',{ramo:RAMI[p.ramo].nome,via:viaNome(p.ramo,p.s)});
}

/* ---------- schermata ---------- */
export function openSchool(afterWin){
  selPerk=null;
  renderSchool(afterWin);
  show('scrSchool');
  if(G.refundNote){ schBanner(t('sch.migrated',{n:G.refundNote})); G.refundNote=0; saveGame(); }
}
export function renderSchool(afterWin,fx){
  document.getElementById('schTitle').textContent=afterWin?t(afterWin.tournamentWon?'sch.titleFinal':'sch.titleWin'):t('sch.titleDefault');
  document.getElementById('schPts').textContent=G.pts;
  /* --- statistiche con pips; le soglie sono nodi dell'albero --- */
  const rows=document.getElementById('schStats'); rows.innerHTML='';
  for(const k of ['vel','tec','rif','con']){
    const r=document.createElement('div'); r.className='statrow';
    let pips='';
    for(let i=1;i<=BALANCE.ECON.STAT_CAP;i++){
      const on=i<=G.stats[k], thr=(THRESHOLDS[k]||[]).some(n=>n.at===i);
      const pop=fx&&fx.stat===k&&i===G.stats[k];
      pips+='<span class="pip'+(on?' on':'')+(thr?' thr':'')+(pop?' pop':'')+'"></span>';
    }
    const thrTxt=(THRESHOLDS[k]||[]).map(n=>{
      const own=hasPerk(n.id), ready=G.stats[k]>=n.at;
      return '<span class="'+(own&&ready?'thrOn':'thrOff')+'">'+n.at+' «'+n.nome+'»'+(own?(ready?' ✓':''):ready?' ◆':'')+'</span>';
    }).join(' · ');
    const nxt=(THRESHOLDS[k]||[]).find(n=>G.stats[k]<n.at);
    const nxtTxt=nxt?t('sch.thrNext',{nome:nxt.nome,at:nxt.at,n:nxt.at-G.stats[k]}):'';
    r.innerHTML='<span class="sname">'+STAT_NAMES[k]+'<br><span class="small">'+STAT_DESC[k]+' · '+thrTxt+nxtTxt+'</span></span>'+
      '<span class="sval">'+G.stats[k]+'</span><span class="pips">'+pips+'</span>';
    const capped=G.stats[k]>=BALANCE.ECON.STAT_CAP, cost=capped?0:statCost(G.stats[k]+1);
    const btn=document.createElement('button');
    btn.textContent=capped?'MAX':'+1·'+cost+'◆';
    btn.disabled=capped||G.pts<cost;
    btn.onclick=()=>{
      const res=buyStat(k); if(!res.ok) return;
      sfx.tick(); saveGame();
      if(res.cross){ sfx.perk(); schBanner(t('sch.thrBanner',{nome:res.cross.nome})); selPerk=res.cross.id; }
      renderSchool(afterWin,{stat:k});
    };
    r.appendChild(btn); rows.appendChild(r);
  }
  /* respec: rimborsa i punti stat (meno la tassa); l'albero resta */
  const rr=respecRefund(), rnet=rr-BALANCE.ECON.RESPEC_COST;
  const rb=document.createElement('button'); rb.className='ghost'; rb.style.marginTop='8px';
  rb.textContent=t('sch.respec',{n:BALANCE.ECON.RESPEC_COST});
  rb.disabled=rnet<=0;
  rb.onclick=()=>askConfirm(t('sch.respecConfirm',{n:rnet}),()=>{
    const res=respecStats(); if(!res.ok) return;
    sfx.perk(); saveGame();
    schBanner(t('sch.respecDone',{n:res.net}));
    renderSchool(afterWin);
  });
  rows.appendChild(rb);

  /* --- albero a rete --- */
  const tree=document.getElementById('schTree');
  const n=nodesOwned(), g=gradoOf(n);
  let html='<div class="thud"><span class="small">'+t('sch.grado',{nome:g.nome,n,tot:NODES_TOTAL,next:g.next&&g.next.nome,at:g.next&&g.next.at})+'</span>'+
    '<div class="bar"><i style="width:'+(n/NODES_TOTAL*100)+'%"></i></div></div>';
  html+=treeSVG(fx);
  html+='<div class="small thint">'+t('sch.treeHint')+'</div>';
  /* slot Stile */
  const slots=stileSlots(), eq=(G.stili||[]).filter(id=>G.perks[id]);
  html+='<div class="tslots"><div class="small">'+t('sch.stileLbl')+'</div><div class="tslotrow">';
  for(let i=0;i<2;i++){
    if(i>=slots){ html+='<div class="tslot small">'+t('sch.slotLocked')+'</div>'; continue; }
    const id=eq[i];
    html+='<div class="tslot'+(id?' on':'')+'"'+(id?' data-id="'+id+'"':'')+'>'+(id?'◆ '+PERKS[id].nome:t('sch.slotEmpty',{n:i+1}))+'</div>';
  }
  html+='</div></div>';
  tree.innerHTML=html;
  const pick=id=>{ sfx.tick(); selPerk=id; renderSchool(afterWin); };
  tree.querySelectorAll('.tnode').forEach(el=>{
    el.onclick=()=>pick(el.dataset.id);
    el.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); pick(el.dataset.id);
      const ng=document.querySelector('#schTree .tnode[data-id="'+el.dataset.id+'"]'); if(ng) ng.focus(); } };
  });
  tree.querySelectorAll('.tslot[data-id]').forEach(el=>{ el.onclick=()=>pick(el.dataset.id); });

  /* --- pannello dettaglio del nodo selezionato --- */
  const det=document.getElementById('schDetail');
  if(!selPerk){ det.hidden=true; }
  else{
    const p=PERKS[selPerk], owned=hasPerk(selPerk), buyable=canBuy(selPerk);
    det.hidden=false;
    let h='<div class="small">'+whereOf(p)+'</div>'+
      '<h3>'+p.nome+' <span class="tkind" style="color:'+colOf(p)+'">'+t('sch.kind.'+p.t)+'</span></h3>'+
      '<div class="tdesc">'+cap(p.desc)+'</div>';
    if(p.t===3) h+='<div class="small tprice">'+t('sch.prezzo',{txt:p.prezzo})+'</div>';
    let st;
    if(owned) st=isStile(p.id)&&!stileOn(p.id)?t('sch.stileOff'):t('sch.owned');
    else if(!reachable(p.id)) st=t('sch.needAdj');
    else if(!statOk(p.id)) st=t('sch.needStat',{stat:STAT_NAMES[p.stat],at:p.at,now:G.stats[p.stat]});
    else if(G.pts<p.costo) st=t('sch.needPts');
    else st=t('sch.canLearn');
    if(p.costo) h+='<div class="small">'+p.costo+' ◆ · '+st+'</div>';
    for(const ln of previewPerk(selPerk)){
      h+='<div class="effline"><span class="elbl">'+ln.lbl+'</span><span class="eb">'+ln.before+'</span><span class="earr">→</span><span class="ea">'+ln.after+'</span></div>';
    }
    if(perkLines(selPerk).length) h+='<div class="small" style="color:var(--dim)">'+t('sch.perkEst')+'</div>';
    det.innerHTML=h;
    if(!owned&&p.costo){
      const b=document.createElement('button'); b.className='primary';
      b.textContent=t('sch.learn',{n:p.costo}); b.disabled=!buyable;
      b.onclick=()=>{ const g0=gradoOf().i; const id=selPerk;
        if(buyPerk(id)){ sfx.perk(); saveGame();
          const g1=gradoOf();
          schBanner(g1.i>g0?t('sch.gradoBanner',{nome:g1.nome}):stileOn(id)?t('sch.stileBanner',{nome:p.nome}):t('sch.perkBanner',{nome:p.nome}));
          renderSchool(afterWin,{perk:id}); } };
      det.appendChild(b);
    } else if(owned&&isStile(p.id)){
      const b=document.createElement('button');
      b.textContent=stileOn(p.id)?t('sch.unequip'):t('sch.equip');
      b.onclick=()=>{ const was=stileOn(p.id); toggleStile(p.id); sfx.tick(); saveGame();
        if(!was) schBanner(t('sch.stileBanner',{nome:p.nome}));
        renderSchool(afterWin); };
      det.appendChild(b);
    }
  }
  /* --- uscita --- */
  const doneBtn=document.getElementById('btnSchDone');
  doneBtn.textContent=afterWin?t(afterWin.tournamentWon?'sch.toPodium':'sch.nextMatch'):t('sch.backHub');
  doneBtn.onclick=()=>{
    saveGame();
    if(afterWin&&afterWin.tournamentWon){ const kind=advanceCareer(); saveGame(); openVictory(kind); }
    else if(afterWin&&afterWin.season) openSeason();
    else if(afterWin) openBracket();
    else { show('scrHub'); refreshHub(); }
  };
}
