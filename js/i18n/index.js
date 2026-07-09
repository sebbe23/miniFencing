/* ============================================================
   === I18N ===  localizzazione IT/EN, zero-build.
   - t(key, params): stringa localizzata; {slot} sostituiti dai
     params; i valori possono essere funzioni (grammatica).
   - Fallback: locale corrente → IT → chiave grezza.
   - HTML statico: attributi data-i18n / data-i18n-html /
     data-i18n-title applicati da applyDom() al boot.
   - Il cambio lingua ricarica la pagina (stato salvato prima).
   ============================================================ */
import { IT } from './it.js';
import { EN } from './en.js';

const LOCALES={ it:IT, en:EN };
const KEY='minifencing.locale';
let cur='it';

export function initLocale(){
  try{
    const s=localStorage.getItem(KEY);
    if(s&&LOCALES[s]){ cur=s; }
    else cur=(navigator.language||'it').toLowerCase().startsWith('it')?'it':'en';
  }catch(e){ cur='it'; }
  try{ document.documentElement.lang=cur; }catch(e){}
}
export function locale(){ return cur; }
export function locales(){ return Object.keys(LOCALES); }
export function setLocale(code){
  if(!LOCALES[code]) return false;
  cur=code;
  try{ localStorage.setItem(KEY,code); }catch(e){}
  return true;
}

export function t(key,params){
  let s=LOCALES[cur][key];
  if(s===undefined) s=IT[key];
  if(s===undefined) return key;
  if(typeof s==='function') return s(params||{});
  if(params) for(const k in params) s=s.split('{'+k+'}').join(params[k]);
  return s;
}

/* applica le chiavi agli elementi statici di index.html */
export function applyDom(root){
  const r=root||document;
  r.querySelectorAll('[data-i18n]').forEach(el=>{ el.textContent=t(el.dataset.i18n); });
  r.querySelectorAll('[data-i18n-html]').forEach(el=>{ el.innerHTML=t(el.dataset.i18nHtml); });
  r.querySelectorAll('[data-i18n-title]').forEach(el=>{ el.title=t(el.dataset.i18nTitle); });
  try{ document.title=t('meta.title'); }catch(e){}
}

initLocale();
