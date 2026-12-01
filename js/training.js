/* ============================================================
   === TRAINING ===  minigioco di riflessi
   ============================================================ */
import { BALANCE, rnd } from './balance.js';
import { G } from './state.js';
import { fnt, drawHero } from './sprites.js';
import { lowres, stage } from './scenes.js';
import { playerPal } from './customize.js';
import { saveGame } from './save.js';
import { emit } from './events.js';
import { t as i18nT } from './i18n/index.js';   // alias: `t` locale = G.train
import { sfx } from './audio.js';


export function startTrain(){
  G.train={round:0,hits:0,state:'wait',t0:performance.now(),delay:1+rnd()*1.6,flash:0,msg:''};
  document.getElementById('btnTrainGo').disabled=true;
  document.getElementById('trainMsg').textContent=i18nT('train.watchArm',{n:1,tot:BALANCE.TRAIN_ROUNDS});
}
export function trainTap(){
  const t=G.train; if(!t)return;
  const now=performance.now();
  if(t.state==='wait'){ t.state='early'; t.flash=now; t.msg=i18nT('train.early'); sfx.off(); nextTrainRound(false); }
  else if(t.state==='up'){
    const dt=(now-t.upAt)/1000, win=BALANCE.TRAIN_WINDOW+G.stats.rif*BALANCE.TRAIN_RIF;
    const ok=dt<=win; t.flash=now; t.msg=i18nT(ok?'train.hit':'train.late',{ms:Math.round(dt*1000)});
    if(ok) sfx.touch(); else sfx.off();
    nextTrainRound(ok);
  }
}
function nextTrainRound(hit){
  const t=G.train; if(hit)t.hits++;
  t.round++;
  if(t.round>=BALANCE.TRAIN_ROUNDS){ t.state='done';
    const pass=t.hits>=BALANCE.TRAIN_PASS;
    const record=t.hits>G.trainBest;
    if(record) G.trainBest=t.hits;
    let esito;
    emit('train:end',{hits:t.hits,passed:pass});
    if(pass&&!G.trainPassed){ G.trainPassed=true; G.pts++; emit('pts:earned',{n:1,src:'train'}); esito=i18nT('train.reward'); }
    else if(pass) esito=i18nT('train.passed',{record,best:G.trainBest,tot:BALANCE.TRAIN_ROUNDS});
    else esito=i18nT('train.failed',{pass:BALANCE.TRAIN_PASS,best:G.trainBest,tot:BALANCE.TRAIN_ROUNDS});
    if(pass||record) saveGame();
    document.getElementById('trainMsg').innerHTML = t.msg+'<br><b>'+t.hits+' / '+BALANCE.TRAIN_ROUNDS+'</b> — '+esito;
    const go=document.getElementById('btnTrainGo'); go.disabled=false;
    go.textContent=i18nT(pass?'train.again':'train.retry'); go.onclick=startTrain;
  } else {
    t.state='cool'; t.coolUntil=performance.now()+700;
    document.getElementById('trainMsg').textContent=t.msg+' — '+i18nT('train.round',{n:t.round+1,tot:BALANCE.TRAIN_ROUNDS});
  }
}
export function trainReset(){
  const go=document.getElementById('btnTrainGo'); go.textContent=i18nT('train.go'); go.onclick=startTrain; go.disabled=false;
  G.train=null;
  document.getElementById('trainMsg').textContent=(G.trainPassed?i18nT('train.resetPassed',{best:G.trainBest,tot:BALANCE.TRAIN_ROUNDS})
    :i18nT('train.resetNew',{pass:BALANCE.TRAIN_PASS,tot:BALANCE.TRAIN_ROUNDS}))+i18nT('train.startHint');
}
export function tickTrain(now){
  const t=G.train; if(!t)return;
  if(t.state==='wait'&&(now-t.t0)/1000>t.delay){ t.state='up'; t.upAt=now; sfx.cue();
    setTimeout(()=>{ if(G.train&&G.train.state==='up'&&G.train.upAt===t.upAt){ G.train.msg=i18nT('train.missed'); G.train.flash=performance.now(); nextTrainRound(false);} }, (BALANCE.TRAIN_WINDOW+G.stats.rif*BALANCE.TRAIN_RIF)*1000+80);
  }
  if(t.state==='cool'&&now>t.coolUntil){ t.state='wait'; t.t0=now; t.delay=0.8+rnd()*1.8; }
}
export function renderTrain(now){
  const t=G.train, up=t&&t.state==='up';
  let cw=480;
  const c=lowres('cvTrain',(x,w,h)=>{
    const gy=h-12; cw=w*2; stage(x,'palestra',false,w,h,gy);
    // il maestro: lama alzata quando è il momento (state==='up')
    drawHero(x,Math.round(w/2+36),gy,-1,{pal:{suit:'#5a4632',trim:'#d9a441',mask:'#d8d4c4'},style:'maestro',weapon:G.weapon,
      pose:up?'salute':'guard',bare:true,expr:up?'effort':'calm',t:now/1000});
    drawHero(x,Math.round(w/2-34),gy,1,{pal:playerPal(),style:'me',weapon:G.weapon,pose:t&&t.flash&&now-t.flash<250?'lunge':'guard',t:now/1000});
  });
  if(!c) return;
  if(up){ c.fillStyle='#05060e'; c.font=fnt(21); c.textAlign='center'; c.fillText(i18nT('train.now'),cw/2+2,c.canvas.height*.42+2); c.fillStyle='#ffd84d'; c.fillText(i18nT('train.now'),cw/2,c.canvas.height*.42); }
  if(t){ c.font=fnt(16); c.textAlign='left'; c.fillStyle='#05060e'; c.fillText(i18nT('train.hits',{hits:t.hits,round:t.round}),16,c.canvas.height*.3+2);
    c.fillStyle='#ece5d3'; c.fillText(i18nT('train.hits',{hits:t.hits,round:t.round}),14,c.canvas.height*.3); }
}
