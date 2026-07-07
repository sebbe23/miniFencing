/* ============================================================
   === CUSTOMIZE ===  aspetto del tiratore e titoli onorifici
   Solo estetica, nessun bonus. La DISPONIBILITÀ è sempre
   derivata dai contatori di carriera, mai salvata; si salva
   solo la scelta (G.appearance).
   ============================================================ */
import { G } from './state.js';
import { WEAPONS } from './data.js';
import { drawFencer } from './sprites.js';
import { show } from './ui.js';
import { saveGame } from './save.js';
import { sfx } from './audio.js';

const nSparWins=()=>Object.keys(G.sparRewarded).length;

export const UNLOCKS=[
  /* divisa */
  {id:'suit_classica', tipo:'suit',  val:null,      nome:'Divisa classica',  req:()=>true},
  {id:'suit_blu',      tipo:'suit',  val:'#3f4f9e', nome:'Divisa blu di sala',req:()=>G.titles>=1, reqTxt:'vinci 1 titolo'},
  {id:'suit_notte',    tipo:'suit',  val:'#2f2f3a', nome:'Divisa notturna',  req:()=>G.titles>=2, reqTxt:'vinci 2 titoli'},
  {id:'suit_cremisi',  tipo:'suit',  val:'#a03a35', nome:'Divisa cremisi',   req:()=>G.titles>=4, reqTxt:'vinci 4 titoli'},
  {id:'suit_oro',      tipo:'suit',  val:'#caa53a', nome:'Divisa dorata',    req:()=>G.elite,     reqTxt:'diventa Campione del Mondo'},
  /* maschera */
  {id:'mask_classica', tipo:'mask',  val:null,      nome:'Maschera classica',req:()=>true},
  {id:'mask_nera',     tipo:'mask',  val:'#3a3a44', nome:'Maschera nera',    req:()=>G.titles>=1, reqTxt:'vinci 1 titolo'},
  {id:'mask_argento',  tipo:'mask',  val:'#c8ccd8', nome:'Maschera argentata',req:()=>G.titles>=3,reqTxt:'vinci 3 titoli'},
  {id:'mask_oro',      tipo:'mask',  val:'#caa53a', nome:'Maschera dorata',  req:()=>G.elite,     reqTxt:'diventa Campione del Mondo'},
  /* lama */
  {id:'lama_acciaio',  tipo:'blade', val:null,      nome:'Lama d’acciaio',   req:()=>true},
  {id:'lama_brunita',  tipo:'blade', val:'#8fa2c8', nome:'Lama brunita',     req:()=>G.trainBest>=8, reqTxt:'record riflessi 8+'},
  {id:'lama_campione', tipo:'blade', val:'#ffd84d', nome:'Lama del campione',req:()=>!!G.defeated.cam, reqTxt:'batti Il Campione'},
  /* guanto */
  {id:'guanto_cuoio',  tipo:'glove', val:null,      nome:'Guanto di cuoio',  req:()=>true},
  {id:'guanto_bianco', tipo:'glove', val:'#e8e4d8', nome:'Guanto bianco',    req:()=>G.titles>=2, reqTxt:'vinci 2 titoli'},
  {id:'guanto_nero',   tipo:'glove', val:'#2a2a33', nome:'Guanto nero',      req:()=>nSparWins()>=4, reqTxt:'prima vittoria in sparring su 4 avversari'},
  /* decorazione */
  {id:'deco_niente',   tipo:'deco',  val:null,      nome:'Nessuna banda',    req:()=>true},
  {id:'deco_banda',    tipo:'deco',  val:'stripe',  nome:'Banda d’onore',    req:()=>G.titles>=3, reqTxt:'vinci 3 titoli'}
];
export const TITLES=[
  {id:null,      txt:null,                    nome:'Nessun titolo',      req:()=>true},
  {id:'t_reg',   txt:'Campione Regionale',    nome:'Campione Regionale', req:()=>G.circuit>=1||G.elite, reqTxt:'vinci il Circuito Regionale'},
  {id:'t_naz',   txt:'Campione Nazionale',    nome:'Campione Nazionale', req:()=>G.circuit>=2||G.elite, reqTxt:'vinci il Circuito Nazionale'},
  {id:'t_mondo', txt:'Campione del Mondo',    nome:'Campione del Mondo', req:()=>G.elite,               reqTxt:'sali sul tetto del mondo'},
  {id:'t_spar',  txt:'Anima della Sala',      nome:'Anima della Sala',   req:()=>nSparWins()>=4,        reqTxt:'prima vittoria in sparring su 4 avversari'},
  {id:'t_serie', txt:'L’Imbattuto',           nome:'L’Imbattuto',        req:()=>G.bestStreak>=8,       reqTxt:'8 vittorie di fila in carriera'}
];

const TIPI=[ {k:'suit',lbl:'Divisa'}, {k:'mask',lbl:'Maschera'}, {k:'blade',lbl:'Lama'}, {k:'glove',lbl:'Guanto'}, {k:'deco',lbl:'Decorazione'} ];
const DEFAULTS={suit:'#e8e4d8', mask:'#d8d4c4', blade:'#e8e8f2', glove:'#caa45a'};

/* palette del giocatore: i default replicano i letterali storici di scenes.js */
export function playerPal(){
  const a=G.appearance;
  return { suit:a.suit||DEFAULTS.suit, trim:WEAPONS[G.weapon]?WEAPONS[G.weapon].col:'#7fb4ff', mask:a.mask||DEFAULTS.mask,
           blade:a.blade||undefined, glove:a.glove||undefined, deco:a.deco||undefined };
}
/* titolo onorifico scelto (se ancora valido per questa carriera) */
export function currentTitle(){
  const t=TITLES.find(t=>t.id===G.appearance.title);
  return (t&&t.txt&&t.req())?t.txt:null;
}

function drawPreview(){
  const cv=document.getElementById('cvCustom'); if(!cv)return;
  const c=cv.getContext('2d');
  c.fillStyle='#191c33'; c.fillRect(0,0,480,140);
  c.fillStyle='#1c2038'; for(let i=0;i<8;i++)if(i%2)c.fillRect(i*60,0,60,80);
  c.fillStyle='#3c3f55'; c.fillRect(20,120,440,10);
  c.save(); c.scale(2,2);
  drawFencer(c,70,62,1,playerPal(),'guard',0);
  drawFencer(c,170,62,1,playerPal(),'lunge',1);
  c.restore();
  const t=currentTitle();
  c.fillStyle='#d9a441'; c.font='bold 11px monospace'; c.textAlign='right';
  c.fillText((G.name||'').toUpperCase(),466,24);
  if(t){ c.fillStyle='#ffd84d'; c.font='9px monospace'; c.fillText('«'+t+'»',466,38); }
}

export function openCustomize(){
  const body=document.getElementById('cusBody'); body.innerHTML='';
  for(const tp of TIPI){
    const card=document.createElement('div'); card.className='card';
    card.innerHTML='<h3>'+tp.lbl+'</h3>';
    const row=document.createElement('div'); row.className='swrow';
    const lockedTxt=[];
    for(const u of UNLOCKS.filter(u=>u.tipo===tp.k)){
      const open=u.req(), sel=G.appearance[tp.k]===u.val;
      const b=document.createElement('button');
      b.className='swatch'+(sel?' sel':'');
      b.title=u.nome;
      if(u.tipo==='deco') b.textContent=u.val?'▦':'—';
      else b.style.background=u.val||DEFAULTS[tp.k];
      if(!open){ b.disabled=true; b.textContent='🔒'; b.style.background='var(--panel2)'; lockedTxt.push('🔒 '+u.nome+' — '+u.reqTxt); }
      else b.onclick=()=>{ G.appearance[tp.k]=u.val; saveGame(); sfx.tick(); openCustomize(); };
      row.appendChild(b);
    }
    card.appendChild(row);
    if(lockedTxt.length){ const s=document.createElement('div'); s.className='small'; s.innerHTML=lockedTxt.join('<br>'); card.appendChild(s); }
    body.appendChild(card);
  }
  /* titoli onorifici */
  const card=document.createElement('div'); card.className='card';
  card.innerHTML='<h3>Titolo onorifico</h3>';
  for(const t of TITLES){
    const open=t.req(), sel=G.appearance.title===t.id;
    const b=document.createElement('button');
    b.textContent=(sel?'✓ ':'')+t.nome+(open?'':' 🔒');
    b.disabled=!open; b.style.marginTop='4px';
    if(!open) b.title=t.reqTxt;
    else b.onclick=()=>{ G.appearance.title=t.id; saveGame(); sfx.tick(); openCustomize(); };
    card.appendChild(b);
    if(!open){ const s=document.createElement('div'); s.className='small'; s.textContent='— '+t.reqTxt; card.appendChild(s); }
  }
  body.appendChild(card);
  show('scrCustom');
  drawPreview();
}
