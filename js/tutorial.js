/* ============================================================
   === TUTORIAL ===  lezioni col maestro (capitoli scriptati) + glossario
   ============================================================ */
import { BALANCE } from './balance.js';
import { ACT_INFO, WEAPONS } from './data.js';
import { G } from './state.js';
import { hooks, startChoose } from './combat.js';
import { show, setVerdict, refreshHub, refreshBoutUI } from './ui.js';
import { saveGame } from './save.js';
import { emit } from './events.js';
import { breatheCount } from './perks.js';
import { sfx } from './audio.js';
import { MUTS, mutIco } from './mutators.js';
import { t } from './i18n/index.js';

const MAESTRO={ id:'maestro', get nome(){return t('less.maestro')}, arma:null, tellActs:[], tell:null, base:()=>({HS:1}) };
const MAESTRO_PAL={suit:'#5a4632',trim:'#d9a441',mask:'#d8d4c4'};

/* passi di un capitolo; ins = istruzione, allow = tasti abilitati,
   ai = azione del maestro, pos = riposiziona, pre = setup extra,
   luck = esito celle contese (0: riesce l'azione del giocatore, ~1: fallisce),
   done = condizione per avanzare (default: un tempo e via) */
/* capitolo: titolo/desc/unlockTxt via getter; i testi dei passi (ins)
   sono chiavi tut.<cap>.<step> risolte quando steps() viene chiamata */
const chap=(id,ico,unlock,unlockKey,steps)=>({ id, ico, unlock, steps,
  get titolo(){return t('tut.'+id+'.titolo')},
  get desc(){return t('tut.'+id+'.desc')},
  get unlockTxt(){return unlockKey?t(unlockKey):undefined} });
export const CHAPTERS=[
  chap('cap1','🤺',()=>true,null,(w)=>[
      {ins:t('tut.cap1.s0'), allow:['SF'], ai:'HS', done:b=>b.pos[1]-b.pos[0]<=3},
      {ins:t('tut.cap1.s1'), allow:['AT'], ai:'HS'},
      {ins:t('tut.cap1.s2'), allow:['SB'], ai:'AT', pos:[5,8]},
      {ins:t('tut.cap1.s3'), allow:['AT'], ai:'HS'},
      {end:true, ins:t('tut.cap1.end')}
    ]),
  chap('cap2','⛨',()=>true,null,(w)=>[
      {ins:t('tut.cap2.s0'), allow:['PR'], ai:'AT', pos:[5,8], luck:0},
      {ins:t('tut.cap2.s1'), allow:['SB'], ai:'AT', pos:[5,8]},
      {ins:t('tut.cap2.s2'), allow:['PR'], ai:'HS'},
      {end:true, ins:t('tut.cap2.end')}
    ]),
  chap('cap3','〰️',()=>true,null,(w)=>[
      {ins:t('tut.cap3.s0'), allow:['FA'], ai:'PR', pos:[5,8], luck:0},
      {ins:t('tut.cap3.s1'), allow:['FA'], ai:'CT', pos:[5,8]},
      {ins:t('tut.cap3.s2'), allow:['FA'], ai:'PF', pos:[5,8], luck:0},
      {ins:t('tut.cap3.s3'), allow:['FA'], ai:'PR', pos:[5,8], luck:0},
      {end:true, ins:t('tut.cap3.end')}
    ]),
  chap('cap4','⇄',()=>true,null,(w)=>WEAPONS[w].conv?[
      {ins:t('tut.cap4.s0'), allow:['SF'], ai:'HS', pos:[5,8]},
      {ins:t('tut.cap4.s1'), allow:['AT'], ai:'AT'},
      {ins:t('tut.cap4.s2'), allow:['SB'], ai:'SF', pos:[5,8]},
      {ins:t('tut.cap4.s3'), allow:['AT'], ai:'SF', pos:[6,8]},
      {end:true, ins:t('tut.cap4.end')}
    ]:[
      {ins:t('tut.cap4.e0'), allow:['AT'], ai:'AT', pos:[6,8]},
      {ins:t('tut.cap4.e1'), allow:['CT'], ai:'FA', pos:[5,8]},
      {end:true, ins:t('tut.cap4.eEnd')}
    ]),
  chap('cap5','✦',()=>G.tier>=1,'tut.cap5.unlock',(w)=>[
      {ins:t('tut.cap5.s0'), allow:['CT'], ai:'FA', pos:[5,8]},
      {ins:t('tut.cap5.s1'), allow:['CT'], ai:'AT', pos:[5,8], luck:0.99},
      {ins:t('tut.cap5.s2'), allow:['CT'], ai:'FA', pos:[5,8]},
      {ins:t('tut.cap5.s3'), allow:['KT'], ai:'CT', pos:[5,8], luck:0},
      {end:true, ins:t('tut.cap5.end')}
    ]),
  chap('cap6','⚙',()=>G.tier>=1,'tut.cap6.unlock',(w)=>[
      {ins:t('tut.cap6.s0'), allow:['PF'], ai:'FA', pos:[6,8], luck:0},
      {ins:t('tut.cap6.s1'), allow:['PF'], ai:'PR', pos:[6,8], luck:0},
      {ins:t('tut.cap6.s2'), allow:['PF'], ai:'FA', pos:[6,8], luck:0.99},
      {end:true, ins:t('tut.cap6.end')}
    ]),
  chap('cap7','↻',()=>G.circuit>=1,'tut.cap7.unlock',(w)=>[
      {ins:t('tut.cap7.s0'), allow:['AT'], ai:'SB', pos:[6,8]},
      {ins:t('tut.cap7.s1'), allow:['RM'], ai:'HS'},
      {ins:t('tut.cap7.s2'), allow:['AT'], ai:'SB', pos:[6,8]},
      {ins:t('tut.cap7.s3'), allow:['RM'], ai:'PR'},
      {end:true, ins:t(WEAPONS[w].conv?'tut.cap7.endConv':'tut.cap7.endEpee')}
    ]),
  chap('cap8','😮‍💨',()=>G.circuit>=1,'tut.cap8.unlock',(w)=>[
      {ins:t('tut.cap8.s0'), allow:['BR'], ai:'HS', pre:b=>{ b.pressure[0]=80; }},
      {ins:t('tut.cap8.s1'), allow:['AT'], ai:'HS', pos:[5,8]},
      {end:true, ins:t('tut.cap8.end')}
    ])
];
export function chapterById(id){ return CHAPTERS.find(c=>c.id===id); }
export function nextChapter(){ return CHAPTERS.find(c=>!G.lessons[c.id]&&c.unlock()); }

export function startLesson(chapId){
  const chap=chapterById(chapId)||CHAPTERS[0];
  const opp={arch:'maestro',nome:t('less.maestro'),pal:MAESTRO_PAL,diff:0};
  G.bout={
    opp, arch:MAESTRO, oppStats:{vel:3,tec:3,rif:3,con:3},
    weapon:G.weapon, conv:WEAPONS[G.weapon].conv,
    touches:BALANCE.TOUCHES,
    piste:BALANCE.PISTE, startPos:BALANCE.START_POS.slice(), muts:[],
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
  setVerdict(t('less.start',{title:chap.titolo}));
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
  if(!G.lessons[id]){ G.lessons[id]=true; G.pts++; award=true; emit('lesson:done',{id}); emit('pts:earned',{n:1,src:'lesson'}); }
  if(id==='cap1') G.lessonDone=true;
  saveGame();
  setTimeout(()=>{ openLessons();
    if(award){ sfx.win();
      document.getElementById('lessSub').textContent=t('less.completed',{pts:G.pts}); }
    else document.getElementById('lessSub').textContent=t('less.repeated');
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
    sugg?t('less.suggest',{title:sugg.titolo}):t('less.allDone');
  for(const c of CHAPTERS){
    const unl=c.unlock(), done=!!G.lessons[c.id];
    const btn=document.createElement('button');
    btn.className='lesson'+(done?' done':'')+(!unl?' locked':'')+(sugg&&sugg.id===c.id?' sugg':'');
    btn.disabled=!unl;
    btn.innerHTML='<span class="ico">'+(unl?c.ico:'🔒')+'</span><span style="flex:1;text-align:left">'+
      '<b>'+c.titolo+'</b>'+(done?' <span class="chk">✓</span>':'')+(sugg&&sugg.id===c.id?' <span class="chk" style="color:var(--brass)">'+t('less.suggested')+'</span>':'')+
      '<br><span class="small">'+(unl?c.desc+(done?'':' '+t('less.reward')):t('less.locked',{req:c.unlockTxt}))+'</span></span>';
    if(unl) btn.onclick=()=>startLesson(c.id);
    list.appendChild(btn);
  }
  show('scrLessons');
}

/* ============================================================
   === GLOSSARIO ===
   ============================================================ */
const GLOSS_ORDER=['AT','FA','PR','CT','PF','KT','RM','BA','SF','SB','BR'];
export function openGlossary(){
  const body=document.getElementById('glossBody');
  const row=txt=>'<div class="small" style="margin:6px 0">'+txt+'</div>';
  let html='<h3>'+t('gloss.actsHead')+'</h3>';
  for(const a of GLOSS_ORDER) html+=row('<b style="color:var(--ink)">'+ACT_INFO[a].n.toUpperCase()+'</b> — '+t('gloss.'+a));
  html+='<h3 style="margin-top:10px">'+t('gloss.weaponsHead')+'</h3>';
  html+=row(t('gloss.wFioretto'))+row(t('gloss.wSpada'))+row(t('gloss.wSciabola'));
  html+='<h3 style="margin-top:10px">'+t('gloss.readHead')+'</h3>';
  html+=row(t('gloss.readTell'))+row(t('gloss.readPress'));
  html+='<h3 style="margin-top:10px">'+t('gloss.growHead')+'</h3>';
  html+=row(t('gloss.growPts'))+row(t('gloss.growThr'));
  /* regole speciali: schedate solo dopo averle incontrate in pedana */
  html+='<h3 style="margin-top:10px">'+t('gloss.mutsHead')+'</h3>';
  for(const m of MUTS){
    html+=row(G.meta.mutSeen[m.id]
      ? '<b style="color:var(--ink)">'+mutIco(m.id)+' '+t('mut.'+m.id).toUpperCase()+'</b> — '+t('mut.'+m.id+'.desc')
      : '<b style="color:var(--dim)">🔒 ???</b> — '+t('gloss.mutUnknown'));
  }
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
