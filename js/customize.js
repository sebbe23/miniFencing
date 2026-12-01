/* ============================================================
   === CUSTOMIZE ===  aspetto del tiratore e titoli onorifici
   Solo estetica, nessun bonus (eccetto la statura, che è un
   compromesso di misura e non un bonus). La DISPONIBILITÀ è sempre
   derivata dai contatori di carriera, mai salvata; si salva
   solo la scelta (G.appearance).
   ============================================================ */
import { G } from './state.js';
import { BALANCE, clamp, reachKind } from './balance.js';
import { WEAPONS } from './data.js';
import { drawHero, fnt } from './sprites.js';
import { lowres, stage } from './scenes.js';
import { show } from './ui.js';
import { saveGame } from './save.js';
import { sfx } from './audio.js';
import { t } from './i18n/index.js';

const nSparWins=()=>Object.keys(G.sparRewarded).length;

/* nome via getter da cust.<id>; reqTxt via getter da chiave requisito */
const unl=(id,tipo,val,req,reqKey)=>({ id, tipo, val, req,
  get nome(){return t('cust.'+id)}, get reqTxt(){return reqKey?t(reqKey):undefined} });
export const UNLOCKS=[
  /* divisa */
  unl('suit_classica','suit',null,()=>true),
  unl('suit_blu','suit','#3f4f9e',()=>G.titles>=1,'cust.req.title1'),
  unl('suit_notte','suit','#2f2f3a',()=>G.titles>=2,'cust.req.title2'),
  unl('suit_cremisi','suit','#a03a35',()=>G.titles>=4,'cust.req.title4'),
  unl('suit_oro','suit','#caa53a',()=>G.elite,'cust.req.elite'),
  /* maschera */
  unl('mask_classica','mask',null,()=>true),
  unl('mask_nera','mask','#3a3a44',()=>G.titles>=1,'cust.req.title1'),
  unl('mask_argento','mask','#c8ccd8',()=>G.titles>=3,'cust.req.title3'),
  unl('mask_oro','mask','#caa53a',()=>G.elite,'cust.req.elite'),
  /* lama */
  unl('lama_acciaio','blade',null,()=>true),
  unl('lama_brunita','blade','#8fa2c8',()=>G.trainBest>=8,'cust.req.train8'),
  unl('lama_campione','blade','#ffd84d',()=>!!G.defeated.cam,'cust.req.beatCam'),
  /* guanto */
  unl('guanto_cuoio','glove',null,()=>true),
  unl('guanto_bianco','glove','#e8e4d8',()=>G.titles>=2,'cust.req.title2'),
  unl('guanto_nero','glove','#2a2a33',()=>nSparWins()>=4,'cust.req.spar4'),
  /* decorazione */
  unl('deco_niente','deco',null,()=>true),
  unl('deco_banda','deco','stripe',()=>G.titles>=3,'cust.req.title3')
];
const ttl=(id,req,reqKey)=>({ id, req,
  get txt(){return id?t('cust.'+id):null},
  get nome(){return t(id?'cust.'+id:'cust.t_none')},
  get reqTxt(){return reqKey?t(reqKey):undefined} });
export const TITLES=[
  ttl(null,()=>true),
  ttl('t_reg',()=>G.circuit>=1||G.elite,'cust.req.circReg'),
  ttl('t_naz',()=>G.circuit>=2||G.elite,'cust.req.circNaz'),
  ttl('t_mondo',()=>G.elite,'cust.req.world'),
  ttl('t_spar',()=>nSparWins()>=4,'cust.req.spar4'),
  ttl('t_serie',()=>G.bestStreak>=8,'cust.req.streak8'),
  ttl('t_corona',()=>(G.meta.crowns||0)>=1,'cust.req.crown'),
  ttl('t_stagione',()=>(G.meta.seasonOro||0)>=1,'cust.req.seasonOro')
];

const TIPI=[ {k:'suit'}, {k:'mask'}, {k:'blade'}, {k:'glove'}, {k:'deco'} ];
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
  const c=lowres('cvCustom',(x,w,h)=>{
    const gy=h-12; stage(x,'palestra',false,w,h,gy,260);
    drawHero(x,Math.round(w/2-60),gy,1,{pal:playerPal(),style:'me',weapon:G.weapon,pose:'rest',cm:G.height});
    drawHero(x,Math.round(w/2+4),gy,1,{pal:playerPal(),style:'me',weapon:G.weapon,pose:'lunge',cm:G.height});
  });
  if(!c) return;
  const t=currentTitle(), R=c.canvas.width-12, T=c.canvas.height*.18;
  c.textAlign='right'; c.font=fnt(16); c.fillStyle='#05060e'; c.fillText((G.name||'').toUpperCase(),R+2,T+2); c.fillStyle='#ffd84d'; c.fillText((G.name||'').toUpperCase(),R,T);
  if(t){ c.font=fnt(13); c.fillStyle='#ffe9a8'; c.fillText('«'+t+'»',R,T+16); }
  c.textAlign='left';
}

export function openCustomize(){
  const body=document.getElementById('cusBody'); body.innerHTML='';
  for(const tp of TIPI){
    const card=document.createElement('div'); card.className='card';
    card.innerHTML='<h3>'+t('cust.tipo.'+tp.k)+'</h3>';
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
  /* statura: decide l'allungo e quindi la misura personale (non è estetica: nessuna statura è migliore) */
  { const K=BALANCE.HEIGHT, locked=!!G.bracket;
    const hc=document.createElement('div'); hc.className='card';
    hc.innerHTML='<h3>'+t('cust.heightHead')+'</h3>';
    const lbl=document.createElement('div'); lbl.id='cusHeightLbl';
    const txt=()=>t('cust.heightTxt',{cm:G.height,k:t('reach.'+reachKind(G.height))});
    lbl.textContent=txt();
    const r=document.createElement('input'); r.type='range'; r.id='cusHeight'; r.min=K.min; r.max=K.max; r.step=1; r.value=G.height||K.base;
    r.style.width='100%'; r.disabled=locked; r.setAttribute('aria-label',t('cust.heightHead'));
    r.oninput=()=>{ G.height=clamp(+r.value,K.min,K.max); lbl.textContent=txt(); drawPreview(); };
    r.onchange=()=>{ saveGame(); sfx.tick(); };
    const help=document.createElement('div'); help.className='small'; help.textContent=locked?t('cust.heightLocked'):t('cust.heightHelp');
    hc.append(lbl,r,help); body.appendChild(hc); }
  /* titoli onorifici */
  const card=document.createElement('div'); card.className='card';
  card.innerHTML='<h3>'+t('cust.honorHead')+'</h3>';
  for(const tt of TITLES){
    const open=tt.req(), sel=G.appearance.title===tt.id;
    const b=document.createElement('button');
    b.textContent=(sel?'✓ ':'')+tt.nome+(open?'':' 🔒');
    b.disabled=!open; b.style.marginTop='4px';
    if(!open) b.title=tt.reqTxt;
    else b.onclick=()=>{ G.appearance.title=tt.id; saveGame(); sfx.tick(); openCustomize(); };
    card.appendChild(b);
    if(!open){ const s=document.createElement('div'); s.className='small'; s.textContent='— '+tt.reqTxt; card.appendChild(s); }
  }
  body.appendChild(card);
  show('scrCustom');
  drawPreview();
}
