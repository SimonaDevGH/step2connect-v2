# AI Act – bot LivePerson e contenuti della webApp v2

Stato al **03/12/2026**, in base alle conferme scritte di Simona D'Errico:
- email "R: Step2Connect – AI Act: verifica del bot LivePerson", 01/12/2026 19:10 (assetto);
- risposta alla mail di Antonio del 01/12/2026 19:48 (precisazioni, Amplifon, Trenord).

## Assetto dichiarato

| Bot | Id | Ambiente | Canali | IA |
|---|---|---|---|---|
| Bot Fincantieri (ITA) | cba0c730-14e2-4564-a404-40f67d2f1120 | produzione (sito v1) | web, WhatsApp | **nessuna**: non collegato a funzioni di IA, invariato dal rilascio |
| fincantieri_routing_bot_staging | aff49e4e-3365-4c8d-903e-6e74dd3e5c8d | sviluppo | – | GenAI |
| fincantieri_AI_staging | c1913ce9-3f5c-4691-bfc0-001bf5b1bffc | sviluppo | – | GenAI |

Per i bot in sviluppo le copie di produzione non sono ancora state configurate.

Flussi GenAI dei bot in sviluppo:
- routing: riconosce la lingua e la richiesta e genera la risposta;
- interrogazione della KB: trova l'articolo e genera la risposta;
- analisi di documenti: genera un riassunto e risponde alle domande;
- traduzione dei testi inviati dall'utente.

Altri dati:
- messaggio di benvenuto: non ancora definito;
- export da Conversation Builder: non disponibile, perché il bot è in sviluppo;
- avviso sull'uso dell'IA: confermato su web **e WhatsApp**, con una funzione custom che lo mostra qualunque sia l'ingresso in chat (file caricato, benvenuto, traduzione, ecc.) e poi riporta al flusso richiesto;
- marcatura: oggi LivePerson non distingue i messaggi generati dall'IA. Ipotesi: custom event o metadati custom (es. `ai_generated: true`), da configurare e verificare nei report. Simona apre un thread con LivePerson (Ale Campoy).

## Valutazione

| Requisito | Esito | Prossima azione |
|---|---|---|
| Bot Fincantieri (ITA) in produzione | non applicabile: bot a dialoghi predefiniti, non è un sistema di IA | nessuna; la scadenza del 2/12/2026 non lo riguarda |
| Art. 50(1)/(5), avviso alla prima interazione, bot nuovi (web e WhatsApp) | in corso (impegno confermato) | funzione custom; test su ogni punto di ingresso prima del rilascio |
| Art. 50(2), marcatura leggibile dalla macchina, bot nuovi | non conforme (la piattaforma non la offre nativamente) | metadati custom `ai_generated: true` per ogni risposta generata; verificarli in report ed export; esito del thread con LivePerson |
| Eccezione per il flusso di traduzione (output che non altera in modo sostanziale l'input) | da valutare | – |
| Rilascio dei bot nuovi in produzione | vincolo | **non vanno in produzione senza avviso e marcatura**: per i sistemi messi sul mercato dopo il 2/8/2026 non c'è periodo transitorio |

Su WhatsApp il testo del messaggio non può portare metadati: la marcatura resta nei dati della conversazione su LivePerson, insieme all'avviso visibile.

## Contenuti della webApp v2 (immagini, audio, video generati con IA)

- La webApp v2 non contiene funzioni di IA.
- Sui contenuti pubblicati, B4 è **utilizzatore** dello strumento di IA. La marcatura Art. 50(2) dei file spetta al fornitore dello strumento.
- Per noi l'obbligo (Art. 50(4)) scatta solo per i deepfake, cioè contenuti che somigliano a persone, luoghi o eventi reali e sembrano autentici. Una voce sintetica che non imita una persona reale non lo è.

Deciso:
- frase sotto ogni articolo: *"Immagini, audio e video di questa pagina sono stati realizzati con strumenti di intelligenza artificiale."*;
- nessuna etichetta sui singoli media e nessuna rielaborazione di audio e video;
- i file in S3 sono gli originali dello strumento di generazione: non ricomprimerli in modo da perdere i metadati.

## Altri clienti LivePerson (B4Service)

| Cliente | Esito | Fonte |
|---|---|---|
| Amplifon | non applicabile: l'account non usa funzioni di IA | Simona |
| Trenord | da verificare | richiesta di Simona a Loris del 03/12/2026 ("#TRENORD -> AI Act: verifica del bot LivePerson"): bot in produzione, flussi con IA (KB o LLM generativa), testo dell'avviso |

## Aperti

- Trenord: elenco di bot, canali e flussi da Loris.
- Luca: impostazione dei contratti Trenord e Amplifon (nome del cliente o servizio nostro, chi gestisce configurazione e contenuti). Serve solo se Trenord usa l'IA.
- LivePerson: esito del thread sulla marcatura.
- Qualifica fornitore/utilizzatore da formalizzare (Annamaria Rognoni, DPO).
- Nessuna modifica ai bot dei clienti e nessun contatto con i clienti finché il quadro non è completo.
