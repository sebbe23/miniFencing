/* ============================================================
   === SHOP ===  negozio cosmetico (F5). Valuta: ✦ Lustrini
   (G.meta.gems, GLOBALE fra gli slot) — solo estetica, mai
   potere. I 17 cosmetici storici restano sbloccabili a
   milestone; questi 15 sono lo stock del negozio.
   Vetrina: 4 oggetti a settimana a −30%, scelti in modo
   deterministico dal seed della settimana (uguali per tutti).
   All'import registra i propri oggetti in UNLOCKS di
   customize.js (req = posseduto) così la selezione riusa
   il sistema esistente.
   ============================================================ */
import { BALANCE } from './balance.js';
import { rngFrom, hashSeed } from './rng.js';
import { G } from './state.js';
import { saveMeta } from './meta.js';
import { weekKey } from './weekly.js';
import { show } from './ui.js';
import { drawFencer } from './sprites.js';
import { playerPal, UNLOCKS } from './customize.js';
import { sfx } from './audio.js';
import { t } from './i18n/index.js';

const S=(id,tipo,val,band)=>({ id, tipo, val, band, get nome(){return t('cust.'+id)} });
export const SHOP_STOCK=[
  /* divise */
  S('suit_bordeaux','suit','#7a2f3a','common'),
  S('suit_ottanio','suit','#2f6b7a','common'),
  S('suit_viola','suit','#5a3a8a','rare'),
  S('suit_smeraldo','suit','#2f7a52','rare'),
  S('suit_avorio','suit','#efe6cc','prestige'),
  /* maschere */
  S('mask_rossa','mask','#8a3a3a','common'),
  S('mask_blu','mask','#3a4f8a','common'),
  S('mask_verde','mask','#3a7a52','rare'),
  S('mask_specchio','mask','#dfe8f4','prestige'),
  /* lame */
  S('lama_rame','blade','#d98a5a','common'),
  S('lama_viola','blade','#b07fe8','rare'),
  S('lama_notte','blade','#3a3a44','prestige'),
  /* guanti */
  S('guanto_rosso','glove','#a03a35','common'),
  S('guanto_oro','glove','#d9a441','prestige'),
  /* decorazione */
  S('deco_doppia','deco','double','prestige')
];
/* gli oggetti del negozio compaiono in Personalizza come sbloccabili "al negozio" */
for(const it of SHOP_STOCK){
  UNLOCKS.push({ id:it.id, tipo:it.tipo, val:it.val,
    get nome(){return t('cust.'+it.id)}, req:()=>!!G.meta.owned[it.id],
    get reqTxt(){return t('cust.reqShop')} });
}

export function featuredIds(wk){
  const rng=rngFrom(hashSeed((wk||weekKey())+'|shop'));
  const idx=SHOP_STOCK.map((_,i)=>i);
  for(let i=idx.length-1;i>0;i--){ const j=(rng()*(i+1))|0; const tmp=idx[i]; idx[i]=idx[j]; idx[j]=tmp; }
  return idx.slice(0,BALANCE.ECON.SHOP.featured).map(i=>SHOP_STOCK[i].id);
}
export function priceOf(item,feat){
  const base=BALANCE.ECON.SHOP[item.band];
  return (feat||featuredIds()).includes(item.id)?Math.round(base*BALANCE.ECON.SHOP.discount):base;
}
export function buyItem(id){
  const item=SHOP_STOCK.find(x=>x.id===id);
  if(!item||G.meta.owned[id]) return {ok:false};
  const price=priceOf(item);
  if((G.meta.gems||0)<price) return {ok:false,poor:true};
  G.meta.gems-=price; G.meta.owned[id]=true; saveMeta();
  return {ok:true,price};
}

/* ---------- schermata ---------- */
const TIPI=['suit','mask','blade','glove','deco'];
function itemCard(item,feat){
  const owned=!!G.meta.owned[item.id], price=priceOf(item,feat), isFeat=feat.includes(item.id);
  const card=document.createElement('div'); card.className='card acard shopItem'+(owned?' owned':'');
  const mini=document.createElement('canvas'); mini.width=36; mini.height=48;
  const mc=mini.getContext('2d'); mc.fillStyle='#10122a'; mc.fillRect(0,0,36,48);
  mc.save(); mc.scale(0.5,0.5);
  const pal=Object.assign({},playerPal());
  pal[item.tipo]=item.val;
  drawFencer(mc,34,92,-1,pal,'guard',0);
  mc.restore();
  const info=document.createElement('div'); info.style.flex='1';
  info.innerHTML='<h3>'+item.nome+(isFeat&&!owned?' <span class="chk" style="color:var(--yellow)">'+t('shop.featured')+'</span>':'')+'</h3>'+
    '<div class="small">'+t('cust.tipo.'+item.tipo)+' · '+t('shop.band.'+item.band)+'</div>';
  card.appendChild(mini); card.appendChild(info);
  const b=document.createElement('button'); b.style.flex='none'; b.style.alignSelf='center';
  if(owned){ b.textContent=t('shop.owned'); b.disabled=true; }
  else{
    b.textContent='✦ '+price;
    if(isFeat) b.style.borderColor='var(--yellow)';
    b.disabled=(G.meta.gems||0)<price;
    b.onclick=()=>{ const r=buyItem(item.id); if(!r.ok) return; sfx.perk(); openShop(); };
  }
  card.appendChild(b);
  return card;
}
export function openShop(){
  const feat=featuredIds();
  document.getElementById('shopGems').textContent='✦ '+(G.meta.gems||0);
  const list=document.getElementById('shopList'); list.innerHTML='';
  /* prima la vetrina della settimana, poi il resto per tipo */
  const featured=SHOP_STOCK.filter(x=>feat.includes(x.id));
  const rest=TIPI.flatMap(tp=>SHOP_STOCK.filter(x=>x.tipo===tp&&!feat.includes(x.id)));
  const head=document.createElement('h3'); head.textContent=t('shop.week'); list.appendChild(head);
  for(const it of featured) list.appendChild(itemCard(it,feat));
  const head2=document.createElement('h3'); head2.style.marginTop='10px'; head2.textContent=t('shop.stock'); list.appendChild(head2);
  for(const it of rest) list.appendChild(itemCard(it,feat));
  show('scrShop');
}
