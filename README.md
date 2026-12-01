# Mini Fencing — GDR di scherma

GDR di scherma a turni per mobile (PWA installabile, offline). Distanza, pedana, convenzione: una stoccata alla volta.
Vanilla JS senza build, pixel art e audio 100% procedurali (zero asset), localizzato in italiano e inglese.

---

## Il gioco

### Il duello
Ogni assalto si gioca a **tempi simultanei**: tu e l'avversario scegliete un'azione in segreto (con un timer che dipende dall'arma), poi il tempo si risolve. Si vince a **5 stoccate** (10 nelle finali internazionali).

- **10 azioni**: attacco, finta e attacco, parata-risposta, controtempo, presa di ferro, remise, passo avanti, passo indietro, respiro, (esitazione = timeout). Le risoluzioni vivono in una matrice azione×azione: parata batte attacco, finta batte parata, ferro cattura la finta, controtempo arresta le azioni composte.
- **Pedana e misura**: 14 posizioni, 5 fasce di distanza che decidono quali azioni sono possibili. Uscire dal fondo = stoccata di penalità. Un affondo a vuoto ti lascia **esposto**: puoi fuggire, tentare la parata in extremis o rimettere la punta (remise).
- **Convenzione**: fioretto e sciabola assegnano il punto delle doppie a chi ha la **priorità** (passo avanti, presa di ferro); la spada no — la doppia vale per entrambi (e sul 4 pari si annulla).
- **3 armi** davvero diverse: fioretto (bersaglio tronco, fuori-bersaglio frequente, 8s), spada (tutto il corpo, niente convenzione, controtempo forte, 10s), sciabola (dalla cintura in su, frecciata dalla misura di marcia, 6s).
- **Pressione**: subire fa salire l'affanno; sopra soglia perdi i tell e il timer si accorcia del 30%. Si scarica col respiro (usi limitati) o segnando.

### Gli avversari (IA)
**11 archetipi** con personalità, tell veritieri (un gesto che anticipa l'azione, da scoprire osservandoli — 8 tempi per compilarne la scheda nell'Archivio) e un **modello di lettura reale**: l'IA osserva i tuoi tempi risolti, stima le tue abitudini per contesto e sceglie di conseguenza — con un tetto di equità (mai un oracolo, il caso resta). Il Veterano ti ricorda tra un match e l'altro; Il Campione rileva quando lo stai contro-leggendo e cambia registro. I boss hanno meccaniche firma: Il Fulmine accorcia il tuo timer del 25%, Il Chirurgo non concede mai la doppia, **Lo Specchio gioca il TUO profilo contro di te**.

### Carriera e modalità (bottone «A VOI!»)
- **Carriera**: 3 circuiti (Regionale → Nazionale → Internazionale), 2 tornei ciascuno, con un **rivale ricorrente** che ti aspetta nelle finali. Vinta l'ultima finale sei **Campione del Mondo**.
- **Stagione élite** (post-mondiale): 16 incontri con **rating Elo (PR)**, un roster di 19 NPC + Il Campione che si sfida da solo tra un tuo match e l'altro (classifica viva, zero server), divisioni Bronzo→Argento→Oro→Maestro, una regola speciale ogni 4 incontri. Il Campione accetta la sfida solo da rango Maestro: batterlo è **la Corona**. A fine stagione: premi per divisione, palmarès, soft reset.
- **Sfida del giorno**: un assalto generato dalla data — avversario, mutatori e seed **uguali per tutti i giocatori del mondo**. Premio alla prima vittoria.
- **Pedana infinita** (post-mondiale): serie a difficoltà crescente; ogni 5 incontri un mini-boss, ogni 10 un boss — sono **checkpoint** e pagano a tua scelta ◆ o ✦.
- **Sparring**: rivincite libere contro chi hai già battuto, 3 livelli, e **«Sfida il tuo fantasma»**: il tuo profilo di gioco come avversario.
- **Allenamento riflessi**: minigioco di reazione legato alla statistica Riflessi.
- **Lezioni col maestro**: 8 capitoli scriptati che insegnano il sistema, più un glossario completo (incluse le regole speciali, che si schedano dopo averle incontrate).

### Regole speciali (mutatori)
Sei modificatori componibili che appaiono in daily, stagione, boss dell'endless: Morte improvvisa (1 stoccata), Maratona (a 8), Nebbia (niente tell), Pedana corta, Ferro pesante (pressione ×1.5), Convenzione inversa (mai in spada).

### Crescita ed economia
Due valute, separate per design:
- **◆ Punti allenamento** (gameplay, *mai in vendita*): +2 a vittoria, lezioni, trofei, obiettivi settimanali, checkpoint dell'endless, corona e piazzamenti di stagione. Si spendono nella **Scuola**: 4 statistiche (Velocità/Tecnica/Riflessi/Concentrazione, cap 10 — costo 1◆ fino a 8, poi 2 e 3) con **soglie nominate** a 5 e 8, 9 **perk** in 3 rami a costo crescente (2/3/4◆), **respec** delle statistiche (2◆), e l'**analisi del coach** (1◆: il modello IA ti dice quanto sei leggibile).
- **✦ Lustrini** (solo estetica, condivisi fra gli slot): da trofei, settimanali, daily, stagioni. Si spendono nel **Negozio**: 15 cosmetici con vetrina settimanale a −30%. I 17 cosmetici storici e i titoli onorifici restano sbloccabili solo con le imprese.

### Retention
- **37 trofei** in 6 categorie (molti a livelli bronzo/argento/oro), globali fra le armi.
- **3 obiettivi settimanali** uguali per tutti (seed dalla settimana ISO), con bonus tris.
- Rubinetti settimanali: prima vittoria in sparring per archetipo, primo superamento riflessi.

### Salvataggi
Uno slot per arma (3 carriere parallele), salvataggio automatico continuo, **export/import** testuale dalle Opzioni (backup e scambio: il profilo-fantasma viaggia col save → sfide asincrone tra amici scambiandosi il codice).

---

## Sviluppo

### Avvio locale
Serve un server statico (i moduli ES e il service worker non funzionano da `file://`):

```
python -m http.server 8000
```

poi apri `http://localhost:8000`. Su smartphone: pubblica su hosting statico HTTPS e installa da «Aggiungi a schermata Home».

### Architettura
Vanilla ES modules, zero build, zero asset binari (font a parte): sprite e scene disegnati in canvas, musica e SFX sintetizzati in Web Audio.

**Regole architetturali (vincolanti):**
1. **Tutte le costanti di tuning stanno in `js/balance.js`** (combat, IA, economia, stagioni). Nessun numero magico nei moduli feature.
2. **Tutti i testi stanno SOLO in `js/i18n/it.js` + `en.js`** — ogni nuova stringa va in entrambi (la smoke verifica la parità delle chiavi). Gli oggetti dati espongono i nomi via getter, l'HTML statico usa `data-i18n`.
3. **Un assalto è funzione pura di (stato iniziale, azioni, seed)**: il gameplay pesca dallo stream con seed (`js/rng.js`), il random cosmetico resta su `Math.random`. È ciò che rende possibili daily condivise, replay e il futuro online.
4. **Gli eventi di gioco passano dal bus** (`js/events.js`): combat/carriera/scuola emettono, contatori/trofei/settimanali/modello IA si sottoscrivono.
5. **Una sola migrazione di schema save per fase**, sempre con default/backfill.

| Percorso | Contenuto |
|---|---|
| `index.html` | shell: markup di tutte le schermate |
| `css/style.css` | stile (palette "Sala d'Armi GBA", VT323, bevel SNES) |
| `js/balance.js` | TUTTE le costanti di tuning + `rnd` |
| `js/rng.js` | PRNG con seed e stream nominati (assalti deterministici) |
| `js/data.js` | azioni, armi, MATRICE di risoluzione azione×azione |
| `js/archetypes.js` | gli 11 archetipi IA (pesi, tell, adapt, boss) |
| `js/state.js` | stato di gioco `G` |
| `js/combat.js` | risoluzione dei tempi, convenzione, pressione, rami di fine assalto |
| `js/ai.js` / `js/aimodel.js` | scelta azione (personalità+blend) / modello dell'avversario, carry, profilo→fantasma |
| `js/career.js` | circuiti, tornei, mappa carriera, rivale |
| `js/season.js` | stagione élite: Elo, roster simulato, divisioni, corona |
| `js/endless.js` / `js/daily.js` | Pedana infinita (checkpoint, scelta ◆/✦) / sfida del giorno |
| `js/mutators.js` | regole speciali componibili |
| `js/perks.js` / `js/school.js` | Scuola: stat (curva costi, respec), soglie, perk |
| `js/events.js` / `js/track.js` | bus eventi e contatori persistiti (`deltasFor` puro) |
| `js/meta.js` | stato GLOBALE fra gli slot (`minifencing.meta`): trofei, ✦, negozio, settimanali, mutatori visti |
| `js/achievements.js` / `js/weekly.js` | 37 trofei a livelli / 3 obiettivi a settimana (seed ISO) |
| `js/shop.js` | negozio cosmetico ✦ (vetrina settimanale deterministica) |
| `js/pixel.js` | motore dei personaggi pixel art (240×160): pose a chiavi, IK, contorni, volti, stili per archetipo |
| `js/arena.js` | render dell'assalto: pedana scorrevole, tabellone, coreografia dei tempi, sfondi dei circuiti |
| `js/sprites.js` / `js/scenes.js` / `js/themes.js` | utilità di disegno, scene statiche (titolo, hub, podio), temi e musica per circuito |
| `js/ui.js` | schermate e refresh DOM, toast, riepilogo, coach |
| `js/tutorial.js` | 8 lezioni scriptate + glossario |
| `js/training.js` / `js/sparring.js` | riflessi / rivincite + fantasma |
| `js/customize.js` | cosmetici e titoli onorifici (disponibilità derivata dai contatori) |
| `js/audio.js` | SFX e musica sintetizzati (Web Audio) |
| `js/save.js` | localStorage per-arma (v6, migrazioni a catena), export/import con checksum |
| `js/i18n/` | `t(key, params)`, `it.js` + `en.js`, `data-i18n` |
| `sw.js` / `manifest.webmanifest` / `icons/` | PWA (cache-first, precache versionato) |
| `test/` | QA dev-only (non richiesto a runtime) |

**Persistenza**: `minifencing.save.<arma>` (slot per arma, versione 6) + `minifencing.meta` (globale) + `minifencing.locale`.

### Test e QA
Con il server attivo:

- **`test/smoke.html`** — la suite principale (~213 assert): matrice della convenzione, migrazioni save, parità i18n, determinismo, modello IA, economia, mutatori, daily, endless, stagione, flussi DOM completi. Tutte le righe devono essere `PASS`. Da CLI:
  ```
  msedge --headless=new --virtual-time-budget=600000 --dump-dom http://127.0.0.1:8000/test/smoke.html
  ```
- **`test/ai.html`** — harness di bilanciamento IA: simula centinaia di assalti seedati IA-vs-bot e stampa win-rate, entropia e verdetti automatici.
- **`test/boot.html`** — `main.js` si avvia sull'HTML reale senza errori.
- **`test/screens.html?s=hub|bout|career|school|lessons|summary|trophies|shop`** — anteprime schermate (`&ovl=Avoi|Train|Athlete|Archives|Opts` per gli overlay).
- **`test/measure.html`** — scansione overflow a 340px. **`test/probe.html`** — sonda overflow dell'hub.
- **`test/sw.html`** — installazione service worker (browser normale). **`test/icon-gen.html`** — rigenerazione icone.

Nota QA su questa macchina: gli screenshot headless possono apparire tagliati a destra per la scala DPI di sistema — fa fede la sonda DOM (`probe.html`/`measure.html`).

### Pubblicare un aggiornamento
1. Incrementa `CACHE` in `sw.js` (es. `minifencing-v16`): invalida la cache offline dei client.
2. Se aggiungi file runtime, elencali in `ASSETS` dentro `sw.js` (la smoke verifica che ogni voce esista).
3. Aggiungi le nuove stringhe a **entrambi** i locale.
4. Fai girare la smoke (tutte `PASS`) e `boot.html` prima di caricare sull'hosting.

### Rigenerare le icone
Le icone in `icons/` sono screenshot di `test/icon-gen.html`:

```
msedge --headless=new --window-size=512,512 --screenshot=icons/icon-512.png "http://127.0.0.1:8000/test/icon-gen.html?size=512"
```

(ripeti con `size=192`, `size=180` → `apple-touch-icon.png`, e `?size=512&maskable=1` → `icon-maskable-512.png`).

### Roadmap
Lo stato del progetto e il piano completo (fasi F0–F9, decisioni vincolanti, rischi) vivono in **`ROADMAP.md`**. Prossime fasi: F8 accessibilità (reduced-motion, slider volume, modalità daltonici), F9 pubblicazione.
