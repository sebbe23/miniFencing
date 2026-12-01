/* ============================================================
   === BALANCE ===  costanti di tuning, tutte qui
   ============================================================ */
export const BALANCE = {
  TOUCHES: 5,
  /* cronometro dell'assalto (tempo di scherma, non tempo reale: ogni tempo ne consuma
     una quota fissa, così l'assalto resta funzione pura di stato+azioni+seed).
     5 stoccate = 3:00 come da regolamento; a scadenza vince chi è avanti,
     in parità minuto supplementare con priorità sorteggiata */
  CLOCK: { perTouch: 36, min: 60, perTempo: 5, stepTempo: 3, overtime: 60, period: 180 },  // period: tempo da 3:00 negli assalti a 10 e 15
  /* non combattività (fioretto, spada): un minuto di scherma senza stoccate → P rosso, poi P nero */
  PASSIVITY: { limit: 60, acts: ['AT','FA','RM','PF','BA'] },
  /* minuto di pausa tra i tempi (o a metà stoccate in sciabola) */
  PAUSE: { press: 30, breathe: 1, energy: 6 },
  /* fatica nella giornata di gara (solo tornei di carriera): energia 0–100 per torneo */
  FATIGUE: { start: 100, recover: 10, recoverCon: 1, low1: 50, low2: 25, timerMul: 0.9, reachMalus: 0.05, pressMul: 1.2, velMalus: 1, marcia: 0.5,
             cost: { AT:1, FA:1, PF:1, RM:1, BA:0.6, CT:0.6, KT:0.6, PR:0.6, SF:0.45, SB:0.45, BR:-1.5, HS:0.2 } },  // s per tempo: con azione di lama / solo passi
  PISTE: 14,                 // posizioni 0..13
  /* MISURA PER ALTEZZA: ogni tiratore ha un allungo (in caselle, rispetto a un 178 cm) e quindi una
     misura sua. perSquare cm di altezza = una casella intera di allungo; la fascia si arrotonda, quindi
     da 189 cm la misura d'allungo comincia una casella più lontano, fino a 168 una più vicino.
     Le percentuali (per cm di differenza tra i due) pesano anche sotto quella soglia; tetto cap. */
  HEIGHT: { base: 178, perSquare: 20, maxReach: 1.4, min: 160, max: 200, vary: 4,
            ct: 0.003, reach: 0.004, fuga: 0.003, cap: 0.10 },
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
    parataEsposto: 0.50,                       // PR para la stoccata sull'esposto
    reachStretta: 0.45, reachVel: 0.03,        // a misura stretta l'affondo raggiunge chi arretra
    cavazioneSpada: 0.55, cavVel: 0.03,        // spada: l'attacco cava la presa di ferro e arriva prima
    ktParata: 0.50, ktRif: 0.03,               // controtempo: para l'attacco semplice (parata preparata)
    ktVsArr: 0.70, ktTec: 0.02,                // controtempo: para l'arresto e risponde
    braccioVsAtt: 0.40, braccioRif: 0.03,      // colpo al braccio contro l'attacco da misura d'allungo (altrimenti doppia)
    braccioVsMarcia: 0.55,                     // sull'attacco in marcia: se non lo tocchi, passa lui
    braccioVsPasso: 0.35,                      // sul passo avanti: se manchi il braccio resti scoperto
    braccioVsFinta: 0.70, braccioTec: 0.02,    // colpo al braccio sulla finta
    ktBraccio: 0.65, ktBraccioRif: 0.02        // il controtempo para il braccio teso e risponde
  },
  AI_NOISE_BASE: 0.15, AI_NOISE_STEP: 0.05, AI_NOISE_MIN: 0.04,
  // --- modello dell'avversario (F3): tutte le manopole qui ---
  AI_LEGACY: false,          // true = torna alla vecchia euristica anti-spam (A/B)
  AI_DECAY: 0.9,             // decadimento per tempo delle osservazioni (memoria recente domina)
  AI_LAPLACE: 0.5,           // smoothing di Laplace nella predizione
  AI_MIN_SAMPLES: 3,         // sotto questo campione, backoff sul contesto grosso / nessuna lettura
  AI_ALPHA_MAX: 0.65,        // peso massimo del modello nel blend (mai un oracolo)
  AI_CONF_K: 5,              // confidenza = samples/(samples+K): rampa lenta a inizio assalto
  AI_TIER_A: 0.35, AI_TIER_B: 0.11,  // moltiplicatore α per tier = A + tier*B (cap 1)
  AI_BURNT: 0.5,             // penalità EV per le proprie azioni che vengono punite
  AI_TEMP: 0.6,              // temperatura della softmax(EV)
  TELL_SHOW: t => t === 0 ? 1 : Math.max(0.3, 1 - 0.3 * t),
  ARCHIVE_UNLOCK: 8,
  LEVELUP_PTS: 2,
  TIER_DIFF: 1.2,            // difficoltà per tier: diff finale ≈ incontro + tier*TIER_DIFF (career, sparring «alla pari», refRif scuola)
  TRAIN_ROUNDS: 10, TRAIN_WINDOW: 0.34, TRAIN_RIF: 0.02, TRAIN_PASS: 6,
  WEEKLY: { count: 3, reward: 2, bonus: 3 },  // 3 obiettivi/settimana, ◆ per obiettivo + bonus tris
  /* --- ECONOMIA (F5): due valute. ◆ = gameplay (mai acquistabile);
     ✦ Lustrini = solo cosmetica (unica cosa che un futuro IAP potrebbe vendere) --- */
  ECON: {
    STAT_CAP: 10, STAT_BASE: 1, STAT_9: 2, STAT_10: 3,  // costo ◆ del punto stat: 1 fino a 8, poi 2 e 3
    RESPEC_COST: 2,          // tassa respec stat: rimborsa tutto il resto (i perk sono identità: non si respeccano)
    COACH_COST: 1,           // analisi del coach post-assalto (il modello IA come strumento di allenamento)
    GEM_ACH_MULT: 5,         // ✦ per trofeo = premio ◆ × questo
    WK_GEMS: 10, WK_GEMS_BONUS: 15,  // ✦ per obiettivo settimanale e per il tris
    SPAR_WEEK_PTS: 1,        // ◆ alla prima vittoria in sparring per archetipo, ogni settimana
    TRAIN_WEEK_GEMS: 5,      // ✦ al primo superamento dei riflessi della settimana
    SHOP: { common: 20, rare: 50, prestige: 120, featured: 4, discount: 0.7 },  // prezzi ✦; 4 in vetrina a −30%
    DAILY: { pts: 1, gems: 8 },   // premio della sfida del giorno (solo alla prima vittoria)
    ENDLESS: { base: 5, step: 0.25,           // difficoltà: base + n*step (n = incontro della serie)
      miniPts: 1, miniGems: 8,                // mini-boss (ogni 5): scelta ◆ o ✦
      bossPts: 2, bossGems: 20 }              // boss (ogni 10): scelta ◆ o ✦
  },
  MUT_PESANTE: 1.5,  // mutatore «Ferro pesante»: pressione ×1.5
  /* --- STAGIONE ÉLITE (F7): Elo-lite, roster NPC vivo, divisioni --- */
  SEASON: {
    LEN: 16,                       // incontri per stagione (a conteggio, non a calendario)
    K: 40, K_NPC: 16,              // K-factor del giocatore (alto: 16 match) e delle simulazioni NPC
    BASE: 1000,                    // rating di partenza / centro del soft reset
    DIV: [1100, 1250, 1400],       // soglie divisioni: Argento / Oro / Maestro
    CAM: 1650,                     // rating fisso del Campione (accetta solo da Maestro)
    NPC_LO: 960, NPC_HI: 1520,     // spread del roster (19 NPC + Campione)
    DIFF_A: 3, DIFF_R0: 900, DIFF_B: 70,   // difficoltà = A + (rating−R0)/B
    MUT_EVERY: 4,                  // una regola speciale ogni 4 incontri (slice deterministica)
    REWARD: { bronzo:[2,20], argento:[3,45], oro:[5,80], maestro:[7,120] },  // fine stagione: [◆,✦]
    CROWN: { pts:3, gems:30 }      // battere il Campione in stagione
  }
};
import { rndStream } from './rng.js';
export const rnd = rndStream;   // gameplay: stream con seed ('bout' in pedana, 'gen' altrove)
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const pick = a => a[(rnd() * a.length) | 0];
/* misura personale: allungo in caselle e fascia di distanza (0 corpo a corpo … 4 fuori misura) */
export const reachOf = cm => { const K=BALANCE.HEIGHT; return clamp(((cm||K.base)-K.base)/K.perSquare, -K.maxReach, K.maxReach); };
export const measureBand = (gap, cm) => clamp(Math.round(gap - 1 - reachOf(cm)), 0, 4);
/* classe d'allungo: 1 lungo, 0 medio, -1 corto (sposta la misura di una casella) */
export const reachKind = cm => clamp(Math.round(reachOf(cm)), -1, 1);
/* vantaggio d'allungo di a su b, in probabilità: k per cm di differenza, con tetto */
export const heightEdge = (a, b, k) => { const K=BALANCE.HEIGHT; return clamp(((a||K.base)-(b||K.base))*k, -K.cap, K.cap); };
