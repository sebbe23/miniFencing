/* ============================================================
   === SPARRING ===  rivincite libere contro archetipi battuti
   Nessun effetto su carriera e record; ◆ +1 una tantum
   alla prima vittoria in sparring contro ciascun archetipo.
   ============================================================ */
import { BALANCE } from './balance.js';
import { G } from './state.js';
import { ARCH, OPP_NAMES } from './archetypes.js';
import { WEAPONS } from './data.js';
import { newBout } from './combat.js';
import { show } from './ui.js';
import { drawFencer } from './sprites.js';
import { makeGhost } from './aimodel.js';
import { t } from './i18n/index.js';

export const SPAR_LEVELS=[
  {id:'leggero', get lbl(){return t('spar.leggero')}, d:-2},
  {id:'pari',    get lbl(){return t('spar.pari')},    d:0},
  {id:'duro',    get lbl(){return t('spar.duro')},    d:2}
];
let sparLevel='pari';   // scelta di sessione, non persistita

/* «alla pari» ≈ difficoltà della finale del circuito attuale (career.js: diff = i + tier*TIER_DIFF) */
export function sparDiff(d){ return Math.max(0, G.tier*BALANCE.TIER_DIFF + d); }

export function startSpar(archId, lvlId){
  const a=ARCH[archId]; if(!a||!G.defeated[archId]) return;
  const lvl=SPAR_LEVELS.find(l=>l.id===(lvlId||sparLevel))||SPAR_LEVELS[1];
  newBout({arch:archId, nome:OPP_NAMES[archId][0], pal:a.pal, diff:sparDiff(lvl.d), spar:true});
}
/* «Sfida il tuo fantasma»: il tuo profilo (F3) come avversario — PvP asincrono a zero netcode */
export const ghostReady=()=>G.profile&&G.profile.n>=20;
export function startGhostSpar(){
  if(!ghostReady()) return;
  const lvl=SPAR_LEVELS.find(l=>l.id===sparLevel)||SPAR_LEVELS[1];
  newBout({arch:'spe', archObj:makeGhost(G.profile,{arma:G.weapon,pal:ARCH.spe.pal}),
    nome:t('endless.mirrorName',{name:G.name}), pal:ARCH.spe.pal, diff:sparDiff(lvl.d), spar:true});
}

export function openSparring(){
  const seg=document.getElementById('sparLvls'); seg.innerHTML='';
  for(const l of SPAR_LEVELS){
    const b=document.createElement('button');
    b.textContent=l.lbl; b.className='opt'+(sparLevel===l.id?'':' off');
    b.onclick=()=>{ sparLevel=l.id; openSparring(); };
    seg.appendChild(b);
  }
  const list=document.getElementById('sparList'); list.innerHTML='';
  /* il fantasma in cima: disponibile appena il profilo ha abbastanza tempi */
  const gcard=document.createElement('div'); gcard.className='card acard';
  const gmini=document.createElement('canvas'); gmini.width=36; gmini.height=48;
  const gmc=gmini.getContext('2d'); gmc.fillStyle='#10122a'; gmc.fillRect(0,0,36,48);
  gmc.save(); gmc.scale(0.5,0.5);
  drawFencer(gmc,34,92,-1, ghostReady()?ARCH.spe.pal:{suit:'#222633',trim:'#2e3344',mask:'#262b3c'},'guard',0);
  gmc.restore();
  const ginfo=document.createElement('div'); ginfo.style.flex='1';
  gcard.appendChild(gmini); gcard.appendChild(ginfo);
  if(ghostReady()){
    ginfo.innerHTML='<h3>'+t('spar.ghost')+'</h3><div class="small">'+t('spar.ghostDesc')+'</div>';
    const gb=document.createElement('button');
    gb.textContent=t('spar.go'); gb.style.flex='none'; gb.style.alignSelf='center';
    gb.onclick=()=>startGhostSpar();
    gcard.appendChild(gb);
  } else {
    ginfo.innerHTML='<h3>'+t('spar.ghost')+'</h3><div class="small">'+t('spar.ghostLocked')+'</div>';
  }
  list.appendChild(gcard);
  let any=false;
  for(const id of Object.keys(ARCH)){
    const a=ARCH[id], beaten=!!G.defeated[id];
    const card=document.createElement('div'); card.className='card acard';
    const mini=document.createElement('canvas'); mini.width=36; mini.height=48;
    const mc=mini.getContext('2d'); mc.fillStyle='#10122a'; mc.fillRect(0,0,36,48);
    mc.save(); mc.scale(0.5,0.5);
    drawFencer(mc,34,92,-1, beaten?a.pal:{suit:'#222633',trim:'#2e3344',mask:'#262b3c'},'guard',0);
    mc.restore();
    const info=document.createElement('div'); info.style.flex='1';
    card.appendChild(mini); card.appendChild(info);
    if(beaten){
      any=true;
      info.innerHTML='<h3>'+a.nome+'</h3><div class="small">'+WEAPONS[a.arma].label+' · '+a.stile+'</div>'+
        (!G.sparRewarded[id]?'<div class="small" style="color:var(--brass)">'+t('spar.reward')+'</div>':'');
      const b=document.createElement('button');
      b.textContent=t('spar.go'); b.style.flex='none'; b.style.alignSelf='center';
      b.onclick=()=>startSpar(id);
      card.appendChild(b);
    } else {
      info.innerHTML='<h3>'+t('spar.lockedName')+'</h3><div class="small">'+WEAPONS[a.arma].label+' · '+t('spar.locked')+'</div>';
    }
    list.appendChild(card);
  }
  document.getElementById('sparSub').textContent=t(any?'spar.subAny':'spar.subNone');
  show('scrSpar');
}
