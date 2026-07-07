/* ============================================================
   === DATI: azioni, armi, matrice di risoluzione ===
   ============================================================ */
export const ACTS = ['AT','FA','PR','CT','PF','RM','SF','SB','BR','HS'];
export const ACT_INFO = {
  AT:{n:'attacco',          btn:'aAT'}, FA:{n:'finta e attacco', btn:'aFA'},
  PR:{n:'parata-risposta',  btn:'aPR'}, CT:{n:'controtempo',     btn:'aCT'},
  PF:{n:'presa di ferro',   btn:'aPF'}, RM:{n:'remise',          btn:'aRM'},
  SF:{n:'passo avanti',     btn:'aSF'}, SB:{n:'passo indietro',  btn:'aSB'},
  BR:{n:'respiro',          btn:'aBR'}, HS:{n:'esitazione',      btn:null}
};
export const WEAPONS = {
  fioretto:{label:'Fioretto', conv:true,  ai:'fin', desc:'tronco', col:'#7fb4ff'},
  spada:   {label:'Spada',    conv:false, ai:'att', desc:'tutto il corpo', col:'#a7e8b0'},
  sciabola:{label:'Sciabola', conv:true,  ai:'agg', desc:'dalla cintura in su', col:'#ffb37f'}
};

/* MATRICE azione×azione — scritta come DATO.
   Chiave 'X|Y' con X = azione del lato SINISTRO. Valori:
   'L' tocca sinistra · 'R' tocca destra · 'N' nulla
   'D:I' doppia, priorità a chi ha l'iniziativa · 'D:L'/'D:R' doppia con priorità fissa
   'MISS' attacco a vuoto (difensore arretra) · 'C:nome' cella contesa risolta dalle stat
   'V?a:b' = se la remise del lato che la gioca è VALIDA usa a, altrimenti b
   ------------------------------------------------------------------
   CASI DI TEST della convenzione (verificati a mano, vedi resolveTurn):
   1) FIORETTO — AT(sx) vs PF(dx) → 'D:R': entrambi toccano ma la presa di
      ferro dà priorità a destra ⇒ punto a DESTRA, verdetto lo spiega.
   2) FIORETTO — FA(sx) vs PR(dx), finta riuscita → la parata va a vuoto,
      stoccata sola di sinistra ⇒ punto a SINISTRA ("finta a sinistra,
      parata a vuoto a destra").
   3) SPADA — AT vs AT → 'D:I' ma in spada la priorità NON esiste:
      colpo doppio, punto a ENTRAMBI; sul 4-4 la doppia si annulla
      e il tempo si rigioca.
   ------------------------------------------------------------------ */
export const MATRIX = {
 'AT|AT':'D:I',  'AT|FA':'L',        'AT|PR':'C:parata_R','AT|CT':'C:ct_R',
 'AT|PF':'D:R',  'AT|RM':'V?D:L:L',  'AT|SF':'L',         'AT|SB':'MISS',
 'AT|BR':'L',    'AT|HS':'L',
 'FA|FA':'N',    'FA|PR':'C:finta_L','FA|CT':'R',         'FA|PF':'C:ferro_R',
 'FA|RM':'V?D:L:L','FA|SF':'L',      'FA|SB':'MISS',      'FA|BR':'L', 'FA|HS':'L',
 'PR|PR':'N',    'PR|CT':'N',        'PR|PF':'R',         'PR|RM':'V?D:L:L',
 'PR|SF':'N',    'PR|SB':'N',        'PR|BR':'N',         'PR|HS':'N',
 'CT|CT':'N',    'CT|PF':'R',        'CT|RM':'V?R:N',     'CT|SF':'N',
 'CT|SB':'N',    'CT|BR':'N',        'CT|HS':'N',
 'PF|PF':'N',    'PF|RM':'L',        'PF|SF':'N',         'PF|SB':'N',
 'PF|BR':'N',    'PF|HS':'L',
 'RM|RM':'V2',   'RM|SF':'V?L:N',    'RM|SB':'V?MISS:N',  'RM|BR':'V?L:N','RM|HS':'V?L:N',
 'SF|SF':'N',    'SF|SB':'N',        'SF|BR':'N',         'SF|HS':'N',
 'SB|SB':'N',    'SB|BR':'N',        'SB|HS':'N',
 'BR|BR':'N',    'BR|HS':'N',        'HS|HS':'N'
};
// lookup con specchiatura automatica
export function cellFor(aL,aR){
  if(MATRIX[aL+'|'+aR]!==undefined) return {code:MATRIX[aL+'|'+aR], flip:false};
  const m = MATRIX[aR+'|'+aL];
  return {code:m, flip:true};
}
export function flipCode(c){
  if(c==='L')return'R'; if(c==='R')return'L';
  if(c==='MISS')return'MISS_R'; if(c==='MISS_R')return'MISS';
  if(c==='D:L')return'D:R'; if(c==='D:R')return'D:L';
  if(c.startsWith('C:')) return c.endsWith('_L')?c.slice(0,-2)+'_R':c.endsWith('_R')?c.slice(0,-2)+'_L':c;
  if(c.startsWith('V?')){const[,a,b]=c.match(/^V\?(.+):([^:]+)$/);return'V?'+flipCode(a)+':'+flipCode(b);}
  return c; // N, D:I, MISS, V2
}
