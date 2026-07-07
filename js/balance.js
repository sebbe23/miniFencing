/* ============================================================
   === BALANCE ===  costanti di tuning, tutte qui
   ============================================================ */
export const BALANCE = {
  TOUCHES: 5,
  PISTE: 14,                 // posizioni 0..13
  START_POS: [4, 9],         // linee di "a-voi"
  TIMER: { fioretto: 8, spada: 10, sciabola: 6 },   // secondi per scelta
  PRESSURE: {
    onHit: 14, consec: 6, trailingAt4: 12,
    onScore: -12, breathe: -34, max: 100, soglia: 70, concRiduzione: 0.07
  },
  OFFTARGET: { fioretto: 0.24, sciabola: 0.14, spada: 0 }, // base; − Tecnica*tecOff
  tecOff: 0.02,
  // probabilità celle contese (base; modulate da stat)
  P: {
    parataVsAtt: 0.64, parataRif: 0.03,       // PR ferma AT
    ctVsAtt: 0.18, ctRif: 0.03, ctSpadaBonus: 0.16, // CT arresta AT semplice
    fintaVsParata: 0.72, fintaTec: 0.03, fintaDifRif: 0.02, // FA inganna PR
    ferroVsFinta: 0.40, ferroRif: 0.04,       // PF cattura la finta
    flecheBase: 0.62, flecheVel: 0.05,        // sciabola da misura 3
    fugaEsposto: 0.45, fugaRif: 0.04,         // SB scampa alla punizione da esposto
    parataEsposto: 0.50                        // PR para la stoccata sull'esposto
  },
  AI_NOISE_BASE: 0.15, AI_NOISE_STEP: 0.05, AI_NOISE_MIN: 0.04,
  TELL_SHOW: t => t === 0 ? 1 : Math.max(0.3, 1 - 0.3 * t),
  ARCHIVE_UNLOCK: 8,
  LEVELUP_PTS: 2,
  TRAIN_ROUNDS: 10, TRAIN_WINDOW: 0.34, TRAIN_RIF: 0.02, TRAIN_PASS: 6
};
export const rnd = Math.random;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const pick = a => a[(rnd() * a.length) | 0];
