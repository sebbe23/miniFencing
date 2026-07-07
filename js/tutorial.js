/* ============================================================
   === TUTORIAL ===  lezioni col maestro (capitoli scriptati) + glossario
   ============================================================ */
import { BALANCE } from './balance.js';
import { ACT_INFO, WEAPONS } from './data.js';
import { G } from './state.js';
import { hooks, startChoose } from './combat.js';
import { show, setVerdict, refreshHub, refreshBoutUI } from './ui.js';
import { saveGame } from './save.js';
import { breatheCount } from './perks.js';
import { sfx } from './audio.js';

const MAESTRO={ id:'maestro', nome:'Il Maestro', arma:null, tellActs:[], tell:null, base:()=>({HS:1}) };
const MAESTRO_PAL={suit:'#5a4632',trim:'#d9a441',mask:'#d8d4c4'};

/* passi di un capitolo; ins = istruzione, allow = tasti abilitati,
   ai = azione del maestro, pos = riposiziona, pre = setup extra,
   luck = esito celle contese (0: riesce l'azione del giocatore, ~1: fallisce),
   done = condizione per avanzare (default: un tempo e via) */
export const CHAPTERS=[
  { id:'cap1', titolo:'Misura e affondo', ico:'🤺',
    desc:'Passi, misura e il primo attacco.',
    unlock:()=>true,
    steps:(w)=>[
      {ins:'MAESTRO: «In guardia! Sei FUORI MISURA: da qui nessun colpo arriva. Guadagna terreno: PASSO AVANTI.»',
        allow:['SF'], ai:'HS', done:b=>b.pos[1]-b.pos[0]<=3},
      {ins:'MAESTRO: «Misura d’allungo: l’affondo ora arriva. ATTACCA!»',
        allow:['AT'], ai:'HS'},
      {ins:'MAESTRO: «Ora attacco io da lontano. Rompi la misura: PASSO INDIETRO, e il mio affondo cadrà nel vuoto.»',
        allow:['SB'], ai:'AT', pos:[5,8]},
      {ins:'MAESTRO: «Il mio attacco è caduto: sono SCOPERTO. Puniscimi: ATTACCA!»',
        allow:['AT'], ai:'HS'},
      {end:true, ins:'MAESTRO: «Misura e tempo: chi li governa comanda l’assalto. Ricordalo.»'}
    ]},
  { id:'cap2', titolo:'La difesa', ico:'⛨',
    desc:'Parata-risposta, arretrare, punire chi resta scoperto.',
    unlock:()=>true,
    steps:(w)=>[
      {ins:'MAESTRO: «Attacco io: chiudi la linea. PARA E RISPONDI.»',
        allow:['PR'], ai:'AT', pos:[5,8], luck:0},
      {ins:'MAESTRO: «C’è un’altra difesa: la distanza. Attacco ancora: PASSO INDIETRO.»',
        allow:['SB'], ai:'AT', pos:[5,8]},
      {ins:'MAESTRO: «Affondo a vuoto: sono scoperto. Anche la parata-risposta punisce: RISPONDI!»',
        allow:['PR'], ai:'HS'},
      {end:true, ins:'MAESTRO: «Parata o pedana: due modi di dire NO. Ma poi rispondi, sempre.»'}
    ]},
  { id:'cap3', titolo:'L’inganno', ico:'〰️',
    desc:'La finta batte la parata, ma controtempo e ferro la puniscono.',
    unlock:()=>true,
    steps:(w)=>[
      {ins:'MAESTRO: «Ti aspetto con la parata. Non forzare la porta chiusa: ingannala. FINTA E ATTACCO.»',
        allow:['FA'], ai:'PR', pos:[5,8], luck:0},
      {ins:'MAESTRO: «Ora però la fiuto: FINTA pure, e senti il mio CONTROTEMPO.»',
        allow:['FA'], ai:'CT', pos:[5,8]},
      {ins:'MAESTRO: «E c’è la PRESA DI FERRO: cattura la lama che ondeggia. Prova a fintare.»',
        allow:['FA'], ai:'PF', pos:[5,8], luck:0},
      {ins:'MAESTRO: «Quindi: finta solo chi para. Io paro — ingannami di nuovo!»',
        allow:['FA'], ai:'PR', pos:[5,8], luck:0},
      {end:true, ins:'MAESTRO: «L’inganno vive di lettura: finta la parata, mai il ferro né l’arresto.»'}
    ]},
  { id:'cap4', titolo:'Convenzione e iniziativa', ico:'⇄',
    desc:'A chi va il punto quando tocchiamo entrambi.',
    unlock:()=>true,
    steps:(w)=>WEAPONS[w].conv?[
      {ins:'MAESTRO: «Convenzione: se tocchiamo entrambi, il punto va a chi ha l’INIZIATIVA. Prendila: PASSO AVANTI.»',
        allow:['SF'], ai:'HS', pos:[5,8]},
      {ins:'MAESTRO: «Vedi la freccia dorata? La priorità è tua. Attacchiamo insieme: il punto sarà tuo.»',
        allow:['AT'], ai:'AT'},
      {ins:'MAESTRO: «Ora l’iniziativa la prendo IO: tu arretri, io avanzo.»',
        allow:['SB'], ai:'SF', pos:[5,8]},
      {ins:'MAESTRO: «Freccia rossa: doppia a mio favore. Ma la PRESA DI FERRO ruba la priorità: usala mentre attacco!»',
        allow:['PF'], ai:'AT', pos:[6,8]},
      {end:true, ins:'MAESTRO: «Chi avanza comanda, chi domina il ferro di più. Senza priorità, niente punto nelle doppie.»'}
    ]:[
      {ins:'MAESTRO: «In SPADA la convenzione non esiste: se tocchiamo entrambi, punto a tutti e due. Attacchiamo insieme.»',
        allow:['AT'], ai:'AT', pos:[6,8]},
      {ins:'MAESTRO: «Perciò niente doppie gratuite. Qui il CONTROTEMPO è re: io finto, tu arrestami.»',
        allow:['CT'], ai:'FA', pos:[5,8]},
      {end:true, ins:'MAESTRO: «Occhio solo al 4 pari: lì la doppia si annulla e il tempo si rigioca.»'}
    ]},
  { id:'cap5', titolo:'Il controtempo', ico:'✦',
    desc:'Arrestare l’azione composta nel suo tempo.',
    unlock:()=>G.tier>=1, unlockTxt:'Vinci il tuo primo torneo',
    steps:(w)=>[
      {ins:'MAESTRO: «Preparo una finta lunga: arrestami nel suo tempo. CONTROTEMPO!»',
        allow:['CT'], ai:'FA', pos:[5,8]},
      {ins:'MAESTRO: «Ma contro l’attacco SEMPLICE l’arresto arriva tardi. Riprova sul mio affondo.»',
        allow:['CT'], ai:'AT', pos:[5,8], luck:0.99},
      {ins:'MAESTRO: «Visto? Il controtempo si gioca sulla LETTURA. Finto ancora: ora sai cosa fare.»',
        allow:['CT'], ai:'FA', pos:[5,8]},
      {end:true, ins:'MAESTRO: «Compila l’Archivio: quando conosci il tell della finta, il controtempo è già tuo.»'}
    ]},
  { id:'cap6', titolo:'La presa di ferro', ico:'⚙',
    desc:'Dominare la lama: cattura le finte e dà priorità.',
    unlock:()=>G.tier>=1, unlockTxt:'Vinci il tuo primo torneo',
    steps:(w)=>[
      {ins:'MAESTRO: «Finta in arrivo: non indovinare, DOMINA. Prendi il mio ferro!»',
        allow:['PF'], ai:'FA', pos:[6,8], luck:0},
      {ins:'MAESTRO: «E nel doppio attacco chi ha il ferro ha la PRIORITÀ. Attacco: rispondimi col ferro.»',
        allow:['PF'], ai:'AT', pos:[6,8]},
      {ins:'MAESTRO: «Attento però: una finta stretta sfugge alla presa. Riprova.»',
        allow:['PF'], ai:'FA', pos:[6,8], luck:0.99},
      {end:true, ins:'MAESTRO: «Il ferro è potere e scommessa: domina spesso, ma non sempre.»'}
    ]},
  { id:'cap7', titolo:'Remise ed esposto', ico:'↻',
    desc:'La seconda intenzione dopo l’attacco a vuoto.',
    unlock:()=>G.circuit>=1, unlockTxt:'Raggiungi il Circuito Nazionale',
    steps:(w)=>[
      {ins:'MAESTRO: «Attacca! Io romperò la misura e il tuo affondo cadrà nel vuoto.»',
        allow:['AT'], ai:'SB', pos:[6,8]},
      {ins:'MAESTRO: «Sei scoperto, ma la punta è ancora viva: rimettila. REMISE!»',
        allow:['RM'], ai:'HS'},
      {ins:'MAESTRO: «Di nuovo: attacca, io mi sottraggo.»',
        allow:['AT'], ai:'SB', pos:[6,8]},
      {ins:'MAESTRO: «Ora però io RISPONDO: guarda chi vince tra risposta e remise.»',
        allow:['RM'], ai:'PR'},
      {end:true, ins:WEAPONS[w].conv?'MAESTRO: «La risposta ha PRIORITÀ sulla remise: rimetti solo su chi non risponde.»'
                                    :'MAESTRO: «In spada remise contro risposta è doppio: vale, ma pareggia. Scegli quando conviene.»'}
    ]},
  { id:'cap8', titolo:'La pressione', ico:'😮‍💨',
    desc:'Gestire l’affanno: respiro, tell nascosti, timer corto.',
    unlock:()=>G.circuit>=1, unlockTxt:'Raggiungi il Circuito Nazionale',
    steps:(w)=>[
      {ins:'MAESTRO: «Senti il cuore? Sopra soglia perdi i tell e il tempo si accorcia. Quando la barra sale: RESPIRA.»',
        allow:['BR'], ai:'HS', pre:b=>{ b.pressure[0]=80; }},
      {ins:'MAESTRO: «Meglio. L’altro modo di calmare i nervi è SEGNARE: chiudi il tempo a tuo favore. ATTACCA!»',
        allow:['AT'], ai:'HS', pos:[5,8]},
      {end:true, ins:'MAESTRO: «I respiri sono contati: usali quando la testa annebbia, non per abitudine.»'}
    ]}
];
export function chapterById(id){ return CHAPTERS.find(c=>c.id===id); }
export function nextChapter(){ return CHAPTERS.find(c=>!G.lessons[c.id]&&c.unlock()); }

export function startLesson(chapId){
  const chap=chapterById(chapId)||CHAPTERS[0];
  const opp={arch:'maestro',nome:'Il Maestro',pal:MAESTRO_PAL,diff:0};
  G.bout={
    opp, arch:MAESTRO, oppStats:{vel:3,tec:3,rif:3,con:3},
    weapon:G.weapon, conv:WEAPONS[G.weapon].conv,
    touches:BALANCE.TOUCHES,
    score:[0,0], pos:BALANCE.START_POS.slice(),
    prio:null, missed:[false,false], exposed:[false,false],
    pressure:[0,0], consecTaken:[0,0], breathe:[breatheCount(0),2],
    lastActs:[[],[]],
    phase:'intro', timerT0:0, timerDur:9999,
    aiChoice:null, tellOn:false, tellType:null,
    anim:null, lamps:[null,null], verdict:'', round:0,
    lesson:true, lessonId:chap.id, lessonStep:0, lessonAllow:null, lessonLuck:0,
    lessonSteps:chap.steps(G.weapon)
  };
  show('scrBout');
  setVerdict('Lezione: '+chap.titolo+'. In guardia!');
  G.bout.anim={type:'salute',t0:performance.now(),dur:1500};
  setTimeout(()=>{ if(G.bout&&G.bout.lesson) startChoose(); },1600);
  refreshBoutUI();
}

/* hook: scelta scriptata del maestro + istruzioni */
hooks.lessonChoose=function(b){
  const st=b.lessonSteps[b.lessonStep];
  if(st.pos){ b.pos=st.pos.slice(); st.pos=null; } // riposiziona solo al primo giro del passo
  if(st.pre){ st.pre(b); st.pre=null; }
  b.lessonAllow=st.allow;
  b.lessonLuck=st.luck!=null?st.luck:0.99; // 0 = riesce l'azione "buona" del giocatore
  setVerdict(st.ins);
  return st.ai;
};
/* hook: avanzamento dopo il verdetto */
hooks.lessonNext=function(){
  const b=G.bout; if(!b) return;
  const st=b.lessonSteps[b.lessonStep];
  if(!st.done||st.done(b)) b.lessonStep++;
  const nx=b.lessonSteps[b.lessonStep];
  if(nx&&nx.end){ finishLesson(nx.ins); return; }
  b.lamps=[null,null]; b.anim=null;
  startChoose();
};
function finishLesson(txt){
  const id=G.bout.lessonId;
  setVerdict(txt);
  G.bout=null;
  let award=false;
  if(!G.lessons[id]){ G.lessons[id]=true; G.pts++; award=true; }
  if(id==='cap1') G.lessonDone=true;
  saveGame();
  setTimeout(()=>{ openLessons();
    if(award){ sfx.win();
      document.getElementById('lessSub').textContent='Capitolo completato: +1 punto allenamento! ◆ '+G.pts; }
    else document.getElementById('lessSub').textContent='Capitolo ripassato. Il maestro annuisce.';
  },1800);
}
export function abortLesson(){
  G.bout=null; G.lessonDone=true; saveGame();
  openLessons();
}

/* ---------- lista capitoli ---------- */
export function openLessons(){
  const list=document.getElementById('lessList'); list.innerHTML='';
  const sugg=nextChapter();
  document.getElementById('lessSub').textContent=
    sugg?'MAESTRO: «Oggi ti consiglio: '+sugg.titolo+'.»':'MAESTRO: «Le hai viste tutte. Torna quando vuoi ripassare.»';
  for(const c of CHAPTERS){
    const unl=c.unlock(), done=!!G.lessons[c.id];
    const btn=document.createElement('button');
    btn.className='lesson'+(done?' done':'')+(!unl?' locked':'')+(sugg&&sugg.id===c.id?' sugg':'');
    btn.disabled=!unl;
    btn.innerHTML='<span class="ico">'+(unl?c.ico:'🔒')+'</span><span style="flex:1;text-align:left">'+
      '<b>'+c.titolo+'</b>'+(done?' <span class="chk">✓</span>':'')+(sugg&&sugg.id===c.id?' <span class="chk" style="color:var(--brass)">▶ consigliato</span>':'')+
      '<br><span class="small">'+(unl?c.desc+(done?'':' · +1 ◆ al completamento'):'Si sblocca: '+c.unlockTxt)+'</span></span>';
    if(unl) btn.onclick=()=>startLesson(c.id);
    list.appendChild(btn);
  }
  show('scrLessons');
}

/* ============================================================
   === GLOSSARIO ===
   ============================================================ */
const GLOSS_ACTS=[
  ['AT','Affondo diretto. Vince su chi esita, marcia o finta. A misura di marcia diventa frecciata (sciabola) o marcia d’attacco.'],
  ['FA','Prima inganna la parata, poi affonda. Batte la parata-risposta, ma il controtempo e la presa di ferro la puniscono.'],
  ['PR','Chiude la linea e risponde. Ferma l’attacco semplice; una finta riuscita la manda a vuoto.'],
  ['CT','Arresto nel tempo dell’azione composta avversaria. Spegne le finte; perde contro l’attacco semplice.'],
  ['PF','Domina il ferro avversario: cattura le finte e dà PRIORITÀ nelle azioni doppie.'],
  ['RM','Rimessa della punta dopo un attacco andato a vuoto. Valida solo se il tuo affondo è appena fallito (tasto evidenziato).'],
  ['SF','Guadagna misura e, se l’avversario non avanza, l’INIZIATIVA (priorità nelle armi convenzionali).'],
  ['SB','Rompe la misura: gli attacchi lunghi cadono nel vuoto e chi ha affondato resta scoperto.'],
  ['BR','Recupera 34 di pressione, 2 usi per assalto (di più coi perk della Scuola). Sotto pressione alta perdi i tell e il timer si accorcia del 30%.']
];
export function openGlossary(){
  const body=document.getElementById('glossBody');
  let html='<h3>Le azioni</h3>';
  for(const[a,txt]of GLOSS_ACTS) html+='<div class="small" style="margin:6px 0"><b style="color:var(--ink)">'+ACT_INFO[a].n.toUpperCase()+'</b> — '+txt+'</div>';
  html+='<h3 style="margin-top:10px">Le armi</h3>';
  html+='<div class="small" style="margin:6px 0"><b style="color:var(--ink)">FIORETTO</b> — bersaglio: tronco. Convenzione: nelle doppie decide la priorità. Colpo fuori bersaglio: alt, tempo annullato.</div>';
  html+='<div class="small" style="margin:6px 0"><b style="color:var(--ink)">SPADA</b> — bersaglio: tutto il corpo. Niente convenzione: il colpo doppio dà il punto a entrambi (sul 4 pari si annulla).</div>';
  html+='<div class="small" style="margin:6px 0"><b style="color:var(--ink)">SCIABOLA</b> — bersaglio: dalla cintura in su. Convenzione attiva. Da misura di marcia: frecciata.</div>';
  html+='<h3 style="margin-top:10px">Leggere l’avversario</h3>';
  html+='<div class="small" style="margin:6px 0">Ogni schermidore ha un TELL: un gesto che tradisce l’azione in arrivo. Osserva 8 tempi dello stesso archetipo per sbloccarne la scheda nell’Archivio: da lì in poi il tell viene evidenziato in giallo.</div>';
  html+='<div class="small" style="margin:6px 0">La PRESSIONE sale quando subisci. Sopra 70: timer −30% e niente tell. Respira per calare, o chiudi il tempo a tuo favore.</div>';
  html+='<h3 style="margin-top:10px">Crescere</h3>';
  html+='<div class="small" style="margin:6px 0">I <b style="color:var(--ink)">PUNTI ALLENAMENTO ◆</b> arrivano da assalti vinti (+2), capitoli di lezione completati (+1) e dal minigioco dei riflessi (+1, una volta). Spendili nella <b style="color:var(--ink)">SCUOLA DI SCHERMA</b>: +1 a una statistica costa 1 ◆, i perk costano 2–3 ◆.</div>';
  html+='<div class="small" style="margin:6px 0">Le statistiche a 5 e a 8 sbloccano <b style="color:var(--ink)">SOGLIE</b>: bonus automatici con nome e effetto (li vedi nella Scuola).</div>';
  body.innerHTML=html;
  if(G.bout) G.bout.pauseAt=performance.now();
  show('scrGloss');
}
export function closeGlossary(){
  if(G.bout){
    G.bout.timerT0+=performance.now()-(G.bout.pauseAt||performance.now());
    G.bout.pauseAt=null;
    show('scrBout');
  } else { show(G.weapon?'scrHub':'scrTitle'); if(G.weapon)refreshHub(); }
}
