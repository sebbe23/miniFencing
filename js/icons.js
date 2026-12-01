/* ============================================================
   === ICONE PIXEL ===  12×12 multicolore, al posto delle emoji.
   o = contorno, 1 = base, 2 = luce, 3 = ombra, altre lettere = colori
   propri dell'icona. pixelize() sostituisce le emoji note nel DOM
   con <i class="pxi"> (resta il testo originale per gli screen reader
   e per chi legge textContent: l'emoji va in un attributo).
   ============================================================ */
const O='#141024';
export const ICONS={
  trophy:{c:{"1":"#e8b030","2":"#fff0a0","3":"#a86a18","r":"#e2453d"},g:['..oooooooo..','ooo2211113oo','o1o2211113o1','o1o2211113o1','.oo2111113o.','..o2111113o.','...o21113o..','....o213o...','....o213o...','...orrrrro..','..o2111113o.','..oooooooooo']},
  calendar:{c:{"1":"#f4f1e6","2":"#ffffff","3":"#b8bccc","r":"#e2453d","s":"#ff8a7a"},g:['..o.....o...','.ooooooooooo','.ossssssssso','.orrrrrrrrro','.o222222222o','.o23o13o1o2o','.o111111111o','.o131313131o','.o111111111o','.o13131rr11o','.o333333333o','.ooooooooooo']},
  infinity:{c:{"1":"#7fd8ff","2":"#e8fbff","3":"#2a8ac0"},g:['............','............','.oooo..oooo.','o2211oo1133o','o21oo11oo13o','o1o..oo..o3o','o1o..oo..o3o','o31oo11oo33o','o3311oo1333o','.oooo..oooo.','............','............']},
  medal:{c:{"1":"#e8b030","2":"#fff0a0","3":"#a86a18","r":"#3f6fe0","s":"#e2453d","w":"#fffbe0"},g:['oooo....oooo','orrro..ossso','.orrro.osso.','..orrrosso..','...orrsso...','...oooooo...','..o221113o..','.o2211w113o.','.o21www113o.','.o2111w113o.','..o311133o..','...oooooo...']},
  target:{c:{"1":"#e2453d","2":"#ff8a7a","3":"#8a2020","w":"#f4f1e6","y":"#ffd84d"},g:['...oooooo...','..o111111o..','.o1wwwwww1o.','o1ww1111ww1o','o1w1wwww1w1o','o1w1wyyw1w1o','o1w1wyyw1w1o','o1w1wwww1w1o','o1ww1111ww3o','.o3wwwwww3o.','..o333333o..','...oooooo...']},
  book:{c:{"1":"#8a4ac0","2":"#c08aff","3":"#4a2470","w":"#f4f1e6","y":"#ffd84d"},g:['............','.oooooooooo.','o2211111113o','o21yyyyyy13o','o21y1111y13o','o21yyyyyy13o','o2111111113o','o2111111113o','o3333333333o','owwwwwwwwwwo','.oooooooooo.','............']},
  bag:{c:{"1":"#d9a441","2":"#ffe08a","3":"#8f6e2e","r":"#e2453d"},g:['....oooo....','...o....o...','...o....o...','.oooooooooo.','.o22111113o.','.o21111113o.','.o2rrrrrr3o.','.o21111113o.','.o21111113o.','.o21111133o.','.o33333333o.','.oooooooooo.']},
  gear:{c:{"1":"#a8b0cc","2":"#e8ecff","3":"#5a6488"},g:['.....oo.....','.oo.o21o.oo.','.o2o2111o13o','..o2111113o.','oo21oooo13oo','o221o..o133o','o211o..o133o','oo21oooo33oo','..o2111333o.','.o3o3333o33o','.oo.o33o.oo.','.....oo.....']},
  swords:{c:{"1":"#e8ecff","2":"#ffffff","3":"#8a90b0","y":"#d9a441"},g:['oo........oo','o2o......o2o','.o2o....o2o.','..o2o..o2o..','...o2oo2o...','....o22o....','....o33o....','...o3oo3o...','.oyo....oyo.','.oyyo..oyyo.','oyo.o..o.oyo','oo........oo']},
  mask:{c:{"1":"#d8d4c4","2":"#ffffff","3":"#8a8a9a","m":"#4a5068","n":"#2a2e40","r":"#3f6fe0"},g:['...oooooo...','..o222211o..','.o2mnmnmn1o.','.o2nmnmnm1o.','.o2mnmnmn3o.','.o1nmnmnm3o.','.o1mnmnmn3o.','..o1nmnm3o..','..o222113o..','.o22111113o.','orrrrrrrrrro','.oooooooooo.']},
  jacket:{c:{"1":"#f2f3f8","2":"#ffffff","3":"#b8bccc","r":"#3f6fe0"},g:['...oo..oo...','.oo2ooo21oo.','o221o..o113o','o2211oo1113o','o2o2111113o3','oo.211r113oo','...211r113o.','..o211r113o.','..o211r113o.','..o211r133o.','..o333r333o.','..oooooooooo']},
  scroll:{c:{"1":"#f0e4c0","2":"#fff8e0","3":"#b89a60","i":"#6a5030"},g:['.oooooooooo.','o2211111113o','.o2iiiiii1o.','.o21111113o.','.o2iiiii13o.','.o21111113o.','.o2iiiiii3o.','.o21111113o.','.o2iiii113o.','.o21111133o.','o2211113333o','.oooooooooo.']},
  lock:{c:{"1":"#8a90b0","2":"#c8cce8","3":"#4a5070","y":"#ffd84d"},g:['....oooo....','...o2..3o...','..o2o..o3o..','..o1o..o3o..','.oooooooooo.','.o22111113o.','.o2111o113o.','.o211ooo13o.','.o2111o113o.','.o2111o133o.','.o33333333o.','.oooooooooo.']},
  star:{c:{"1":"#ffd84d","2":"#fff6c0","3":"#d99a12"},g:['.....oo.....','.....o2o....','....o221o...','ooooo2111ooo','o2222111111o','.o221111113.','..o2111113o.','..o2111133o.','.o211oo1133o','.o21o..o13o.','o21o....o3o.','ooo......oo.']},
  check:{c:{"1":"#39d672","2":"#b0ffc8","3":"#1a8a40"},g:['............','..........oo','.........o2o','........o21o','.oo....o21o.','o22o..o21o..','o121oo21o...','.o12121o....','..o1213o....','...o13o.....','....oo......','............']},
  gem:{c:{"1":"#7fb4ff","2":"#e8f4ff","3":"#3a5ab0"},g:['............','...oooooo...','..o222111o..','.o22211113o.','oooooooooooo','o2221111133o','.o22111133o.','..o211133o..','...o1133o...','....o13o....','.....oo.....','............']},
  sound:{c:{"1":"#e8ecff","2":"#ffffff","3":"#8a90b0","y":"#ffd84d"},g:['.....o......','....o2o..y..','...o21o...y.','oooo21o.y..y','o2221o.y.y.y','o2111o.y.y.y','o3111o.y.y.y','oooo31o.y..y','...o31o...y.','....o3o..y..','.....o......','............']},
  back:{c:{"1":"#e8ecff","2":"#ffffff","3":"#8a90b0"},g:['............','....oo......','...o2o......','..o21oooooo.','.o21222222o.','o211111111o.','.o31333333o.','..o31oooooo.','...o3o......','....oo......','............','............']},
  lesson:{c:{"1":"#f4f1e6","2":"#ffffff","3":"#b8bccc","i":"#6a7090","r":"#e2453d"},g:['......r.....','ooooooroooo.','o2222oo1111o','o2ii2oo1ii1o','o2222oo1111o','o2ii2oo1ii1o','o2222oo1111o','o2ii2oo1ii3o','o2222oo1133o','oooo2oo3oooo','....oooo....','............']},
  crown:{c:{"1":"#ffd84d","2":"#fff6c0","3":"#c08a12","r":"#e2453d","b":"#3f6fe0"},g:['............','.o...oo...o.','o2o.o22o.o1o','o21oo21oo13o','o211121113o.','o2r111b11r3o','o2111111113o','o2111111113o','oooooooooooo','o3333333333o','oooooooooooo','............']},
  note:{c:{"1":"#e8ecff","2":"#ffffff","3":"#8a90b0"},g:['......oooooo','......o2222o','......o1oooo','......o1o...','......o1o...','......o1o...','..ooo.o1o...','.o221oo1o...','o22111o1o...','o21113o3o...','.o333oooo...','..ooo.......']},
  vibra:{c:{"1":"#3a4378","2":"#62d8ff","w":"#e8ecff"},g:['...oooooo...','o..o2222o..o','.o.o2ww2o.o.','o..o2222o..o','.o.o2222o.o.','o..o2222o..o','.o.o2222o.o.','o..o2222o..o','...o1111o...','...o1ww1o...','...o1111o...','...oooooo...']},
  disk:{c:{"1":"#3f6fe0","2":"#8ab0ff","3":"#1a3a8a","w":"#e8ecff","k":"#1a1f44"},g:['oooooooooo..','o2wwwwww1o..','o2wwwwww11o.','o2wwwwww111o','o2111111111o','o2111111111o','o21kkkkkk11o','o21kwwk2k11o','o21kwwkkk11o','o31kkkkkk13o','o3333333333o','oooooooooooo']},
  inbox:{c:{"1":"#39d672","2":"#b0ffc8","3":"#1a8a40","w":"#e8ecff","g":"#8a90b0"},g:['....oooo....','....o21o....','....o21o....','..ooo21ooo..','..o211113o..','...o2113o...','o...o13o...o','owo..oo..owo','owwo....owwo','owwwoooowwgo','oggggggggggo','oooooooooooo']},
  globe:{c:{"1":"#3f9ae0","2":"#9ad8ff","3":"#1a5a9a","g":"#39d672","h":"#1a8a40"},g:['...oooooo...','..o22gg11o..','.o2ggg1111o.','o2ggg11gg11o','o2gg111ggg1o','o21g11gggh3o','o211111gg13o','o2gg1111g13o','o1ggg111133o','.o1gg11133o.','..o311133o..','...oooooo...']},
  brain:{c:{"1":"#ff9ab8","2":"#ffd0e0","3":"#c05a80"},g:['............','..oooooooo..','.o22o2112o1o','o221o2111o1o','o2111o1111oo','o211o11o113o','o2111111o13o','o21o11111o3o','.o11o11o133o','..o3333333o.','...oo.o3o...','.......oo...']},
  bolt:{c:{"1":"#ffd84d","2":"#fff6c0","3":"#d99a12"},g:['......oooo..','.....o221o..','....o221o...','...o221o....','..o2211oooo.','.o22111113o.','.ooooo113o..','....o113o...','...o113o....','..o113o.....','..o13o......','..ooo.......']},
  fire:{c:{"1":"#ff8a2a","2":"#ffd84d","3":"#c03a1a","w":"#fff6c0"},g:['.....o......','....o1o.....','...o11o..o..','..o1121o.o1o','..o12211o11o','.o112221111o','o11222w2113o','o1122ww2113o','o112222213o.','.o11222213o.','..o311133o..','...oooooo...']},
  wind:{c:{"1":"#c8e8ff","2":"#ffffff","3":"#7a9ab8"},g:['............','......ooo...','.....o221o..','ooooooo..o1o','o222222211o.','ooooooooooo.','............','oooooooooo..','o2222222213o','oooooooo.o3o','.......o33o.','........oo..']},
  shield:{c:{"1":"#3f6fe0","2":"#8ab0ff","3":"#1a3a8a","w":"#e8ecff"},g:['oooooooooooo','o2222ww1111o','o2222ww1111o','o22wwwwww13o','o2222ww1113o','o2222ww1113o','.o222ww113o.','.o222ww113o.','..o22w113o..','...o2113o...','....o13o....','.....oo.....']},
  skull:{c:{"1":"#e8e4d8","2":"#ffffff","3":"#a8a49a","k":"#141024"},g:['...oooooo...','..o222211o..','.o22222111o.','o2211111113o','o2kk1111kk3o','o2kk1oo1kk3o','o2111oo1113o','.o21111113o.','..o1o11o3o..','..o1o11o3o..','...oooooo...','............']},
  drop:{c:{"1":"#e2453d","2":"#ff9a8a","3":"#8a1a1a"},g:['.....oo.....','....o21o....','....o21o....','...o2111o...','...o2111o...','..o221113o..','..o211113o..','.o22111113o.','.o21111113o.','.o31111133o.','..o333333o..','...oooooo...']},
  eye:{c:{"1":"#e8ecff","2":"#ffffff","3":"#8a90b0","b":"#3f6fe0","k":"#141024"},g:['............','............','....oooo....','..oo2222oo..','.o222bbb21o.','o2222bkkb11o','o2222bkkb13o','.o222bbb13o.','..oo1111oo..','....oooo....','............','............']},
  flag:{c:{"1":"#e8ecff","k":"#141024","p":"#8a6a48"},g:['oooooooooo..','op1k1k1k1ko.','opk1k1k1k1o.','op1k1k1k1ko.','opk1k1k1k1o.','opoooooooo..','opo.........','opo.........','opo.........','opo.........','opo.........','ooo.........']},
  chain:{c:{"1":"#a8b0cc","2":"#e8ecff","3":"#5a6488"},g:['............','.oooo.......','o2211o......','o2oo1o......','o1o.o1oooo..','o1oo1o2211o.','.o11o12oo1o.','..ooo1o..o3o','.....o1oo13o','.....o3331o.','......oooo..','............']},
  ruler:{c:{"1":"#ffd84d","2":"#fff6c0","3":"#c08a12"},g:['............','............','oooooooooooo','o2o2o2o2o2oo','o2o2o2o2o21o','o2121212121o','o1111111113o','o3333333333o','oooooooooooo','............','............','............']},
  weight:{c:{"1":"#5a6488","2":"#a8b0cc","b":"#c8cce8"},g:['............','............','oo........oo','o1o......o1o','o2oooooooo1o','o2bbbbbbbb1o','o1oooooooo1o','o1o......o1o','oo........oo','............','............','............']},
  face:{c:{"1":"#ffd84d","2":"#fff6c0","3":"#d99a12","k":"#141024"},g:['...oooooo...','..o222211o..','.o22211111o.','o221k11k113o','o221k11k113o','o2111111113o','o2111kk1113o','o211k11k113o','.o111kk113o.','..o311133o..','...oooooo...','............']},
  cycle:{c:{"1":"#62d8ff","2":"#c8f4ff","3":"#2a8ac0"},g:['...oooooo...','..o222211o..','.o2oooooo1oo','o2o......o1o','o1o.....o111','ooo......ooo','ooo......ooo','111o.....o3o','o3o......o3o','oo3oooooo3o.','..o333333o..','...oooooo...']},
  silver:{c:{"1":"#c8cce8","2":"#ffffff","3":"#7a809c","r":"#3f6fe0","s":"#e2453d","w":"#ffffff"},g:['oooo....oooo','orrro..ossso','.orrro.osso.','..orrrosso..','...orrsso...','...oooooo...','..o221113o..','.o2211w113o.','.o21www113o.','.o2111w113o.','..o311133o..','...oooooo...']},
  bronze:{c:{"1":"#c87a3a","2":"#f0b080","3":"#7a4418","r":"#3f6fe0","s":"#e2453d","w":"#ffe0c0"},g:['oooo....oooo','orrro..ossso','.orrro.osso.','..orrrosso..','...orrsso...','...oooooo...','..o221113o..','.o2211w113o.','.o21www113o.','.o2111w113o.','..o311133o..','...oooooo...']}
};
export function drawIcon(c,name,x,y,s=1){
  const I=ICONS[name]; if(!I) return;
  I.g.forEach((row,j)=>{ for(let i=0;i<12;i++){ const ch=row[i]; if(!ch||ch==='.') continue;
    c.fillStyle=ch==='o'?O:(I.c[ch]||O); c.fillRect(x+i*s,y+j*s,s,s); } });
}
const _url={};
export function iconURL(name){
  if(_url[name]) return _url[name];
  if(typeof document==='undefined') return '';
  const cv=document.createElement('canvas'); cv.width=12; cv.height=12; drawIcon(cv.getContext('2d'),name,0,0,1);
  return _url[name]=cv.toDataURL();
}
/* emoji del gioco → icona pixel */
export const EMOJI={
  '🤺':'swords','⚔':'swords','🗡':'swords','🤼':'swords','🏆':'trophy','📅':'calendar','♾':'infinity','🎖':'medal','🏅':'medal','🏵':'medal',
  '🥇':'medal','🥈':'silver','🥉':'bronze','🎯':'target','📖':'book','📓':'book','📚':'lesson','📋':'scroll','🛍':'bag','⚙':'gear',
  '🎽':'jacket','🔒':'lock','🔊':'sound','🎵':'note','📳':'vibra','💾':'disk','📥':'inbox','🌐':'globe','🌍':'globe','🧠':'brain',
  '⚡':'bolt','👑':'crown','🔥':'fire','💨':'wind','🌬':'wind','🌫':'wind','🛡':'shield','☠':'skull','🩸':'drop','👁':'eye',
  '🏁':'flag','🔗':'chain','📏':'ruler','🏋':'weight','😮':'face','🔃':'cycle','💎':'gem','★':'star'
};
const RX=new RegExp('('+Object.keys(EMOJI).map(e=>e.replace(/[*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')\ufe0f?','gu');
const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','INPUT','CANVAS']);
export function pxIcon(name,cls){ const i=document.createElement('i'); i.className='pxi'+(cls?' '+cls:''); i.style.setProperty('--px','url('+iconURL(name)+')'); return i; }
/* sostituisce le emoji nei nodi di testo sotto root */
export function pixelize(root){
  if(!root) return;
  const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{
    for(let p=n.parentNode;p&&p!==root.parentNode;p=p.parentNode){ if(SKIP.has(p.nodeName)||(p.classList&&p.classList.contains('pxi'))) return NodeFilter.FILTER_REJECT; }
    RX.lastIndex=0; return RX.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP; }});
  const todo=[]; for(let n=walk.nextNode();n;n=walk.nextNode()) todo.push(n);
  for(const n of todo){
    const parts=n.nodeValue.split(RX), frag=document.createDocumentFragment();
    for(let k=0;k<parts.length;k++){ const s=parts[k]; if(!s) continue;
      if(k%2===1){ const i=pxIcon(EMOJI[s]); i.dataset.e=s; i.setAttribute('role','img'); i.setAttribute('aria-label',s); frag.appendChild(i); }
      else frag.appendChild(document.createTextNode(s)); }
    n.parentNode.replaceChild(frag,n);
  }
}
/* osserva il DOM del gioco: ogni testo nuovo (i18n, liste) passa da pixelize */
export function watchIcons(root){
  pixelize(root);
  let queued=false;
  new MutationObserver(()=>{ if(queued) return; queued=true; queueMicrotask(()=>{ queued=false; pixelize(root); }); })
    .observe(root,{childList:true,subtree:true,characterData:true});
}
