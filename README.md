# Mini Fencing — GDR di scherma

GDR di scherma a turni per mobile (PWA installabile, offline). Distanza, pedana, convenzione: una stoccata alla volta.
Localizzato in italiano e inglese (rilevamento automatico, selettore nelle Opzioni). I testi vivono SOLO in `js/i18n/it.js` e `js/i18n/en.js`: ogni nuova stringa va aggiunta a entrambi (la smoke verifica la parità delle chiavi).

## Come si gioca in locale

Serve un server statico (i moduli ES e il service worker non funzionano da `file://`):

```
python -m http.server 8000
```

poi apri `http://localhost:8000`. Su smartphone: pubblica su un hosting statico HTTPS (GitHub Pages, Netlify, Cloudflare Pages…) e installa dalla voce «Aggiungi a schermata Home» / «Installa app» del browser.

## Struttura

| Percorso | Contenuto |
|---|---|
| `index.html` | shell: markup delle schermate |
| `css/style.css` | stile (palette "Sala d'Armi GBA") |
| `js/balance.js` | tutte le costanti di tuning |
| `js/rng.js` | PRNG con seed e stream nominati (assalti deterministici) |
| `js/events.js` / `js/track.js` | bus eventi di gioco e contatori persistiti |
| `js/meta.js` | stato globale fra i 3 slot (chiave `minifencing.meta`): trofei, settimanali |
| `js/achievements.js` / `js/weekly.js` | trofei da collezione e obiettivi settimanali (seed deterministico) |
| `js/shop.js` | negozio cosmetico in ✦ (vetrina settimanale deterministica) |
| `js/mutators.js` | regole speciali componibili (nebbia, pedana corta, convenzione inversa…) |
| `js/daily.js` / `js/endless.js` | sfida del giorno (seed dalla data) e Pedana infinita (mini-boss/boss, checkpoint) |
| `js/shop.js` | negozio cosmetico in ✦ Lustrini (vetrina settimanale deterministica; ◆ resta gameplay-only) |
| `js/i18n/` | localizzazione IT+EN (`t(key, params)`, tutti i testi in `it.js`/`en.js`) |
| `js/data.js` | azioni, armi, MATRICE di risoluzione azione×azione |
| `js/archetypes.js` | i 7 archetipi IA (pesi, tell, debolezze; «Il Campione» solo in élite) |
| `js/career.js` | circuiti, tornei, mappa carriera (`careerNodes`), tabellone, rivale |
| `js/state.js` | stato di gioco `G` |
| `js/combat.js` | risoluzione dei tempi, convenzione, pressione, log assalto |
| `js/perks.js` | Scuola di scherma: perk, soglie stat, punti allenamento |
| `js/ai.js` | scelta azione IA (personalità + blend col modello) |
| `js/aimodel.js` | modello dell'avversario: memoria dei tempi, EV dalla matrice, carry, profilo-fantasma |
| `js/sprites.js` / `js/scenes.js` | pixel art procedurale e render |
| `js/ui.js` | schermate e refresh DOM (carriera, scuola, riepilogo) |
| `js/tutorial.js` | lezioni col maestro (8 capitoli scriptati) + glossario |
| `js/training.js` | minigioco riflessi |
| `js/audio.js` | SFX e musica sintetizzati (Web Audio, zero asset) |
| `js/save.js` | salvataggio localStorage (uno slot per arma) |
| `sw.js` / `manifest.webmanifest` / `icons/` | PWA |
| `test/` | pagine di test (solo sviluppo, non richieste a runtime) |

## Test

Con il server attivo, apri `http://localhost:8000/test/smoke.html`: esegue ~150 verifiche
(matrice della convenzione, salvataggi e migrazioni, i18n IT/EN, determinismo dell'assalto,
modello IA, lezione completa scriptata, un assalto intero in autoplay, presenza degli asset del
precache). Tutte le righe devono essere `PASS`.

Bilanciamento IA: `test/ai.html` simula assalti seedati IA-vs-bot-scriptato e stampa win-rate,
distribuzione delle azioni ed entropia, con verdetti automatici (competenza, scaling per tier,
varietà del Campione, carry). È un harness di tuning, non richiesto a runtime.

Da riga di comando (Edge headless):

```
msedge --headless=new --virtual-time-budget=200000 --dump-dom http://127.0.0.1:8000/test/smoke.html
```

Altre pagine utili: `test/screens.html?s=hub|bout|bracket|career|school|lessons|summary` (anteprime schermate),
`test/measure.html` (overflow layout a 340 px), `test/sw.html` (installazione service worker,
da aprire in un browser normale), `test/icon-gen.html` (rigenerazione icone).

## Pubblicare un aggiornamento

1. Incrementa `CACHE` in `sw.js` (es. `minifencing-v9`): invalida la cache offline dei client.
2. Se aggiungi file, elencali in `ASSETS` dentro `sw.js`.
3. Carica tutto sull'hosting statico.

## Rigenerare le icone

Le icone in `icons/` sono screenshot di `test/icon-gen.html`:

```
msedge --headless=new --window-size=512,512 --screenshot=icons/icon-512.png "http://127.0.0.1:8000/test/icon-gen.html?size=512"
```

(ripeti con `size=192`, `size=180` → `apple-touch-icon.png`, e `?size=512&maskable=1` → `icon-maskable-512.png`).
