/* ============================================================
   === SCUOLA DI SCHERMA ===  albero perk, anteprima numerica,
   spesa stat con soglie. Estratto da ui.js (Fase 2 espansione).
   ============================================================ */
import { BALANCE, clamp } from './balance.js';
import { G } from './state.js';
import { advanceCareer } from './career.js';
import { PERKS, BRANCHES, THRESHOLDS, hasPerk, canBuy, buyPerk, buyStat,
         bonus, pressDealtMul, breatheAmount, breatheCount, furiaPrio, tellAlways } from './perks.js';
import { show, refreshHub, openBracket, openVictory, STAT_NAMES, STAT_DESC } from './ui.js';
import { saveGame } from './save.js';
import { sfx } from './audio.js';

let selPerk=null;   // perk selezionato nel pannello dettaglio (per sessione di schermata)

function schBanner(txt){
  const b=document.getElementById('schBanner');
  b.hidden=true; void b.offsetWidth;   // riavvia l'animazione bannerin
  b.textContent=txt; b.hidden=false;
  clearTimeout(schBanner._t); schBanner._t=setTimeout(()=>{ b.hidden=true; },2600);
}

/* ---------- anteprima numerica ----------
   Avversario di riferimento «alla pari»: rispecchia oppStats (ai.js)
   con diff = tier*1.2 (la finale del circuito attuale) e senza bias. */
function refRif(){ return Math.round(3 + G.tier*1.2*0.9); }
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
    parEsp: P.parataEsposto + s.rif*P.parataRif + bonus('esposto')
  };
}
function perkLines(pid){
  const p=probs();
  switch(pid){
    case 'A1':{ const l=[{lbl:'Finta che inganna la parata',val:pct(p.finta)}];
      if(G.weapon==='sciabola') l.push({lbl:'Frecciata a segno',val:pct(p.fleche)});
      return l; }
    case 'A2': return [{lbl:'Pressione inflitta quando segni',val:'×'+pressDealtMul(0).toFixed(2)}];
    case 'A3': return [{lbl:'Doppia senza priorità',val:furiaPrio()?'punto a te':'nessun punto'}];
    case 'D1': return [{lbl:'Parata che ferma l’attacco',val:pct(p.parata)}];
    case 'D2': return [{lbl:'Ferro che cattura la finta',val:pct(p.ferro)}];
    case 'D3': return [{lbl:'Fuga da scoperto',val:pct(p.fuga)},{lbl:'Parata da scoperto',val:pct(p.parEsp)}];
    case 'M1': return [{lbl:'Recupero col respiro',val:String(-breatheAmount(0))}];
    case 'M2': return [{lbl:'Respiri per assalto',val:String(breatheCount(0))}];
    case 'M3': return [{lbl:'Tell sotto pressione alta',val:tellAlways()?'visibili':'nascosti'}];
  }
  return [];
}
/* prima/dopo: calcola le righe con e senza il perk (toggle temporaneo, stato ripristinato) */
export function previewPerk(pid){
  const had=Object.prototype.hasOwnProperty.call(G.perks,pid);
  delete G.perks[pid]; const before=perkLines(pid);
  G.perks[pid]=true;   const after=perkLines(pid);
  if(had) G.perks[pid]=true; else delete G.perks[pid];
  return before.map((b,i)=>({lbl:b.lbl, before:b.val, after:after[i].val}));
}

/* ---------- schermata ---------- */
export function openSchool(afterWin){
  selPerk=null;
  renderSchool(afterWin);
  show('scrSchool');
}
export function renderSchool(afterWin,fx){
  document.getElementById('schTitle').textContent=afterWin?(afterWin.tournamentWon?'Finale vinta!':'Assalto vinto!'):'Allenati e cresci';
  document.getElementById('schPts').textContent=G.pts;
  /* --- statistiche con pips e soglie --- */
  const rows=document.getElementById('schStats'); rows.innerHTML='';
  for(const k of ['vel','tec','rif','con']){
    const r=document.createElement('div'); r.className='statrow';
    let pips='';
    for(let i=1;i<=12;i++){
      const on=i<=G.stats[k], thr=(THRESHOLDS[k]||[]).some(t=>t.at===i);
      const pop=fx&&fx.stat===k&&i===G.stats[k];
      pips+='<span class="pip'+(on?' on':'')+(thr?' thr':'')+(pop?' pop':'')+'"></span>';
    }
    const thrTxt=(THRESHOLDS[k]||[]).map(t=>{
      const on=G.stats[k]>=t.at;
      return '<span class="'+(on?'thrOn':'thrOff')+'">'+t.at+' «'+t.nome+'»'+(on?' ✓':'')+'</span>';
    }).join(' · ');
    const nxt=(THRESHOLDS[k]||[]).find(t=>G.stats[k]<t.at);
    const nxtTxt=nxt?' · prossima soglia: «'+nxt.nome+'» a '+nxt.at+' (mancano '+(nxt.at-G.stats[k])+') — '+nxt.desc:'';
    r.innerHTML='<span class="sname">'+STAT_NAMES[k]+'<br><span class="small">'+STAT_DESC[k]+' · soglie: '+thrTxt+nxtTxt+'</span></span>'+
      '<span class="sval">'+G.stats[k]+'</span><span class="pips">'+pips+'</span>';
    const btn=document.createElement('button'); btn.textContent='+1'; btn.disabled=G.pts<1;
    btn.onclick=()=>{
      const res=buyStat(k); if(!res.ok) return;
      sfx.tick(); saveGame();
      if(res.cross){ sfx.perk(); schBanner('⚡ SOGLIA RAGGIUNTA — «'+res.cross.nome+'»: '+res.cross.desc); }
      renderSchool(afterWin,{stat:k});
    };
    r.appendChild(btn); rows.appendChild(r);
  }
  /* --- albero perk: 3 rami a nodi collegati --- */
  const tree=document.getElementById('schTree'); tree.innerHTML='';
  for(const br of BRANCHES){
    const col=document.createElement('div'); col.className='tbranch';
    const head=document.createElement('div'); head.className='tbhead'; head.textContent=br.ico+' '+br.nome;
    col.appendChild(head);
    br.perks.forEach((pid,i)=>{
      if(i>0){ const link=document.createElement('div');
        link.className='tlink'+(hasPerk(br.perks[i-1])?' on':''); col.appendChild(link); }
      const p=PERKS[pid], owned=hasPerk(pid), buyable=canBuy(pid);
      const node=document.createElement('button');
      node.className='tnode '+(owned?'owned':buyable?'buyable':'locked')+(selPerk===pid?' sel':'')+(fx&&fx.perk===pid?' justBought':'');
      node.innerHTML='<span class="tico">'+p.ico+'</span><span class="tcost">'+(owned?'✓':p.costo+'◆')+'</span>';
      node.title=p.nome;
      node.onclick=()=>{ sfx.tick(); selPerk=pid; renderSchool(afterWin); };
      col.appendChild(node);
    });
    tree.appendChild(col);
  }
  /* --- pannello dettaglio del perk selezionato --- */
  const det=document.getElementById('schDetail');
  if(!selPerk){ det.hidden=true; }
  else{
    const p=PERKS[selPerk], owned=hasPerk(selPerk), buyable=canBuy(selPerk);
    det.hidden=false;
    let html='<h3>'+p.ico+' '+p.nome+(owned?' <span class="chk">ATTIVO</span>':'')+'</h3>'+
      '<div class="small">'+p.desc+'</div>';
    if(!owned&&p.req&&!hasPerk(p.req)) html+='<div class="small" style="color:var(--danger)">Richiede «'+PERKS[p.req].nome+'»</div>';
    for(const ln of previewPerk(selPerk)){
      html+='<div class="effline"><span class="elbl">'+ln.lbl+'</span><span class="eb">'+ln.before+'</span><span class="earr">→</span><span class="ea">'+ln.after+'</span></div>';
    }
    html+='<div class="small" style="color:var(--dim)">Valori stimati contro un avversario alla pari del tuo circuito.</div>';
    det.innerHTML=html;
    if(!owned){
      const b=document.createElement('button'); b.className='primary';
      b.textContent='Impara — '+p.costo+' ◆'; b.disabled=!buyable;
      b.onclick=()=>{ if(buyPerk(selPerk)){ sfx.perk(); saveGame();
        schBanner('🎖 PERK SBLOCCATO — «'+p.nome+'»'); renderSchool(afterWin,{perk:selPerk}); } };
      det.appendChild(b);
    }
  }
  /* --- uscita --- */
  const doneBtn=document.getElementById('btnSchDone');
  doneBtn.textContent=afterWin?(afterWin.tournamentWon?'Al podio ▶':'Prossimo incontro ▶'):'← Sala d\'armi';
  doneBtn.onclick=()=>{
    saveGame();
    if(afterWin&&afterWin.tournamentWon){ const kind=advanceCareer(); saveGame(); openVictory(kind); }
    else if(afterWin) openBracket();
    else { show('scrHub'); refreshHub(); }
  };
}
