# PSYCO 心

*A small personal app to go along with therapy: breathing, meditation, mood diary, reflection questions and a bedtime page. Available in English, Italian and Dutch (Belgium). Installable, works offline, everything you write stays on the device.*

Una piccola app personale per accompagnare la terapia: respirazione e meditazione ogni giorno, un diario delle emozioni, quesiti su cui riflettere e note da un libro.
Stile *carta e inchiostro*, minimal giapponese, con Ishi, un sassolino a inchiostro con codino, pizzetto e sopracciglia lunghe: ogni giorno ti dice una frase della psicoanalisi e cambia espressione con il tuo umore.

## Cosa c'è
- **Tre lingue**: italiano, inglese e olandese (Belgio), comprese guide, pillole e link. Al primo avvio è in inglese; la lingua si sceglie lì o dalle impostazioni.
- **Su misura**: al primo avvio ognuno sceglie le pratiche da fare ogni giorno.
- **Oggi**: la frase del giorno (366, una per ogni giorno dell’anno, con spiegazione ed esempio pratico), le pratiche che hai scelto, il diario di mattina, pomeriggio e sera e una nota da ricordare.
- **Pratica**
  - Respirazione: 4·7·8, respiro quadrato, coerenza cardiaca, sospiro calmante, espirazione lunga 4·6, triangolo. Un cerchio a pennello (ensō) che si espande e si contrae.
  - Meditazioni guidate, ognuna con una tecnica diversa: respiro consapevole (mindfulness), contare i respiri (zen, susokukan), body scan (MBSR), rilassamento muscolare (Jacobson), gentilezza amorevole (metta), RAIN, pensieri come nuvole (ACT), 5·4·3·2·1 (grounding), il luogo sicuro (visualizzazione), camminata (zen, kinhin), silenzio (shikantaza).
  - Corpo (stretching, scuotere il corpo, camminata), scrittura (libera, gratitudini, lettera da non spedire, dopo la seduta) e abitudini quotidiane da spuntare.
  - Pratiche personali: respiro, meditazione o abitudine.
  - Campana all'inizio e alla fine, schermo sempre acceso durante la pratica, giorni di pratica di fila.
- **Sonno**: preoccupazioni da lasciare per la notte, auto-affermazione (domande sì/no su ciò che sei già stato capace di fare, da raccontare e rileggere), cose belle, respiro e body scan.
- **Diario**: per ogni fascia del giorno segni come ti senti, con una nota per ciascuna emozione. Grafico settimanale dell'andamento (linee) e barre per ogni emozione scelta, le parole della settimana e il calendario del mese.
- **Ruota delle emozioni**: 6 famiglie, 36 emozioni, 72 sfumature. Chi non sa come si sente parte da ciò che nota nel corpo o tocca uno spicchio, legge quando si prova ogni emozione e segna la parola che gli somiglia.
- **Emozioni del diario**: da 1 a 8, scelte dalla ruota (all'inizio le sei famiglie). Sono i pulsanti di ogni giorno e le linee del grafico; si cambiano o eliminano dal Diario, da Oggi o dalle Impostazioni.
- **Quesiti**: domande da porti, con una risposta per ogni giorno e lo storico delle risposte. Si possono aggiungere, modificare ed eliminare.
- **Note**: consigli dal libro che stai leggendo, con libro e pagina, ricerca, filtro per libro e note in evidenza.
- **Impostazioni** (l'ingranaggio in alto a destra): palette Washi, Sumi (notte) e Wabi (terra), campana, backup ed esportazione.

## Dati
Tutto resta sul telefono (`localStorage`, chiave `psyco.v1`): niente account. Fai ogni tanto un backup dalle impostazioni.

Le visite sono contate con [GoatCounter](https://www.goatcounter.com), senza cookie; ciò che si scrive nell'app non viene inviato.

Nell'app, Oggi ha un tasto con le istruzioni per installarla (non compare nell'app installata) e dove restano i dati.

## Feedback
Idee, errori, cose che mancano: [brodevapp@gmail.com](mailto:brodevapp@gmail.com?subject=PSYCO%20-%20Feedback). Il pulsante è anche nell'app, in Oggi e nelle Impostazioni.

## Installazione
È una PWA statica: `index.html`, `sw.js`, `manifest.webmanifest` e le icone. Pubblicala con GitHub Pages e aggiungila alla schermata Home: funziona anche offline.

Per ogni aggiornamento alza `VERSION` in `sw.js`.

## Per chi modifica il codice
- **Testi**: il testo italiano è la chiave. `T("Oggi")` cerca la traduzione in `I18N` (`[inglese, olandese]`). Ogni testo nuovo va aggiunto lì.
- **Ruota**: i testi delle emozioni sono in `WHEEL`, `"italiano|inglese|olandese"`. Le chiavi sono salvate nel diario: non rinominarle.
- **Pillole**: `QUOTES.it`, `.en` e `.nl` hanno lo stesso ordine.
- **Test** (serve Playwright): `node test/base.mjs .` e `node test/lingue.mjs .`

---
PSYCO è uno strumento di supporto e non sostituisce la terapia.
