/* ============================================================
   === SPARRING ===  rivincite libere contro archetipi battuti
   Nessun effetto su carriera e record; ◆ +1 una tantum
   alla prima vittoria in sparring contro ciascun archetipo.
   ============================================================ */
import { G } from './state.js';
import { ARCH, OPP_NAMES } from './archetypes.js';
import { WEAPONS } from './data.js';
import { newBout } from './combat.js';
import { show } from './ui.js';
import { drawFencer } from './sprites.js';

export const SPAR_LEVELS=[
  {id:'leggero', lbl:'Leggero',   d:-2},
  {id:'pari',    lbl:'Alla pari', d:0},
  {id:'duro',    lbl:'Duro',      d:2}
];
let sparLevel='pari';   // scelta di sessione, non persistita

/* «alla pari» ≈ difficoltà della finale del circuito attuale (career.js: diff = i + tier*1.2) */
export function sparDiff(d){ return Math.max(0, G.tier*1.2 + d); }

export function startSpar(archId, lvlId){
  const a=ARCH[archId]; if(!a||!G.defeated[archId]) return;
  const lvl=SPAR_LEVELS.find(l=>l.id===(lvlId||sparLevel))||SPAR_LEVELS[1];
  newBout({arch:archId, nome:OPP_NAMES[archId][0], pal:a.pal, diff:sparDiff(lvl.d), spar:true});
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
        (!G.sparRewarded[id]?'<div class="small" style="color:var(--brass)">◆ +1 alla prima vittoria in sparring</div>':'');
      const b=document.createElement('button');
      b.textContent='In pedana ▶'; b.style.flex='none'; b.style.alignSelf='center';
      b.onclick=()=>startSpar(id);
      card.appendChild(b);
    } else {
      info.innerHTML='<h3>???</h3><div class="small">'+WEAPONS[a.arma].label+' · battilo in torneo per sbloccare lo sparring.</div>';
    }
    list.appendChild(card);
  }
  document.getElementById('sparSub').textContent=any?
    'Rivincite libere: niente carriera, niente record. Scegli il livello e l’avversario.':
    'Ancora nessuno sconfitto in torneo: vinci il tuo primo incontro per aprire la sala.';
  show('scrSpar');
}
