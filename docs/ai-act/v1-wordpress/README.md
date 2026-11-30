# AI Act – trasparenza del chatbot AI Engine (Step2Connect v1, WordPress)

Intervento minimo per il punto 2 della verifica AI Act, approvato da Antonio il 30/11/2026.
Scadenza di riferimento: **2 dicembre 2026** (Art. 111(4)).

| Requisito | Cosa fa lo snippet | Test |
|---|---|---|
| Art. 50(1)/(5) avviso alla prima interazione | `startSentence` dichiara che è un sistema di IA; `textCompliance` mostra un avviso fisso sotto la chat | T1 |
| Art. 50(2) marcatura leggibile dalla macchina | header `X-AI-Generated: true` + `X-AI-Disclosure` | T2 |
| | blocco JSON `aiDisclosure` nell'evento SSE finale (streaming, configurazione attuale) | T3 |
| | attributi `data-ai-generated="true"` e `data-ai-disclosure` su ogni risposta nel DOM | T4 |
| | `aiDisclosure` su ogni messaggio del bot nell'esportazione `discussions/get` | T5 |
| | `aiDisclosure` + header nella risposta non in streaming | T6 |

Il blocco `aiDisclosure` è fatto così:
`{"ai_generated":true,"schema":"s2c-ai-disclosure/1","generator":"…","model":"…","generated_at":"…","basis":"EU AI Act Art. 50(2)"}`

## File

- `s2c-ai-act-transparency.php`: lo snippet. Non modifica né il database né le impostazioni di AI Engine.
- `test-ai-act-marking.cjs`: test Playwright ripetibile (T1–T6). Pone una sola domanda fittizia, non usa dati personali e oscura nonce e cookie nelle evidenze.
- `evidenze-lab-2026-11-30/`: esito del test in laboratorio, con AI Engine 3.8.6 (la stessa versione della produzione) e un modello OpenAI simulato.
  - `prima/`: senza snippet, T1–T6 FAIL.
  - `dopo/`: con lo snippet, T1–T6 PASS.

## Installazione (una sola delle due)

**A. WPCode (senza accesso al server).**
1. Bacheca → Code Snippets → Aggiungi snippet → *PHP Snippet*.
2. Incolla il contenuto del file **senza** la prima riga `<?php`.
3. Imposta Inserimento = *Esegui ovunque* (Auto Insert, Run Everywhere), poi Attiva.

**B. mu-plugin (via SFTP/SSH).** Prima di qualunque comando sul server, collegati in SSH. Poi copia il file in `wp-content/mu-plugins/s2c-ai-act-transparency.php`.

Se per errore lo snippet è installato in entrambi i modi, non succede nulla di grave: il secondo caricamento viene ignorato (verificato in laboratorio).

**Rollback.** Disattiva lo snippet in WPCode oppure elimina il file. L'effetto è immediato e non resta nulla da ripulire.

## Verifica dopo l'installazione

Va fatta su una copia di staging (consigliato, ad esempio con Duplicator) oppure in produzione con l'OK di Antonio. Lancia il test da un PC con Node e Playwright:

```bash
BASE_URL=https://<sito> PAGE_PATH=/avvia-s2c/ WP_USER=<utente> WP_PASS=<password> node test-ai-act-marking.cjs
```

- Le credenziali vanno solo nelle variabili d'ambiente, mai nel codice o in chat.
- Senza `WP_USER`, T5 risulta SKIP. AI Engine mostra le discussioni solo al proprietario.
- Il test pone 2 domande fittizie: una dalla UI e una non in streaming.
- Le evidenze vengono salvate in `./evidence-<timestamp>/`.
- Se un test fallisce, il comando esce con codice 1.

## Stato in produzione

Installato su step2connect.it il **30/11/2026** da Antonio (WPCode). Verifica manuale fatta dall'utente B4T-Admin-S2C sulla pagina `/guida-per-salvare-il-sito/avvia-s2c/`:

- **T1 – PASS.** Nel benvenuto compare la dichiarazione IA e sotto la chat c'è l'avviso fisso `textCompliance` (screenshot delle 18:20).
- **T4 – PASS.** Dopo la domanda fittizia "Domanda di prova AI Act", la console restituisce `['true']`: l'unica risposta del bot presente nel DOM ha `data-ai-generated="true"`. Il benvenuto non compare come elemento `.mwai-reply` separato.
- **T2, T3, T5, T6 – da eseguire.** Vanno verificati con il test automatico, quando sarà possibile lanciarlo contro la produzione.

## Limiti noti

- Il testo copiato e incollato fuori dalla chat perde la marcatura. Questo è inevitabile per il testo semplice; l'avviso visibile resta.
- Anche il messaggio di benvenuto riceve `data-ai-generated` nel DOM: è un comportamento voluto e conservativo.
- Gli hook sono verificati su AI Engine **3.8.6** e **3.9.7** (30/11/2026, T1–T6 PASS; evidenze in `evidenze-lab-2026-11-30/dopo-ai-engine-3.9.7/`). Per le versioni successive alla 3.9.7 vale la procedura qui sotto.

### Procedura per gli aggiornamenti di AI Engine

1. In Bacheca → Plugin, tieni **disattivati gli aggiornamenti automatici** di AI Engine.
2. Prima di aggiornare a una versione successiva alla 3.9.7, chiedi di rilanciare `test-ai-act-marking.cjs` in laboratorio sulla nuova versione.
3. Dopo l'aggiornamento in produzione, ripeti la verifica manuale (20 secondi):
   - controlla che l'avviso sia visibile;
   - fai una domanda di prova;
   - nella console, `[...document.querySelectorAll('.mwai-reply.mwai-ai')].map(e => e.dataset.aiGenerated)` deve restituire solo `'true'`.
4. Se la verifica fallisce, ripristina la versione precedente del plugin (ad esempio con WP Rollback) e segnalalo.
- Il ruolo di *provider* o *deployer* va formalizzato per iscritto (Antonio con l'Avv. Nicosia).
- Il bot LivePerson è escluso da questo intervento.
