/* ============================================================
   === DATI: azioni, armi, matrice di risoluzione ===
   ============================================================ */
import { t } from './i18n/index.js';

/* RUOTA TATTICA (variante A): ogni azione di lama batte la successiva e perde con la precedente
   AT attacco semplice > PF presa di ferro (sulla preparazione) > KT controtempo (chiude la linea)
   > CT arresto (lo para e risponde) > FA finta e attacco (tocca nel suo tempo) > PR parata-risposta
   (la manda a vuoto) > AT (ferma e risponde). Secondarie: AT > FA, PF > CT.
   NB: l'id 'CT' è l'ARRESTO (storico, resta per compatibilità dei salvataggi); 'KT' è il vero controtempo. */
export const ACTS = ['AT','FA','PR','CT','PF','KT','RM','BA','SF','SB','BR','HS'];   // BA = colpo al braccio (solo spada)
/* nomi via getter: si localizzano al volo (i testi vivono in js/i18n/) */
export const ACT_INFO = {
  AT:{get n(){return t('act.AT')}, btn:'aAT'}, FA:{get n(){return t('act.FA')}, btn:'aFA'},
  PR:{get n(){return t('act.PR')}, btn:'aPR'}, CT:{get n(){return t('act.CT')}, btn:'aCT'},
  PF:{get n(){return t('act.PF')}, btn:'aPF'}, KT:{get n(){return t('act.KT')}, btn:'aKT'},
  RM:{get n(){return t('act.RM')}, btn:'aRM'}, BA:{get n(){return t('act.BA')}, btn:'aBA'},
  SF:{get n(){return t('act.SF')}, btn:'aSF'}, SB:{get n(){return t('act.SB')}, btn:'aSB'},
  BR:{get n(){return t('act.BR')}, btn:'aBR'}, HS:{get n(){return t('act.HS')}, btn:null}
};
export const WEAPONS = {
  fioretto:{get label(){return t('wpn.fioretto')}, conv:true,  ai:'fin', get desc(){return t('wpn.desc.fioretto')}, col:'#7fb4ff'},
  spada:   {get label(){return t('wpn.spada')},    conv:false, ai:'att', get desc(){return t('wpn.desc.spada')},    col:'#a7e8b0'},
  sciabola:{get label(){return t('wpn.sciabola')}, conv:true,  ai:'agg', get desc(){return t('wpn.desc.sciabola')}, col:'#ffb37f'}
};

/* MATRICE azione×azione — scritta come DATO.
   Chiave 'X|Y' con X = azione del lato SINISTRO. Valori:
   'L' tocca sinistra · 'R' tocca destra · 'N' nulla
   'D:I' doppia, priorità a chi ha l'iniziativa · 'D:L'/'D:R' doppia con priorità fissa
   'MISS' attacco a vuoto (difensore arretra) · 'C:nome' cella contesa risolta dalle stat
   'V?a:b' = se la remise del lato che la gioca è VALIDA usa a, altrimenti b
   ------------------------------------------------------------------
   CASI DI TEST della convenzione (verificati a mano, vedi resolveTurn):
   1) FIORETTO — AT(sx) vs PF(dx) → 'D:L': attacco sulla preparazione. La presa
      di ferro è una preparazione: chi attacca nel suo tempo (cavando la lama)
      ha la priorità ⇒ punto a SINISTRA. In spada è una doppia.
   2) FIORETTO — FA(sx) vs PR(dx), finta riuscita → la parata va a vuoto,
      stoccata sola di sinistra ⇒ punto a SINISTRA ("finta a sinistra,
      parata a vuoto a destra").
   3) SPADA — AT vs AT → 'D:I' ma in spada la priorità NON esiste:
      colpo doppio, punto a ENTRAMBI; sul 4-4 la doppia si annulla
      e il tempo si rigioca.
   ------------------------------------------------------------------ */
export const MATRIX = {
 'AT|AT':'D:I',  'AT|FA':'L',        'AT|PR':'C:parata_R','AT|CT':'C:ct_R',
 'AT|PF':'D:L',  'AT|RM':'V?D:L:L',  'AT|SF':'L',         'AT|SB':'MISS',
 'AT|BR':'L',    'AT|HS':'L',
 'FA|FA':'D:I',    'FA|PR':'C:finta_L','FA|CT':'R',         'FA|PF':'C:ferro_R',
 'FA|RM':'V?D:L:L','FA|SF':'L',      'FA|SB':'MISS',      'FA|BR':'L', 'FA|HS':'L',
 'PR|PR':'N',    'PR|CT':'N',        'PR|PF':'C:ferro_R',         'PR|RM':'V?D:L:L',
 'PR|SF':'N',    'PR|SB':'N',        'PR|BR':'N',         'PR|HS':'N',
 'CT|CT':'N',    'CT|PF':'R',        'CT|RM':'V?R:N',     'CT|SF':'N',
 'CT|SB':'N',    'CT|BR':'N',        'CT|HS':'N',
 'PF|PF':'N',    'PF|RM':'L',        'PF|SF':'L',         'PF|SB':'MISS',
 'PF|BR':'L',    'PF|HS':'L',
 'RM|RM':'V2',   'RM|SF':'V?L:N',    'RM|SB':'V?MISS:N',  'RM|BR':'V?L:N','RM|HS':'V?L:N',
 'SF|SF':'N',    'SF|SB':'N',        'SF|BR':'N',         'SF|HS':'N',
 'SB|SB':'N',    'SB|BR':'N',        'SB|HS':'N',
 'BR|BR':'N',    'BR|HS':'N',        'HS|HS':'N',
 /* controtempo (KT): invita l'arresto per pararlo e rispondere. Contro l'attacco semplice
    è una parata preparata (contesa); la finta inganna quella parata; il ferro lo chiude */
 'AT|KT':'C:ktpar_R', 'FA|KT':'C:finta_L', 'PR|KT':'N', 'CT|KT':'C:kt_R', 'PF|KT':'L',
 'KT|KT':'N', 'KT|RM':'V?L:N', 'KT|SF':'N', 'KT|SB':'N', 'KT|BR':'N', 'KT|HS':'N',
 /* colpo al braccio (BA, solo spada, da misura d'allungo o di marcia): non è un affondo, non lascia scoperti.
    Prende chi avanza, finge, respira o esita; contro l'attacco in marcia lo ferma sul tempo, da misura
    d'allungo è conteso (spesso doppia); con l'arresto e con un altro colpo al braccio è doppia.
    Il ferro e il controtempo sono fatti apposta per il braccio teso; la parata lo ferma ma da lontano non risponde */
 'BA|AT':'C:braccio_L', 'BA|FA':'C:braccioF_L', 'BA|PR':'N', 'BA|CT':'D:I', 'BA|PF':'R', 'BA|KT':'C:ktba_R',
 'BA|RM':'L', 'BA|BA':'D:I', 'BA|SF':'C:braccioSF_L', 'BA|SB':'MISS', 'BA|BR':'L', 'BA|HS':'L'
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
