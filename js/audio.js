/* ============================================================
   === AUDIO ===  SFX e musica sintetizzati (Web Audio, zero asset)
   ============================================================ */
import { G } from './state.js';

let ac=null, master=null, musicGain=null;
let musicName=null, musicTimer=null, musicStep=0, musicNext=0;
let heartTimer=null;

function ctx(){
  if(!ac){
    ac=new (window.AudioContext||window.webkitAudioContext)();
    master=ac.createGain(); master.gain.value=0.25; master.connect(ac.destination);
    musicGain=ac.createGain(); musicGain.gain.value=0.5; musicGain.connect(master);
  }
  if(ac.state==='suspended') ac.resume();
  return ac;
}
/* da chiamare al primo gesto utente (sblocco autoplay) */
export function unlock(){ try{ ctx(); }catch(e){} }

function tone(freq,dur,{type='square',vol=1,when=0,slide=0,dest}={}){
  if(!ac) return;
  const t0=ac.currentTime+when;
  const o=ac.createOscillator(), g=ac.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t0);
  if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t0+dur);
  g.gain.setValueAtTime(vol,t0);
  g.gain.exponentialRampToValueAtTime(0.001,t0+dur);
  o.connect(g); g.connect(dest||master);
  o.start(t0); o.stop(t0+dur+0.02);
}
function noise(dur,{vol=1,when=0,freq=1800,q=1}={}){
  if(!ac) return;
  const t0=ac.currentTime+when;
  const n=Math.floor(ac.sampleRate*dur);
  const buf=ac.createBuffer(1,n,ac.sampleRate);
  const d=buf.getChannelData(0);
  for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
  const src=ac.createBufferSource(); src.buffer=buf;
  const f=ac.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq; f.Q.value=q;
  const g=ac.createGain(); g.gain.value=vol;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0);
}
function on(){ return G.options.sfx && ac; }

/* ---------- effetti ---------- */
export const sfx={
  touch(){ if(!on())return; // buzzer dell'apparecchio
    tone(620,0.34,{type:'square',vol:0.9}); tone(624,0.34,{type:'square',vol:0.5}); },
  off(){ if(!on())return; // lampada bianca: fuori bersaglio
    tone(340,0.25,{type:'square',vol:0.7}); tone(343,0.25,{type:'square',vol:0.4}); },
  clink(){ if(!on())return; // ferro su ferro
    noise(0.09,{vol:0.8,freq:3200,q:2}); tone(2600,0.07,{type:'triangle',vol:0.5}); tone(3900,0.05,{type:'sine',vol:0.3,when:0.02}); },
  step(){ if(!on())return; noise(0.06,{vol:0.35,freq:300,q:0.8}); },
  swish(){ if(!on())return; noise(0.12,{vol:0.4,freq:1200,q:0.5}); },
  tick(){ if(!on())return; tone(1250,0.04,{type:'square',vol:0.35}); },
  tap(){ if(!on())return; tone(480,0.05,{type:'square',vol:0.3}); },
  cue(){ if(!on())return; tone(880,0.09,{type:'square',vol:0.6}); tone(1760,0.09,{type:'square',vol:0.3,when:0.02}); },
  win(){ if(!on())return; const N=[440,554,659,880]; N.forEach((f,i)=>tone(f,0.16,{type:'triangle',vol:0.7,when:i*0.11})); },
  perk(){ if(!on())return; // sblocco nella Scuola: arpeggio breve e brillante
    const N=[523,659,784,1047]; N.forEach((f,i)=>tone(f,0.09,{type:'square',vol:0.4,when:i*0.06}));
    tone(1319,0.22,{type:'triangle',vol:0.5,when:0.24}); },
  lose(){ if(!on())return; const N=[392,330,262,196]; N.forEach((f,i)=>tone(f,0.2,{type:'triangle',vol:0.6,when:i*0.13})); },
  badge(){ if(!on())return; // trofeo/settimanale sbloccato: fanfara luminosa a tre note
    const N=[659,988,1319]; N.forEach((f,i)=>tone(f,0.12,{type:'triangle',vol:0.5,when:i*0.09}));
    tone(1976,0.28,{type:'sine',vol:0.4,when:0.28}); },
  roar(){ if(!on())return; // boato del pubblico (arena internazionale)
    noise(0.55,{vol:0.5,freq:420,q:0.35}); noise(0.45,{vol:0.3,freq:900,q:0.5,when:0.08}); }
};

/* ---------- battito cardiaco (pressione alta) ---------- */
export function heartbeat(active){
  if(active&&!heartTimer){
    heartTimer=setInterval(()=>{ if(!G.options.sfx||!ac)return;
      tone(65,0.1,{type:'sine',vol:0.9}); tone(52,0.09,{type:'sine',vol:0.7,when:0.16});
    },780);
  } else if(!active&&heartTimer){ clearInterval(heartTimer); heartTimer=null; }
}

/* ---------- musica: loop chiptune schedulati ---------- */
const THEMES={
  // semitoni dal LA2 (110 Hz); null = pausa
  hub:{ bpm:84, root:110,
    bass:[0,null,7,null,3,null,7,5, 0,null,7,null,3,null,10,7],
    lead:[12,null,15,14,null,12,null,10, 12,null,15,17,null,15,14,null] },
  win:{ bpm:112, root:130.81,
    bass:[0,0,7,7,5,5,7,7],
    lead:[12,16,19,24,19,16,12,16] },
  // assalto: un tema per circuito, ritmo crescente
  bout_palestra:{ bpm:92, root:110,
    bass:[0,null,3,null,5,null,3,null, 0,null,3,null,7,null,5,3],
    lead:[null,12,null,10,12,null,15,null, null,12,null,10,8,null,10,null] },
  bout_palazzetto:{ bpm:100, root:123.47,
    bass:[0,0,null,5,7,null,5,null, 3,3,null,7,10,null,7,5],
    lead:[12,null,14,15,null,17,15,14, 12,null,14,15,19,17,15,14] },
  bout_arena:{ bpm:108, root:130.81,
    bass:[0,7,3,7,5,7,3,7, 0,7,3,7,10,7,5,7],
    lead:[12,null,15,null,19,17,null,15, null,14,15,null,17,null,19,null] },
  // finale / match point: rado, in minore, convive col battito cardiaco
  tension:{ bpm:120, root:110,
    bass:[0,null,null,null,1,null,null,null, 0,null,null,null,-2,null,null,null],
    lead:[null,null,12,null,null,null,13,null, null,null,12,null,null,10,null,null] }
};
function semitone(root,s){ return root*Math.pow(2,s/12); }
function scheduleMusic(){
  if(!ac||!musicName) return;
  const th=THEMES[musicName], beat=60/th.bpm/2; // ottavi
  while(musicNext<ac.currentTime+0.6){
    const i=musicStep%th.bass.length;
    const when=Math.max(0,musicNext-ac.currentTime);
    if(th.bass[i]!==null) tone(semitone(th.root/2,th.bass[i]),beat*0.9,{type:'triangle',vol:0.5,when,dest:musicGain});
    if(th.lead[i]!==null) tone(semitone(th.root,th.lead[i]),beat*0.7,{type:'square',vol:0.16,when,dest:musicGain});
    musicNext+=beat; musicStep++;
  }
}
export function music(name){
  const target=(G.options.music&&name)?name:null;
  if(target===musicName&&(musicTimer||!target)) return;   // idempotente: chiamabile a ogni tempo
  musicName=target;
  if(musicName){
    musicStep=0;                                          // il nuovo tema riparte dalla battuta 1
    if(ac){ musicNext=ac.currentTime+0.05;
      if(!musicTimer) musicTimer=setInterval(scheduleMusic,180); }
  } else if(musicTimer){ clearInterval(musicTimer); musicTimer=null; }
}
/* riapplica lo stato dopo un cambio di opzioni */
export function refreshMusic(current){ music(G.options.music?current:null); }
