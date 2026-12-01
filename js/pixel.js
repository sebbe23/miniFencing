/* ============================================================
   === PIXEL ===  motore dei personaggi (240×160, pixel art procedurale)
   Ogni schermidore è disegnato su un proprio livello (colore + id parte),
   poi una post-produzione aggiunge linee interne tra i gruppi, contorno
   selettivo e luce di taglio. Pose a chiavi con easing, IK per gambe e
   braccia, espressioni del viso, maschera alzata nel saluto.
   ============================================================ */
export const W=240,H=160;
const hex2rgb=h=>{const n=parseInt(h.slice(1),16);return[n>>16,(n>>8)&255,n&255];};
const rgb2c=(r,g,b)=>((255<<24)|((b&255)<<16)|((g&255)<<8)|(r&255))>>>0;
export const C32=h=>{const[r,g,b]=hex2rgb(h);return rgb2c(r,g,b);};
export const mixh=(a,b,t)=>{const A=hex2rgb(a),B=hex2rgb(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');};
export const cMix=(c,d,t)=>rgb2c((c&255)+((d&255)-(c&255))*t,((c>>8)&255)+(((d>>8)&255)-((c>>8)&255))*t,((c>>16)&255)+(((d>>16)&255)-((c>>16)&255))*t);
/* rampa a 5 toni con spostamento di tinta: ombre verso il viola freddo, luci verso il caldo */
export function ramp(base,o={}){
  const sh=o.shadow||'#2b2150', li=o.light||'#fff7e6';
  return [mixh(base,sh,.72),mixh(base,sh,.48),mixh(base,sh,.22),base,mixh(base,li,.55)].map(C32);
}
const L3=(()=>{const v=[-0.45,-0.75,0.55];const m=Math.hypot(...v);return v.map(x=>x/m);})();
function toneOf(nx,ny,ao){ // ao: occlusione extra (0..1)
  const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
  const i=nx*L3[0]+ny*L3[1]+nz*L3[2]-(ao||0);
  return i>0.86?4:i>0.5?3:i>0.18?2:i>-0.1?1:0;
}

class Layer{
  constructor(){ this.c=new Uint32Array(W*H); this.id=new Uint8Array(W*H); this.dk=new Uint32Array(W*H); this.x0=W;this.y0=H;this.x1=0;this.y1=0; }
  clear(){ for(let y=this.y0;y<=this.y1;y++){const o=y*W; this.id.fill(0,o+this.x0,o+this.x1+1);} this.x0=W;this.y0=H;this.x1=0;this.y1=0; }
  put(x,y,c,id,dk){ if(x<0||y<0||x>=W||y>=H) return; const i=y*W+x; this.c[i]=c; this.id[i]=id; this.dk[i]=dk;
    if(x<this.x0)this.x0=x; if(x>this.x1)this.x1=x; if(y<this.y0)this.y0=y; if(y>this.y1)this.y1=y; }
  /* capsula rastremata A→B con raggio rA→rB e profilo opzionale */
  limb(ax,ay,bx,by,rA,rB,R,id,prof,ao){
    const rm=Math.max(rA,rB)+1.5;
    const x0=Math.floor(Math.min(ax,bx)-rm),x1=Math.ceil(Math.max(ax,bx)+rm),y0=Math.floor(Math.min(ay,by)-rm),y1=Math.ceil(Math.max(ay,by)+rm);
    const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1e-6;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const px=x+.5,py=y+.5; let t=((px-ax)*dx+(py-ay)*dy)/L2; t=t<0?0:t>1?1:t;
      let r=rA+(rB-rA)*t; if(prof) r+=prof(t);
      const ox=px-(ax+dx*t),oy=py-(ay+dy*t),d=Math.hypot(ox,oy);
      if(d<=r){ const k=d/(r||1)*0.96; const n=d>0?[ox/d*k,oy/d*k]:[0,0]; this.put(x,y,R[toneOf(n[0],n[1],ao)],id,R[0]); }
    }
  }
  /* poligono (coordinate schermo) con funzione di normale */
  poly(pts,R,id,normalFn,ao){
    let x0=W,x1=0,y0=H,y1=0; for(const[p,q]of pts){x0=Math.min(x0,p);x1=Math.max(x1,p);y0=Math.min(y0,q);y1=Math.max(y1,q);}
    x0=Math.floor(x0);y0=Math.floor(y0);x1=Math.ceil(x1);y1=Math.ceil(y1);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const px=x+.5,py=y+.5; let inside=false;
      for(let i=0,j=pts.length-1;i<pts.length;j=i++){ const[xi,yi]=pts[i],[xj,yj]=pts[j];
        if(((yi>py)!==(yj>py)) && (px<(xj-xi)*(py-yi)/(yj-yi)+xi)) inside=!inside; }
      if(inside){ const n=normalFn?normalFn(px,py):[0,0]; this.put(x,y,R[toneOf(n[0],n[1],ao)],id,R[0]); }
    }
  }
  ell(cx,cy,rx,ry,id,colorFn){
    for(let y=Math.floor(cy-ry-1);y<=Math.ceil(cy+ry+1);y++)for(let x=Math.floor(cx-rx-1);x<=Math.ceil(cx+rx+1);x++){
      const u=(x+.5-cx)/rx,v=(y+.5-cy)/ry; if(u*u+v*v<=1){ const r=colorFn(u,v,x,y); if(r) this.put(x,y,r[0],id,r[1]); }
    }
  }
}
/* gruppi per le linee interne: 1 braccio dietro, 2 gamba dietro, 3 corpo, 4 gamba avanti, 5 testa, 6 braccio armato */
const GROUP=[0,1,2,2,3,3,3,4,4,3,5,6,6,6,5];
const ORDER=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14];
function composite(R,Ly,o){
  const {buf}=R; const {x0,y0,x1,y1}=Ly; if(x1<x0) return;
  const id=Ly.id,c=Ly.c,dk=Ly.dk;
  const out=o.outline, rim=o.rim, white=o.white, sil=o.sil;
  for(let y=Math.max(0,y0-1);y<=Math.min(H-1,y1+1);y++)for(let x=Math.max(0,x0-1);x<=Math.min(W-1,x1+1);x++){
    const i=y*W+x, a=id[i];
    const l=x>0?id[i-1]:0, r=x<W-1?id[i+1]:0, u=y>0?id[i-W]:0, d=y<H-1?id[i+W]:0;
    if(a){
      let col=c[i];
      // linea interna: bordo della parte davanti contro un gruppo dietro
      const g=GROUP[a];
      if((l&&GROUP[l]!==g&&ORDER[l]<ORDER[a])||(r&&GROUP[r]!==g&&ORDER[r]<ORDER[a])||(u&&GROUP[u]!==g&&ORDER[u]<ORDER[a])||(d&&GROUP[d]!==g&&ORDER[d]<ORDER[a])) col=dk[i];
      else if(a===6&&(l===5||r===5||u===5||d===5)) col=cMix(c[i],dk[i],.6);
      if(rim && !u && y>0) col=cMix(col,rim,0.55);
      if(white) col=0xffffffff; if(sil) col=sil;
      buf[i]=col;
    } else if(l||r||u||d){
      const n=l||r||u||d; const j=l?i-1:r?i+1:u?i-W:i+W;
      let oc=cMix(dk[j],out,0.6); if(white) oc=0xffffffff; if(sil) oc=sil;
      buf[i]=oc;
    }
  }
}

/* ================= PERSONAGGI =================
   Ogni archetipo ha un carattere fisso (capelli, corporatura, sguardo, modo di
   stare in guardia); i COLORI arrivano dalla palette di gioco (pal: suit, trim,
   mask, blade, glove, deco), così la personalizzazione e le palette alternative
   dei tornei restano valide. */
const SKIN={a:'#efc19a',b:'#d99a70',c:'#b97a52',d:'#f4cfae'};
const ST=(o)=>Object.assign({hairStyle:'short',hair:'#3a2a22',skin:SKIN.a,brow:'focus',build:{h:1,sh:1,th:1},idle:{amp:1,spd:1,lean:0,tip:.05},socks:'white'},o);
export const STYLES={
  me:  ST({hairStyle:'ponytail',hair:'#b2552e',skin:SKIN.a,brow:'focus',idle:{amp:1.2,spd:1,lean:0,tip:.05}}),
  cam: ST({hair:'#c9c6c0',skin:SKIN.b,brow:'calm',stubble:true,build:{h:1.08,sh:1.04,th:.95},idle:{amp:.5,spd:.6,lean:-.03,tip:.02},socks:'suit',lame:'#c4b98e'}),
  fin: ST({hairStyle:'bun',hair:'#24202e',skin:SKIN.d,brow:'sly',build:{h:1,sh:.9,th:.86},idle:{amp:2,spd:1.5,lean:.02,tip:.16},socks:'trim'}),
  agg: ST({hairStyle:'none',beard:true,hair:'#1c1418',skin:SKIN.c,brow:'angry',build:{h:.95,sh:1.24,th:1.22},idle:{amp:1.6,spd:1.25,lean:.08,tip:.08},socks:'trim'}),
  att: ST({hair:'#5a3a26',skin:SKIN.b,brow:'calm',build:{h:1.02,sh:1,th:1.04},idle:{amp:.7,spd:.7,lean:-.05,tip:.03},socks:'trim'}),
  man: ST({hairStyle:'ponytail',hair:'#1e1a22',skin:SKIN.a,brow:'sly',build:{h:.98,sh:.94,th:.92},idle:{amp:1.4,spd:1.2,lean:.03,tip:.12}}),
  mur: ST({hair:'#2a2228',skin:SKIN.c,brow:'calm',stubble:true,build:{h:1.1,sh:1.18,th:1.16},idle:{amp:.4,spd:.5,lean:-.06,tip:.02},socks:'suit'}),
  vet: ST({hair:'#dcd8d0',beard:true,skin:SKIN.b,brow:'calm',build:{h:1,sh:1.06,th:1.02},idle:{amp:.6,spd:.6,lean:0,tip:.03},socks:'suit'}),
  imp: ST({hairStyle:'bun',hair:'#c0408a',skin:SKIN.d,brow:'sly',build:{h:.96,sh:.92,th:.9},idle:{amp:2.2,spd:1.8,lean:.04,tip:.2},socks:'trim'}),
  spe: ST({hairStyle:'ponytail',hair:'#b8c0dc',skin:'#dfe4f0',brow:'calm',idle:{amp:1.2,spd:1,lean:0,tip:.05}}),
  ful: ST({hair:'#f0c838',skin:SKIN.a,brow:'angry',build:{h:1,sh:.96,th:.9},idle:{amp:1.8,spd:1.7,lean:.08,tip:.1},socks:'trim'}),
  chi: ST({hairStyle:'none',hair:'#3a3236',skin:SKIN.d,brow:'calm',build:{h:1.06,sh:.92,th:.9},idle:{amp:.3,spd:.5,lean:-.02,tip:.01}}),
  maestro: ST({hair:'#bdb7ad',beard:true,skin:SKIN.c,brow:'calm',build:{h:1,sh:1.08,th:1.06},idle:{amp:.5,spd:.55,lean:-.02,tip:.02},socks:'suit'})
};
const WHITE='#f2f3f8';
const _chars=new Map();
/* pal → personaggio pronto da disegnare (rampe precalcolate, in cache) */
export function charFor(pal,style,weapon){
  pal=pal||{}; const sid=STYLES[style]?style:'me';
  const key=sid+'|'+weapon+'|'+[pal.suit,pal.trim,pal.mask,pal.blade,pal.glove,pal.deco].join(',');
  if(_chars.has(key)) return _chars.get(key);
  const s=STYLES[sid], suit=pal.suit||'#e8e4d8', trim=pal.trim||'#7fb4ff', mask=pal.mask||'#d8d4c4';
  const ch=Object.assign({},s,{
    trim, breeches:suit, shoes:mixh(suit,'#16182a',.65), jacket:mixh('#eef0f6',suit,.16),
    socks: s.socks==='trim'?trim : s.socks==='suit'?suit : WHITE,
    sockBand: s.socks==='trim'?WHITE : trim,
    lame: weapon==='spada'?null:(s.lame||'#b3bac9'),
    glove: pal.glove||'#ece3cc', mesh:mixh('#5d6478',mask,.28), bib:mixh('#f4f4f8',mask,.4),
    deco: pal.deco||null, bladeC: C32(pal.blade||'#f4f6ff')
  });
  const r=h=>ramp(h);
  ch.R={suit:r(ch.jacket), breeches:r(ch.breeches), socks:r(ch.socks), band:r(ch.sockBand), shoes:r(ch.shoes), trim:r(ch.trim), lame:ch.lame?r(ch.lame):null,
    skin:r(ch.skin), hair:r(ch.hair), mesh:r(ch.mesh), glove:r(ch.glove), bib:r(ch.bib), sole:r('#e8e4dc')};
  ch.Rb={}; for(const k in ch.R){ const v=ch.R[k]; ch.Rb[k]=v&&[v[0],v[0],v[1],v[2],v[3]]; } // parti lontane: rampa spostata in ombra
  _chars.set(key,ch); return ch;
}

/* ================= POSE ================= */
/* unità = pixel schermo; x in avanti, y verso il basso; origine a terra sotto l'anca a riposo */
const G0={rx:0,hip:35,hipX:0,ff:15,bf:-15,ffy:0,bfy:0,toe:0,lean:.1,tilt:0,hx:13,hy:5,bl:-.24,bx:-9,by:-13,sq:0,look:0};
const KEYS=Object.keys(G0);
const P=d=>Object.assign({},G0,d);
const EASE={
  lin:t=>t, out:t=>1-(1-t)*(1-t)*(1-t), in:t=>t*t*t, io:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,
  back:t=>{const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);}, snap:t=>t<1?0:1, step:t=>t<.5?0:1
};
/* chiavi: [durata ms, posa, easing, espressione?] — la prima è il punto di partenza */
const LUNGE=P({rx:14,hip:25,ff:32,bf:-26,lean:.36,tilt:-.05,hx:24,hy:1,bl:.02,bx:-20,by:2,toe:0});
const LUNGE_SQ=Object.assign({},LUNGE,{hip:24,sq:1.2,rx:15});
const ANIM={
  AT:[[0,P({})],[120,P({rx:-2,hip:33,hx:10,hy:6,bl:-.42,lean:.04}),'out','focus'],[90,P({rx:0,hip:34,hx:24,hy:1,bl:-.02,lean:.16}),'out','effort'],
      [110,Object.assign({},LUNGE,{toe:.5,ffy:3}),'out'],[70,LUNGE_SQ,'out'],[120,LUNGE,'io']],
  FA:[[0,P({})],[90,P({rx:1,hx:19,hy:2,bl:-.32,tilt:.06}),'out','sly'],[80,P({rx:1,hx:20,hy:5,bl:.32}),'io'],[70,P({rx:2,hx:20,hy:2,bl:-.18}),'out'],
      [60,P({rx:0,hip:33,hx:16,hy:4,bl:-.1}),'in','effort'],[110,Object.assign({},LUNGE,{toe:.5,ffy:3}),'out'],[70,LUNGE_SQ,'out'],[110,LUNGE,'io']],
  PR:[[0,P({})],[80,P({rx:-3,hip:34,lean:.02,hx:9,hy:-3,bl:-1.22,tilt:-.04}),'back','focus'],[170,P({rx:-3,hip:34,lean:.02,hx:9,hy:-4,bl:-1.28})],
      [90,P({rx:3,ff:21,hip:33,lean:.22,hx:24,hy:1,bl:-.02}),'out','effort'],[130,P({rx:4,ff:21,hip:32,lean:.24,hx:24,hy:1,bl:.0}),'io']],
  CT:[[0,P({})],[110,P({rx:-1,hip:33,hx:9,hy:6,bl:-.5}),'out','focus'],[90,P({rx:4,hip:28,ff:20,lean:.46,tilt:.1,hx:24,hy:2,bl:.05,bx:-17,by:-2}),'back','effort'],[260,P({rx:4,hip:28,ff:20,lean:.46,tilt:.1,hx:24,hy:2,bl:.06,bx:-17,by:-2}),'io']],
  PF:[[0,P({})],[100,P({hx:18,hy:3,bl:-.12}),'out','focus'],[90,P({hx:19,hy:6,bl:.38,tilt:.05}),'io'],[90,P({rx:1,hx:20,hy:2,bl:-.36}),'io'],
      [110,Object.assign({},LUNGE,{bl:.12,toe:.5,ffy:3}),'out','effort'],[70,Object.assign({},LUNGE_SQ,{bl:.12}),'out'],[110,Object.assign({},LUNGE,{bl:.1}),'io']],
  RM:[[0,P({})],[90,P({hx:22,hy:2,bl:-.06}),'out','effort'],[110,Object.assign({},LUNGE,{toe:.5,ffy:3}),'out'],[90,Object.assign({},LUNGE,{hx:16,hy:3,bl:-.3})],
      [80,LUNGE_SQ,'back'],[150,LUNGE,'io']],
  SF:[[0,P({})],[110,P({rx:2,ff:25,ffy:3,toe:.6,hip:35.5}),'out','focus'],[90,P({rx:5,ff:25,ffy:0,toe:0,hip:34}),'in'],[120,P({rx:10,ff:25,bf:-10,bfy:2,hip:35.5}),'out'],[100,P({rx:12,ff:27,bf:-3,hip:35}),'io'],[60,P({rx:12})]],
  SB:[[0,P({})],[110,P({rx:-2,bf:-26,bfy:3,hip:35.5}),'out','focus'],[90,P({rx:-5,bf:-27,hip:34}),'in'],[120,P({rx:-10,ff:5,ffy:2,toe:.4,bf:-27,hip:35.5}),'out'],[100,P({rx:-12,ff:3,bf:-27,hip:35}),'io'],[60,P({rx:-12})]],
  BR:[[0,P({})],[200,P({hip:39,ff:11,bf:-11,lean:-.02,hx:9,hy:14,bl:1.05,bx:-5,by:6,tilt:-.12}),'io','tired'],[260,P({hip:39.5,ff:11,bf:-11,lean:-.04,hx:9,hy:14,bl:1.05,bx:-5,by:6,tilt:-.2,sq:-1}),'io'],
      [260,P({hip:39,ff:11,bf:-11,lean:.02,hx:9,hy:14,bl:1.05,bx:-5,by:6,tilt:-.05}),'io','calm']],
  HS:[[0,P({})],[120,P({rx:-2,hip:36,hx:10,hy:7,bl:-.6,tilt:-.1}),'back','worry'],[400,P({rx:-2,hip:36,hx:10,hy:7,bl:-.55,tilt:-.08})]],
};
const HIT=P({rx:-8,hip:36,lean:-.28,tilt:-.3,hx:9,hy:9,bl:-.9,bx:-6,by:-6});
const HIT2=P({rx:-10,hip:35,lean:-.14,tilt:-.12,hx:11,hy:7,bl:-.6});
const WIN=P({hip:40,ff:10,bf:-10,lean:-.04,tilt:-.14,hx:4,hy:-20,bl:-1.52,bx:-2,by:9});
const LOSE=P({hip:38,ff:11,bf:-11,lean:.3,tilt:.3,hx:10,hy:14,bl:1.15,bx:-4,by:10});
const SAL1=P({hip:40,ff:9,bf:-9,lean:0,tilt:0,hx:5,hy:-9,bl:-1.56,bx:-3,by:12});
const SAL2=P({hip:40,ff:9,bf:-9,lean:.04,hx:17,hy:9,bl:.9,bx:-3,by:12});
const STEP=12;

class Fencer{
  constructor(ch,base,dir){ this.ch=ch; this.base=base; this.dir=dir; this.keys=[[0,G0]]; this.t0=0; this.expr0=ch.brow; this.expr=ch.brow; this.ly=new Layer();
    this.tail=null; this.bend=0; this.prevBlade=null; this.trail=[]; this.white=0; this.sil=0; this.blink=0; this.idleOn=true; }
  /* keys come in ANIM: la prima posa viene sostituita dalla posa corrente per raccordo */
  play(keys,gt,from){ const cur=from||this.pose(gt); this.keys=[[0,cur]].concat(keys.slice(1)); this.t0=gt; this.idleOn=false;
    this.exprTimeline=keys.map(k=>k[3]); }
  to(p,dur,gt,ease='io',expr){ this.play([[0,p],[dur,p,ease,expr]],gt); }
  hold(p){ this.keys=[[0,p]]; this.t0=0; }
  pose(gt){
    const k=this.keys; let el=gt-this.t0; let acc=0;
    if(k.length===1){ return this.withIdle(k[0][1],gt); }
    for(let i=1;i<k.length;i++){ const [d,p,e,ex]=k[i]; if(ex) this.expr=ex;
      if(el<=acc+d){ const t=d?(el-acc)/d:1; const f=(EASE[e||'io'])(Math.max(0,Math.min(1,t))); const a=k[i-1][1]; const o={}; for(const q of KEYS) o[q]=a[q]+(p[q]-a[q])*f; return o; }
      acc+=d; }
    return this.withIdle(k[k.length-1][1],gt);
  }
  dur(){ let s=0; for(let i=1;i<this.keys.length;i++) s+=this.keys[i][0]; return s; }
  withIdle(p,gt){
    if(!this.idleOn) return p; const I=this.ch.idle, t=gt/1000*I.spd*2*Math.PI;
    const b=(Math.sin(t*1.6)*.5+.5)*I.amp; const o=Object.assign({},p);
    o.hip-=b; o.hx+=Math.sin(t*1.6+.9)*I.amp*.25; o.bl+=Math.sin(t*1.1)*I.tip; o.lean+=I.lean; o.hy+=Math.cos(t*1.1)*I.tip*6;
    return o;
  }
}
function ik(ax,ay,bx,by,l1,l2,pick){
  let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1e-6; const max=l1+l2-0.05; if(d>max){bx=ax+dx/d*max;by=ay+dy/d*max;dx=bx-ax;dy=by-ay;d=max;}
  const a=(l1*l1-l2*l2+d*d)/(2*d), h=Math.sqrt(Math.max(0,l1*l1-a*a)); const mx=ax+dx/d*a,my=ay+dy/d*a;
  const p1=[mx-dy/d*h,my+dx/d*h],p2=[mx+dy/d*h,my-dx/d*h]; return [pick(p1)>=pick(p2)?p1:p2,[bx,by]];
}

/* ---------- disegno del personaggio ---------- */
const HS_KEYS=['ff','bf','hx','hy','bx','by','hipX'];
/* fattore di statura da centimetri (178 cm = 1): esagerato ×1.5 perché si legga a 240×160 */
export const hsOf=cm=>1+((cm||178)-178)/178*1.5;
function drawChar(R,f,gt,gy,look){
  const ch=f.ch, d=f.dir, B=ch.build, Ly=f.ly; Ly.clear(); let p=f.pose(gt); if(f.mod){ p=Object.assign({},p); f.mod(p); }
  // f.hs = statura del tiratore (misura per altezza): sostituisce l'altezza dello stile e allunga
  // in proporzione piedi e braccia della posa (l'affondo di chi è alto arriva più lontano)
  if(f.hs&&f.hs!==1){ const k=f.hs; p=Object.assign({},p); for(const q of HS_KEYS) p[q]*=k; }
  const RR=ch.R, RB=ch.Rb, hs=f.hs||B.h;
  const ox=f.base+d*p.rx, oy=gy;
  const S=(x,y)=>[ox+d*x, oy+y];
  // scheletro (locale)
  const hip=[p.hipX,-(p.hip*hs)+p.sq*0.5];
  const FF=[p.ff,-p.ffy], BF=[p.bf,-p.bfy];
  const TH=17*hs, SN=17*hs;
  const [FK]=ik(hip[0],hip[1],FF[0],FF[1]-3,TH,SN,q=>q[0]);
  const [BK]=ik(hip[0],hip[1],BF[0],BF[1]-3,TH,SN,q=>q[0]);
  const TL=(22-p.sq)*hs, ax=[Math.sin(p.lean),-Math.cos(p.lean)], ac=[Math.cos(p.lean),Math.sin(p.lean)];
  const nk=[hip[0]+ax[0]*TL,hip[1]+ax[1]*TL];
  const hl=p.lean*.55+p.tilt; const hd=[nk[0]+Math.sin(hl)*8.5*hs+1.5, nk[1]-Math.cos(hl)*8.5*hs];
  const shF=[nk[0]+ac[0]*2.5-ax[0]*3.5, nk[1]+ac[1]*2.5-ax[1]*3.5];
  const shB=[nk[0]-ac[0]*3.5-ax[0]*3.5, nk[1]-ac[1]*3.5-ax[1]*3.5];
  const WH=[shF[0]+p.hx, shF[1]+p.hy];
  const [WE,WH2]=ik(shF[0],shF[1],WH[0],WH[1],11.5*hs,11*hs,q=>q[1]);
  const BH=f.maskOff&&!f.maskHand?[shB[0]-3, shB[1]+13]:[shB[0]+p.bx, shB[1]+p.by];
  const [BE,BH2]=ik(shB[0],shB[1],BH[0],BH[1],10*hs,9.5*hs,q=>-q[0]+q[1]*.3);
  const sc=(a)=>S(a[0],a[1]);
  const L=(a,b,rA,rB,Rp,id,prof,ao)=>{const A=sc(a),Bp=sc(b); Ly.limb(A[0],A[1],Bp[0],Bp[1],rA,rB,Rp,id,prof,ao);};
  const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const th=B.th, sw=B.sh;

  // ombra a terra
  const fx0=Math.min(S(BF[0],0)[0],S(FF[0],0)[0])-4, fx1=Math.max(S(BF[0],0)[0],S(FF[0],0)[0])+6;
  for(let x=Math.floor(fx0);x<=fx1;x++){ const e=Math.min(x-fx0,fx1-x); R.dark(x,oy,.6); if(e>2) R.dark(x,oy+1,.62); if(e>6) R.dark(x,oy-1,.8); }

  // 1 braccio dietro (manica + mano nuda)
  L(shB,BE,3.0*sw,2.5,RB.suit,1); L(BE,BH2,2.4,2.0,RB.suit,1); L(BH2,BH2,2.2,2.2,RB.skin,1);
  // 2-3 gamba dietro: coscia nei pantaloni, calza, scarpa
  const knB=lerp(BK,BF,.0);
  L(hip,BK,5.4*th,3.6*th,RB.breeches,2,t=>Math.sin(Math.PI*t)*.8);
  L(BK,[BF[0],BF[1]-3],3.4*th,2.0,RB.socks,2,t=>Math.sin(Math.PI*Math.min(1,t*1.6))*1.0*th);
  L(lerp(BK,BF,.12),lerp(BK,BF,.2),3.6*th,3.3*th,RB.band,2);
  L(BK,BK,3.7*th,3.7*th,RB.breeches,2);
  Ly.poly([S(BF[0]-5,BF[1]),S(BF[0]-5,BF[1]-3),S(BF[0]-1,BF[1]-5),S(BF[0]+3,BF[1]-3),S(BF[0]+3,BF[1])],RB.shoes,3);
  // 4 bacino nei pantaloni
  L([hip[0]-1,hip[1]],[hip[0]+1,hip[1]-1],6.2*th,6*th,RR.breeches,4);
  // 5 giacca + 6 lamé: poligono nel riferimento del busto
  const T=(u,v)=>S(hip[0]+ax[0]*u*TL+ac[0]*v, hip[1]+ax[1]*u*TL+ac[1]*v);
  const torsoN=(px,py)=>{ const lx=(px-ox)*d, ly=py-oy; const dx=lx-hip[0],dy=ly-hip[1]; const v=dx*ac[0]+dy*ac[1], u=(dx*ax[0]+dy*ax[1])/TL; const hw=7*sw;
    const na=Math.max(-1,Math.min(1,(v-0.5)/hw))*.9; const nu=u>.85?(u-.85)*3:0; return [ac[0]*na*d+ax[0]*nu*d*0, ac[1]*na-nu*.8]; };
  Ly.poly([T(-.12,-6.5*sw),T(-.12,6*sw),T(.35,5.6*sw),T(.66,7.8*sw),T(.9,6.6*sw),T(1.02,3),T(1.02,-2.5),T(.9,-6.8*sw),T(.5,-6.4*sw)],RR.suit,5,torsoN);
  if(RR.lame){
  Ly.poly([T(.08,-5.8*sw),T(.08,5.6*sw),T(.35,5.2*sw),T(.64,7.2*sw),T(.86,6.0*sw),T(.88,-6.0*sw),T(.5,-5.8*sw)],RR.lame,6,(px,py)=>{const n=torsoN(px,py); return [n[0],n[1]-.1];});
  // riflesso del lamé: banda diagonale
  for(let k=0;k<2;k++){ const a=T(.2,-2+k*1),b=T(.7,5+k*1); const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])); for(let i=0;i<=n;i++){ const x=Math.round(a[0]+(b[0]-a[0])*i/n),y=Math.round(a[1]+(b[1]-a[1])*i/n); if(Ly.id[y*W+x]===6) Ly.put(x,y,RR.lame[4],6,RR.lame[0]); } }
  // cucitura/bordino del lamé e cinturino
  { const a=T(.08,-5.8*sw),b=T(.08,5.6*sw); const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])); for(let i=0;i<=n;i++){ const x=Math.round(a[0]+(b[0]-a[0])*i/n),y=Math.round(a[1]+(b[1]-a[1])*i/n); if(Ly.id[y*W+x]===6) Ly.put(x,y,RR.trim[2],6,RR.trim[0]); } }
  }
  // decorazione: banda d'onore (o doppia) sulla giacca
  if(ch.deco){ const dbl=ch.deco==='double'; for(const u0 of (dbl?[-.09,.09]:[0])){ const a=T(.9+u0,-6.6*sw),b=T(.14+u0,6.6*sw); const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));
    for(let i=0;i<=n;i++){ const x=Math.round(a[0]+(b[0]-a[0])*i/n),y=Math.round(a[1]+(b[1]-a[1])*i/n); for(const yy of [y,y+1]){ if(x<0||x>=W||yy<0||yy>=H) continue; const id=Ly.id[yy*W+x]; if(id===5||id===6) Ly.put(x,yy,RR.trim[yy===y?3:2],id,RR.trim[0]); } } } }
  // 7-8 gamba avanti
  L(hip,FK,5.8*th,3.8*th,RR.breeches,7,t=>Math.sin(Math.PI*t)*1.0);
  L(FK,[FF[0],FF[1]-3],3.6*th,2.1,RR.socks,7,t=>Math.sin(Math.PI*Math.min(1,t*1.6))*1.1*th);
  L(lerp(FK,FF,.12),lerp(FK,FF,.2),3.8*th,3.5*th,RR.band,7);
  L(FK,FK,3.9*th,3.9*th,RR.breeches,7);
  { const tz=p.toe*3; Ly.poly([S(FF[0]-3,FF[1]),S(FF[0]-3,FF[1]-4),S(FF[0]+1,FF[1]-5),S(FF[0]+7,FF[1]-3-tz),S(FF[0]+9,FF[1]-1-tz),S(FF[0]+8,FF[1]-tz)],RR.shoes,8);
    const s0=S(FF[0]-3,FF[1]-1), s1=S(FF[0]+8,FF[1]-1-tz); for(let i=0;i<=11;i++){ const x=Math.round(s0[0]+(s1[0]-s0[0])*i/11),y=Math.round(s0[1]+(s1[1]-s0[1])*i/11); if(Ly.id[y*W+x]===8) Ly.put(x,y,RR.sole[3],8,RR.sole[1]); } }
  // 9 bavetta della maschera
  const Hc=sc(hd);
  { const bb=(x,y)=>S(hd[0]+x,hd[1]+y); Ly.poly([bb(-3,4),bb(6.5,3),bb(7.5,7),bb(4,10.5),bb(-1,9.5)],RR.bib,9,()=>[0.2,-.2]);
    const a=bb(-1,9.5),b=bb(4,10.5); for(let i=0;i<=6;i++){const x=Math.round(a[0]+(b[0]-a[0])*i/6),y=Math.round(a[1]+(b[1]-a[1])*i/6); Ly.put(x,y,RR.trim[3],9,RR.trim[0]); Ly.put(x,y-1,RR.trim[2],9,RR.trim[0]);} }
  // capelli dietro (coda / chignon)
  if(ch.hairStyle==='ponytail'&&f.tail){ const t=f.tail; for(let i=0;i<t.length-1;i++){ Ly.limb(t[i][0],t[i][1],t[i+1][0],t[i+1][1],2.4-i*.45,2.0-i*.45,RR.hair,10); } }
  if(ch.hairStyle==='bun'){ const c=S(hd[0]-7.5,hd[1]-2.5); Ly.limb(c[0],c[1],c[0],c[1],3,3,RR.hair,10); }
  // 10 testa: maschera con rete, viso dietro la rete, cinghia posteriore
  const face=ch.R.skin, mesh=RR.mesh, ex=f.expr||ch.brow;
  const rx=7.6*hs, ry=8.6*hs;
  if(f.maskOff){ drawBareHead(Ly,ch,Hc,d,ex,hs); const mh=sc([BH2[0]-1,BH2[1]+3]); Ly.ell(mh[0],mh[1],5.2,6.2,14,(u,v,x,y)=>{ const fu=u*d; if(fu>.15&&v>.45) return [RR.bib[3],RR.bib[0]]; let ti=toneOf(u*.9,v*.9); ti=Math.min(2,ti); if((x&1)===0&&(y&1)===0) ti++; return [mesh[ti],mesh[0]]; }); }
  else Ly.ell(Hc[0],Hc[1],rx,ry,10,(u,v,x,y)=>{
    const fu=u*d; const lx=Math.round(fu*rx), ly=Math.round(v*ry);
    const n=[u*.9,v*.9]; const tn=toneOf(n[0],n[1]);
    // finestra del viso
    if(lx>=0&&lx<=7&&ly>=-5&&ly<=4){
      let tone=lx>=5?3:lx>=2?3:2; if(ly<=-4) tone=2; if(lx===0) tone=1;
      let col=face[tone];
      // occhio + sopracciglio + bocca
      const eyeX=4, eyeY=-1;
      if(ex==='hurt'){ if((ly===eyeY-1&&lx===eyeX-1)||(ly===eyeY&&lx===eyeX)||(ly===eyeY+1&&lx===eyeX-1)) col=C32('#24182a'); }
      else if(ex==='happy'){ if((ly===eyeY&&(lx===eyeX-1||lx===eyeX+1))||(ly===eyeY-1&&lx===eyeX)) col=C32('#24182a'); }
      else if(ex==='tired'){ if(ly===eyeY&&lx>=eyeX-1&&lx<=eyeX+1) col=C32('#24182a'); }
      else { if(ly===eyeY||ly===eyeY+(ex==='effort'?0:1)){ if(lx===eyeX+1) col=C32('#1c1426'); else if(lx===eyeX||lx===eyeX-1) col=C32('#f4f2f0'); } }
      const brows={focus:[[3,-3],[4,-3],[5,-4]],calm:[[3,-3],[4,-3],[5,-3]],sly:[[3,-3],[4,-4],[5,-4]],angry:[[3,-4],[4,-3],[5,-3],[6,-2]],effort:[[3,-4],[4,-3],[5,-3],[6,-2]],worry:[[3,-3],[4,-4],[5,-4]],tired:[[3,-3],[4,-3],[5,-2]],hurt:[[3,-4],[4,-3],[5,-3]],happy:[[3,-4],[4,-4],[5,-4]]};
      const bc=ch.R.hair[1];
      for(const[a,b] of brows[ex]||brows.focus) if(lx===a&&ly===b) col=bc;
      const mouths={effort:[[5,2],[6,2],[5,3],[6,3]],happy:[[4,2],[5,3],[6,3],[7,2]],sly:[[5,3],[6,3],[7,2]],hurt:[[5,2],[6,2],[6,3]],angry:[[4,3],[5,3],[6,3],[7,3]],tired:[[5,3],[6,3],[5,2]]};
      for(const[a,b] of mouths[ex]||[[5,3],[6,3]]) if(lx===a&&ly===b) col=C32(ex==='effort'||ex==='hurt'||ex==='tired'?'#5a1c2a':'#8a4a46');
      if(ch.stubble&&ly>=3&&lx>=2&&lx<=6&&(x&1)&&(y&1)&&col===face[tone]) col=face[1];
      if(lx===7&&ly>=-1&&ly<=1) col=face[3]; // naso
      // rete sopra il viso: griglia leggera
      if((x&1)===0&&(y&1)===0) col=cMix(col,C32('#2a2638'),.25);
      return [col,face[0]];
    }
    // cinghia posteriore colorata
    if(fu<-.55&&v>-.35&&v<.35) return [RR.trim[tn<2?1:tn>3?3:2],RR.trim[0]];
    // rete metallica (scacchiera) con luce
    let ti=Math.min(2,tn); if((x&1)===0&&(y&1)===0) ti=Math.min(3,ti+1);
    return [mesh[ti],mesh[0]];
  });
  if(f.maskOff){ const mh=sc([BH2[0],BH2[1]]); Ly.limb(mh[0],mh[1],mh[0],mh[1],2.2,2.2,RR.skin,14); }
  // 11-13 braccio armato: manica, polsino del guanto, pugno
  L(shF,shF,3.8*sw,3.8*sw,RR.suit,11);
  L(shF,WE,3.4*sw,2.8,RR.suit,11,t=>Math.sin(Math.PI*t)*.4);
  L(WE,WH2,2.8,2.3,RR.suit,12);
  const cuffA=lerp(WE,WH2,.62); L(cuffA,lerp(WE,WH2,.95),2.6,3.6,RR.glove,13);
  L(lerp(WE,WH2,.86),lerp(WE,WH2,.88),3.5,3.5,RR.trim,13);
  L(WH2,[WH2[0]+1.5,WH2[1]],2.6,2.4,RR.glove,13);

  composite(R,Ly,{outline:look.outline,rim:look.rim,white:f.white>gt?1:0,sil:f.sil>gt?look.sil:0});

  // lama: coccia vista di taglio, impugnatura, lama con riflesso, bottone
  const bl=p.bl, hx=WH2[0]+2, hy=WH2[1];
  const len=44*hs; const pts=[]; let cx=hx,cy=hy; const segs=4, bend=f.bend;
  for(let i=0;i<=segs;i++){ pts.push([cx,cy]); const a=bl-bend*i*i*.06; cx+=Math.cos(a)*len/segs; cy+=Math.sin(a)*len/segs; }
  const bladeS=pts.map(q=>sc(q));
  // scia (smear) se la lama si è mossa molto
  if(f.prevBlade && !(f.sil>gt) && !look.solid){ const pv=f.prevBlade; const dv=Math.hypot(pv[segs][0]-bladeS[segs][0],pv[segs][1]-bladeS[segs][1]);
    if(dv>5){ for(let s=1;s<5;s++){ const t=s/5; for(let i=1;i<=segs;i++){ const a=[pv[i][0]+(bladeS[i][0]-pv[i][0])*t, pv[i][1]+(bladeS[i][1]-pv[i][1])*t]; R.light(a[0],a[1],look.smear,.35+.1*i/segs); } } } }
  f.prevBlade=bladeS;
  const bc=f.white>gt?0xffffffff:(look.solid||ch.bladeC||look.blade), bd=look.bladeLo;
  for(let i=0;i<segs;i++){ R.line(bladeS[i][0],bladeS[i][1]+1,bladeS[i+1][0],bladeS[i+1][1]+1,bd); R.line(bladeS[i][0],bladeS[i][1],bladeS[i+1][0],bladeS[i+1][1],bc); }
  const tp=bladeS[segs]; R.set(tp[0],tp[1],look.tip); R.set(tp[0]+d,tp[1],look.tip);
  // coccia: segmento perpendicolare alla lama, 2 px
  const gA=sc([hx+Math.sin(bl)*4.2,hy-Math.cos(bl)*4.2]), gB=sc([hx-Math.sin(bl)*4.2,hy+Math.cos(bl)*4.2]);
  const g1=sc([hx+1+Math.sin(bl)*4.2,hy-Math.cos(bl)*4.2+.5]), g2=sc([hx+1-Math.sin(bl)*4.2,hy+Math.cos(bl)*4.2+.5]);
  R.line(g1[0],g1[1],g2[0],g2[1],look.guard[1]); R.line(gA[0],gA[1],gB[0],gB[1],look.guard[3]); R.set((gA[0]+gB[0])/2,(gA[1]+gB[1])/2-1,look.guard[4]);
  return {tip:tp, torso:sc(lerp(hip,nk,.6)), bladeMid:bladeS[2], head:Hc, hip:sc(hip)};
}
/* coda di cavallo: catena verlet agganciata alla nuca */
function stepTail(f,gt,gy,dt){
  if(f.ch.hairStyle!=='ponytail') return;
  const p=f.pose(gt), hs=f.ch.build.h, d=f.dir;
  const hip=[p.hipX,-(p.hip*hs)]; const TL=22*hs; const nk=[hip[0]+Math.sin(p.lean)*TL,hip[1]-Math.cos(p.lean)*TL];
  const hl=p.lean*.55+p.tilt; const hd=[nk[0]+Math.sin(hl)*8.5*hs+1.5, nk[1]-Math.cos(hl)*8.5*hs];
  const anchor=[f.base+d*(p.rx+hd[0]-7), gy+hd[1]-1];
  if(!f.tail){ f.tail=[]; f.tailV=[]; for(let i=0;i<4;i++){ f.tail.push([anchor[0]-d*i*3,anchor[1]+i*2]); f.tailV.push([0,0]); } }
  const T=f.tail, V=f.tailV; T[0]=anchor; const seg=3.2;
  for(let i=1;i<T.length;i++){ V[i][1]+=0.32; V[i][0]-=d*0.05; V[i][0]*=0.82; V[i][1]*=0.82; T[i][0]+=V[i][0]; T[i][1]+=V[i][1];
    const dx=T[i][0]-T[i-1][0], dy=T[i][1]-T[i-1][1], dd=Math.hypot(dx,dy)||1; const nx=T[i-1][0]+dx/dd*seg, ny=T[i-1][1]+dy/dd*seg; V[i][0]+=(nx-T[i][0])*.5; V[i][1]+=(ny-T[i][1])*.5; T[i][0]=nx; T[i][1]=ny; }
}

/* testa scoperta: è qui che si vede il carattere */
function drawBareHead(Ly,ch,Hc,d,ex,hs){
  const RR=ch.R, rx=6.4*hs, ry=7.6*hs, st=ch.hairStyle;
  const dark=C32('#1c1426');
  Ly.ell(Hc[0],Hc[1]+.5,rx,ry,10,(u,v,x,y)=>{
    const fu=u*d, lx=Math.round(fu*rx), ly=Math.round(v*ry);
    const tn=toneOf(u*.85,v*.85);
    // capelli
    let hair=false;
    if(st==='ponytail') hair = v<-.38+fu*.08 || (fu<-.25&&v<.45);
    if(st==='bun') hair = v<-.45+fu*.12 || (fu<-.35&&v<.3);
    if(st==='short') hair = v<-.55+fu*.1 || (fu<-.55&&v<.1) || (fu<-.1&&fu>-.5&&v>-.1&&v<.45&&((x+y)&1));
    if(st==='none') hair = v<-.58+fu*.1 || (fu<-.6&&v<-.1);
    if(hair){ const hr=RR.hair; return [hr[Math.min(st==='none'?2:4,tn)],hr[0]]; }
    let col=RR.skin[Math.min(4,Math.max(1,tn))];
    if(lx<=-2&&lx>=-4&&ly>=-1&&ly<=1) col=RR.skin[1]; // orecchio
    const eyeX=3, eyeY=-1;
    if(ex==='happy'){ if((ly===eyeY&&(lx===eyeX-1||lx===eyeX+1))||(ly===eyeY-1&&lx===eyeX)) col=dark; }
    else if(ex==='tired'||ex==='hurt'){ if(ly===eyeY&&lx>=eyeX-1&&lx<=eyeX+1) col=dark; }
    else if(ly===eyeY||ly===eyeY+1){ if(lx===eyeX+1) col=dark; else if(lx===eyeX) col=C32('#f6f4f2'); }
    const brows={focus:[[2,-3],[3,-3],[4,-4]],calm:[[2,-3],[3,-3],[4,-3]],sly:[[2,-3],[3,-4],[4,-5]],angry:[[2,-4],[3,-4],[4,-3],[5,-2]],happy:[[2,-4],[3,-4],[4,-4]],tired:[[2,-3],[3,-3],[4,-2]],effort:[[2,-4],[3,-3],[4,-3],[5,-2]],hurt:[[2,-4],[3,-3],[4,-3]],worry:[[2,-3],[3,-4],[4,-4]]};
    const bc=RR.hair[1];
    for(const[a,b] of (brows[ex]||brows.focus)) if(lx===a&&ly===b) col=bc;
    if(st==='none'&&ly===-3&&lx>=1&&lx<=5) col=RR.hair[1]; // sopracciglia folte
    const mouth={happy:[[3,3],[4,4],[5,4],[6,3]],sly:[[4,4],[5,4],[6,3]],angry:[[3,4],[4,4],[5,4]],tired:[[4,4],[5,4]],focus:[[4,4],[5,4]],calm:[[4,4],[5,4]]}[ex]||[[4,4],[5,4]];
    for(const[a,b] of mouth) if(lx===a&&ly===b) col=C32('#8a3a3e');
    if(ch.stubble&&ly>=3&&lx>=0&&lx<=5&&(x&1)&&(y&1)) col=ramp('#b8b2a8')[2];
    if(ch.beard&&ly>=4&&lx>=-1&&lx<=5) col=RR.hair[2]; // barba corta
    if(lx>=6&&ly>=0&&ly<=1) col=RR.skin[3]; // naso
    return [col,RR.skin[0]];
  });
  if(st==='bun'){ Ly.limb(Hc[0]-d*5.5,Hc[1]-5,Hc[0]-d*5.5,Hc[1]-5,3,3,RR.hair,10); }
}

/* controtempo: apre la linea per invitare l'arresto, para di scatto e risponde */
/* colpo al braccio: niente affondo, il braccio si distende e la punta scende sull'avambraccio */
ANIM.BA=[[0,P({})],[110,P({rx:-1,hip:34,hx:10,hy:6,bl:-.42}),'out','focus'],[80,P({rx:3,hip:33,ff:19,lean:.2,hx:25,hy:6,bl:.24,tilt:.04}),'back','effort'],[340,P({rx:3,hip:33,ff:19,lean:.2,hx:25,hy:6,bl:.26,tilt:.04}),'io']];
ANIM.KT=[[0,P({})],[120,P({rx:-1,hx:14,hy:9,bl:.45,tilt:.04}),'out','sly'],[150,P({rx:-2,hx:14,hy:9,bl:.42})],
  [70,P({rx:-3,hip:34,lean:.02,hx:9,hy:-3,bl:-1.2,tilt:-.04}),'back','focus'],[90,P({rx:3,ff:21,hip:33,lean:.22,hx:24,hy:1,bl:-.02}),'out','effort'],
  [130,P({rx:4,ff:21,hip:32,lean:.24,hx:24,hy:1,bl:0}),'io']];
export { ANIM, P, G0, LUNGE, HIT, HIT2, WIN, LOSE, SAL1, SAL2, EASE, Fencer, drawChar, stepTail };

/* ================= RASTER =================
   buffer 240×160 su un canvas proprio; i pixel trasparenti restano trasparenti
   (ombre e luci su fondo vuoto diventano nero/colore semitrasparente) */
export class Raster{
  constructor(){ this.cv=document.createElement('canvas'); this.cv.width=W; this.cv.height=H; this.ctx=this.cv.getContext('2d');
    this.img=this.ctx.createImageData(W,H); this.buf=new Uint32Array(this.img.data.buffer); }
  clear(){ this.buf.fill(0); }
  set(x,y,c){ x=Math.round(x);y=Math.round(y); if(x<0||y<0||x>=W||y>=H) return; this.buf[y*W+x]=c; }
  dark(x,y,f){ x|=0;y|=0; if(x<0||y<0||x>=W||y>=H) return; const i=y*W+x, v=this.buf[i];
    if((v>>>24)===0){ this.buf[i]=(Math.round((1-f)*230)<<24)>>>0; return; }
    this.buf[i]=rgb2c((v&255)*f,((v>>8)&255)*f,((v>>16)&255)*f); }
  light(x,y,c,t){ x=Math.round(x);y=Math.round(y); if(x<0||y<0||x>=W||y>=H) return; const i=y*W+x, v=this.buf[i];
    if((v>>>24)===0){ this.buf[i]=((c&0xffffff)|(Math.round(t*255)<<24))>>>0; return; } this.buf[i]=cMix(v,c,t); }
  line(ax,ay,bx,by,c){ let x=Math.round(ax),y=Math.round(ay);const X=Math.round(bx),Y=Math.round(by);const dx=Math.abs(X-x),dy=-Math.abs(Y-y),sx=x<X?1:-1,sy=y<Y?1:-1;let e=dx+dy;
    for(let n=0;n<400;n++){this.set(x,y,c); if(x===X&&y===Y)break; const e2=2*e; if(e2>=dy){e+=dy;x+=sx;} if(e2<=dx){e+=dx;y+=sy;}} }
  rect(x,y,w,h,c){ for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++) this.set(i,j,c); }
  flush(){ this.ctx.putImageData(this.img,0,0); return this.cv; }
}
export const LOOK={outline:C32('#06081a'),rim:C32('#fff1c8'),blade:C32('#f4f6ff'),bladeLo:C32('#6a7090'),tip:C32('#2a2a3a'),guard:ramp('#c2c6d6'),smear:C32('#e8f0ff'),sil:C32('#05060e')};
/* sagoma piena (avversari ancora sconosciuti nell'archivio) */
export function silLook(hex){ const s=C32(hex); return Object.assign({},LOOK,{rim:0,solid:s,bladeLo:s,tip:s,guard:[s,s,s,s,s],sil:s}); }

/* cifre del tabellone (3×5) */
const DIG=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
export function digit(R,n,x,y,c,s=2){ const g=DIG[n%10]; for(let j=0;j<5;j++)for(let i=0;i<3;i++) if(g[j*3+i]==='1') R.rect(x+i*s,y+j*s,s,s,c); }

/* effetti: scintille, polvere, fiato, sudore (tempo reale in ms) */
export function drawFX(R,fx,now){
  for(const e of fx){ const t=now-e.t0; if(t<0) continue;
    if(e.k==='spark'){ if(t>320) continue; const s=Math.floor(t/45), a=3+Math.min(s,4), c1=C32('#fffbe8'), c2=C32(e.c||'#ffd23a');
      for(let i=-a;i<=a;i++){ const c=Math.abs(i)<2?c1:c2; if(s<5){R.set(e.x+i,e.y,c); R.set(e.x,e.y+i,c);} }
      if(s>=1&&s<5) for(let i=2;i<=a-1;i++){ R.set(e.x+i,e.y+i,c2);R.set(e.x-i,e.y-i,c2);R.set(e.x+i,e.y-i,c2);R.set(e.x-i,e.y+i,c2);}
      if(s>=3){ const rr=a+2; for(let k=0;k<12;k++){ const an=k/12*Math.PI*2; R.light(e.x+Math.cos(an)*rr,e.y+Math.sin(an)*rr,c2,.6);} } }
    if(e.k==='dust'){ if(t>420) continue; for(let k=-1;k<=1;k+=2){ const x=e.x+k*(2+t/40)*1.2, y=e.y-t/120; R.light(x,y,C32('#c8cce8'),.5*(1-t/420)); R.light(x+k,y,C32('#c8cce8'),.35*(1-t/420)); R.light(x,y-1,C32('#c8cce8'),.3*(1-t/420)); } }
    if(e.k==='puff'){ if(t>800) continue; const x=e.x+e.d*t/45, y=e.y-t/70; const a=.55*(1-t/800); R.light(x,y,C32('#ffffff'),a); R.light(x+1,y,C32('#ffffff'),a); R.light(x,y-1,C32('#ffffff'),a*.7); R.light(x+1,y-1,C32('#ffffff'),a*.5); }
    if(e.k==='sweat'){ if(t>600) continue; const x=e.x-e.d*t/40, y=e.y-6+t*t/18000*40; R.set(x,y,C32('#bfe8ff')); R.set(x,y+1,C32('#7cc8f0')); }
  }
}

/* ================= POSE STATICHE (schermate fuori dall'assalto) ================= */
const STILL={
  guard:G0, lunge:LUNGE, parry:P({rx:-3,hip:34,lean:.02,hx:9,hy:-4,bl:-1.28}), ct:P({rx:4,hip:28,ff:20,lean:.46,tilt:.1,hx:24,hy:2,bl:.06,bx:-17,by:-2}),
  salute:SAL1, win:WIN, lose:LOSE, hit:HIT, feint:P({rx:1,hx:19,hy:2,bl:-.32,tilt:.06}),
  breathe:P({hip:39,ff:11,bf:-11,lean:-.02,hx:9,hy:14,bl:1.05,bx:-5,by:6,tilt:-.12}),
  rest:P({hip:39,ff:11,bf:-11,lean:.02,hx:10,hy:12,bl:1.0,bx:-3,by:12}),
  step:P({rx:0,ff:22,bf:-12,hip:35.5})
};
const STILL_EXPR={lunge:'effort',parry:'focus',ct:'effort',salute:'calm',win:'happy',lose:'tired',hit:'hurt',feint:'sly',breathe:'tired',rest:'calm'};
const STILL_BARE={salute:1,win:1,lose:1,rest:1};
let _sr=null,_sf=null;
/* disegna un personaggio fermo (con respiro se 'guard') su qualunque ctx 2D.
   (x,gy) = punto a terra sotto l'anca; scale intera = pixel ingranditi */
export function drawHero(c,x,gy,dir,o){
  const ch=charFor(o.pal,o.style,o.weapon);
  const R=_sr||(_sr=new Raster()); R.clear();
  const f=_sf||(_sf=new Fencer(ch,120,1));
  f.ch=ch; f.dir=dir; f.base=120; f.tail=null; f.prevBlade=null; f.bend=0; f.white=0; f.sil=o.look&&o.look.solid?Infinity:0; f.mod=o.mod||null; f.hs=o.cm?hsOf(o.cm):0;
  const pose=o.pose||'guard';
  f.hold(o.p||STILL[pose]||G0); f.idleOn=pose==='guard';
  f.expr=o.expr||STILL_EXPR[pose]||ch.brow; f.maskOff=o.bare!=null?o.bare:!!STILL_BARE[pose]; f.maskHand=false;
  const gt=(o.t||0)*1000;
  for(let i=0;i<16;i++) stepTail(f,gt,150);
  const out=drawChar(R,f,gt,150,o.look||LOOK);
  const s=o.scale||1;
  c.save(); c.imageSmoothingEnabled=false;
  if(o.crop){ const [sx,sy,sw,sh,dx,dy]=o.crop; c.drawImage(R.flush(),sx,sy,sw,sh,dx,dy,sw*s,sh*s); }
  else c.drawImage(R.flush(),0,0,W,H,Math.round(x-120*s),Math.round(gy-150*s),W*s,H*s);
  c.restore();
  return out;
}
/* ritratto a mezzo busto per le schede 36×48 (archivio, negozio, sparring) */
export function drawBust(c,o){
  const dir=o.dir||-1;
  drawHero(c,0,0,dir,Object.assign({},o,{crop:[120+dir*11-18,150-84,36,48,0,0],scale:1}));
}
