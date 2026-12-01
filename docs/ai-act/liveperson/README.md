# AI Act – bot LivePerson e contenuti della webApp v2

Stato al **01/12/2026**, in base alla conferma scritta di Simona D'Errico (email "R: Step2Connect – AI Act: verifica del bot LivePerson", 01/12/2026 19:10).

## Assetto dichiarato

| Bot | Id | Ambiente | Canali |
|---|---|---|---|
| Bot Fincantieri (ITA) | cba0c730-14e2-4564-a404-40f67d2f1120 | produzione (sito v1) | web, WhatsApp |
| fincantieri_routing_bot_staging | aff49e4e-3365-4c8d-903e-6e74dd3e5c8d | sviluppo | – |
| fincantieri_AI_staging | c1913ce9-3f5c-4691-bfc0-001bf5b1bffc | sviluppo | – |

Per i bot in sviluppo le copie di produzione non sono ancora state configurate.

Simona dichiara che tutti i flussi usano l'IA generativa:
- routing: riconosce la lingua e la richiesta e genera la risposta;
- interrogazione della KB: trova l'articolo e genera la risposta;
- analisi di documenti: genera un riassunto e risponde alle domande;
- traduzione dei testi inviati dall'utente.

Altri dati dalla risposta:
- messaggio di benvenuto: non ancora definito;
- export da Conversation Builder: non disponibile, perché il bot è in sviluppo;
- impegno dichiarato: un messaggio automatico sull'uso dell'IA all'apertura della conversazione, **solo per il web**.

## Valutazione

| Requisito | Esito | Prossima azione |
|---|---|---|
| Art. 50(1)/(5), avviso alla prima interazione, web | non conforme (impegno dichiarato) | messaggio automatico all'apertura |
| Art. 50(1)/(5), avviso alla prima interazione, WhatsApp | non conforme | stesso avviso anche su WhatsApp |
| Art. 50(2), marcatura leggibile dalla macchina | da verificare | chiedere a Simona cosa permette LivePerson (metadati della conversazione, registro, export) |
| Uso della GenAI nel bot in produzione | da verificare | Simona deve confermare se riguarda anche Bot Fincantieri (ITA) |
| Eccezione per il flusso di traduzione (output che non altera in modo sostanziale l'input) | da valutare | – |
| Bot nuovi (staging → produzione) | – | devono andare in produzione già conformi: per i sistemi messi sul mercato dopo il 2/8/2026 non c'è periodo transitorio |

Se Bot Fincantieri (ITA) usa la GenAI, la marcatura Art. 50(2) è dovuta entro il **2/12/2026** (Art. 111(4)). L'avviso Art. 50(1) è già dovuto dal 2/8/2026.

## Contenuti della webApp v2 (immagini, audio, video generati con IA)

- La webApp v2 non contiene funzioni di IA.
- Sui contenuti pubblicati, B4 è **utilizzatore** dello strumento di IA. La marcatura Art. 50(2) dei file spetta al fornitore dello strumento.
- Per noi l'obbligo (Art. 50(4)) scatta solo per i deepfake, cioè contenuti realistici che ritraggono persone, luoghi o eventi reali. Vale anche per i testi pubblicati per informare il pubblico su temi di interesse pubblico senza revisione umana.

Proposta, come buona pratica:
- una frase generica sotto l'articolo;
- un'etichetta sul media stesso, se audio o video sono realistici;
- conservare i metadati C2PA/IPTC quando si caricano o si comprimono i file.

## Aperti

- Risposta di Simona alla mail di Antonio del 01/12/2026 (3 precisazioni su Fincantieri).
- Qualifica fornitore/utilizzatore da formalizzare (Annamaria Rognoni, DPO).
- **Trenord e Amplifon** (bot LivePerson gestiti da B4Service), estensione della verifica chiesta nella stessa mail:
  - Simona: bot e canali attivi, flussi con GenAI, testo del messaggio di benvenuto;
  - Luca: impostazione dei contratti (nome del cliente o servizio nostro, chi gestisce configurazione e contenuti), da cui dipende il ruolo fornitore/utilizzatore.
  - Nessuna modifica ai bot dei clienti e nessun contatto con i clienti finché il quadro non è completo.
