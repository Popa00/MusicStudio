# 13 - Accordi con un clic, arpeggiatore, compressore e sidechain

Data ricerca: 2026-11-21. Complementa `10` (A2, A3, A5, B5) e `04` (effetti). Lo swing è escluso (in lavoro a parte).
Legenda affidabilità: **[V]** verificato su fonte ufficiale citata; **[P]** proposta mia (valore di partenza da
provare a orecchio e con `npm run audio:check`, non uno standard); **[NV]** non verificato.

Stato dell'app oggi (da `src/audio/graph/trackNode.ts` e `master.ts`): ogni traccia ha strumento -> effetti
(riverbero, delay, filtro, EQ, distorsione) -> pan -> canale. Sul master c'è solo limiter + clipper, e il commento
nel codice dice "niente altro compressore: ogni compressore pesa sul processore audio". Compressore e sidechain
non esistono ancora (l'assistente dice già "l'app non ha sidechain né arpeggiatore").

---

## 1. Accordi con un clic e giri di accordi

**Cos'è un accordo (per chi non è musicista):** 3-4 note suonate insieme. Do-Mi-Sol = "Do maggiore" (suona
allegro, stabile). La-Do-Mi = "La minore" (suona triste, pensoso). Un **giro di accordi** è una sequenza che si
ripete (di solito 4 battute): è lo "scheletro" sotto la melodia.

### 1.1 Come fanno le altre app
- **Ableton Live 12** [V]: l'effetto MIDI *Chord* aggiunge fino a 6 note a ogni nota che suoni (spostamenti
  "Shift 1-6", entro ±36 semitoni; velocity 1-200%; *Strum* fino a 400 ms tra una nota e l'altra); con "Use Current
  Scale" gli spostamenti sono in gradi della scala del clip. Lo strumento *Stacks* (Generate) crea accordi in un
  clip: scegli nota di base, **tipo di accordo** e **rivolto**, fino a 4 accordi distribuiti nel tempo (da Sound
  On Sound); dal 12.1 si possono caricare banche di accordi personali come liste di intervalli (es. [0,4,7,11]
  = maj7). L'elenco esatto dei tipi di Stacks **non l'ho letto** [NV].
- **FL Studio** [V]: *Stamp* nel piano roll: scegli il tipo di accordo dal menu e clicchi; la nota cliccata
  diventa la più alta (modo "top-down") oppure l'area cliccata decide la fondamentale; rispetta snap e scala;
  "Only one" torna alla nota singola dopo l'accordo. Lista completa dei tipi [NV]. Lo strumento *Chord
  Progression* (versione recente) genera giri con un cursore **Convenzionale - Avventuroso**, tasto *Generate*,
  *Dado*, rivolti con le frecce, **voicing** Block (stretto) / Open (aperto) / Octave / Stacked, *Strum* e
  *Humanize*. È molto potente: per noi troppo.
- **GarageBand** [V]: *Chord Strips* (striscie con i nomi degli accordi, un tocco = accordo e/o basso) sulle
  tastiere iOS/iPad; scrive solo accordi che stanno bene insieme nella tonalità del brano.
- **BandLab**: non sono riuscito a leggere la sua guida: **[NV]**. Il suo punto di forza noto è SongStarter
  (vedi `10`), non gli accordi.

Idea comune: l'utente non sceglie note, sceglie **un nome** (o un numero) e l'app mette le note giuste.

### 1.2 Versione semplice consigliata (MVP)
**Pannello "Accordi" nel piano roll**, due livelli:
1. **Striscia degli accordi della scala** (stile Chord Strips): 7 bottoni con grado romano + nome, calcolati dalla
   scala del brano. In Do maggiore: I Do, ii Re min, iii Mi min, IV Fa, V Sol, vi La min, vii° Si dim.
   Clic = anteprima suonata; clic sulla griglia (o "Inserisci") = scrive le note nel punto scelto.
   Il bottone vii° (diminuito, tono "teso") lo si può colorare in grigio/"particolare".
2. **Interruttore "Più colore"**: aggiunge la settima (4a nota: suono più "jazz/morbido"). Tipi da offrire:

| Etichetta in UI | Intervalli (semitoni dalla fondamentale) | Come suona |
|---|---|---|
| Maggiore | 0-4-7 | allegro, aperto |
| Minore | 0-3-7 | triste, intimo |
| Maggiore 7 | 0-4-7-11 | sognante, morbido (lo-fi) |
| Minore 7 | 0-3-7-10 | caldo, rilassato |
| Settima (dominante) | 0-4-7-10 | "tira" verso l'accordo successivo |
| Sospeso (sus2 / sus4) | 0-2-7 / 0-5-7 | sospeso, non decide se è triste o felice |

   Avanzati (nascosti): diminuito (0-3-6), aumentato (0-4-8), 9a (add9: 0-4-7-14), power chord (0-7).
   Gli intervalli sono teoria standard, non da fonte singola [P].

**Controlli da mostrare:** accordo (striscia), "Più colore" (sì/no), **Lunghezza** (1 battuta / mezza battuta /
1 battito). **Controlli avanzati (nascosti):** rivolto manuale (su/giù), ottava, "Aperto" (voicing largo),
strum (ritardo tra le note, 0-60 ms), nota di basso sotto.

### 1.3 Voicing e ottava: valori consigliati
- **Fondamentale in ottava "Do3-Do4"**: l'accordo sta nella zona **MIDI 48-72** (Do3-Do5), centro intorno a
  Do4 (MIDI 60) [P]. Le note dell'accordo non devono scendere sotto MIDI ~48 (vedi "fango", 1.5).
- **Posizione base** (fondamentale in basso) per il primo accordo; poi **voice leading automatico**: per ogni
  accordo successivo, scegli il rivolto che muove meno le note rispetto al precedente (e che resta nella
  finestra 55-72). È la differenza tra "pianola a blocchi" e "suona professionale". Sforzo S (funzione pura:
  prova i 3-4 rivolti, somma gli spostamenti, prende il minimo).
- Dimensione: 3 note default; 4 con "Più colore". Mai più di 4-5 note di default.
- Basso: **opzione "Aggiungi basso"** = fondamentale 1-2 ottave sotto (MIDI 36-48) su una traccia separata
  (o nota nascosta), non dentro l'accordo (collegata ad A4 di `10`).
- Velocity: 85-100 per tutte le note, con un lieve piano (±5) tra le note per non sembrare finto [P].

### 1.4 Giri di accordi da offrire come preset
Sono i giri "famosi" di teoria popolare; i grafici in gradi romani sono conoscenza diffusa, **non ho citato
una fonte specifica** [NV]. Non attribuirli a canzoni precise nella UI (l'assistente non deve inventare titoli).
Mostrare: **nome-emozione** (grande), numeri romani (piccolo), esempio. Una riga per accordo = 1 battuta.

| Nome UI | Gradi | In Do magg. / La min. | Emozione | Generi |
|---|---|---|---|---|
| Pop luminoso | I - V - vi - IV | Do - Sol - Lam - Fa | speranza, "canzone da radio" | pop, rock, EDM, indie |
| Pop emotivo | vi - IV - I - V | Lam - Fa - Do - Sol | nostalgia che si apre | pop, EDM/trance, ballate |
| Anni '50 | I - vi - IV - V | Do - Lam - Fa - Sol | dolce, retrò, innamorato | doo-wop, pop retrò |
| Rock semplice | I - IV - V - IV | Do - Fa - Sol - Fa | diretto, energico | rock, country, punk |
| Jazz morbido | ii7 - V7 - Imaj7 - vi7 | Rem7 - Sol7 - Dosmaj7 - Lam7 | rilassato, "caffè" | lo-fi, jazz, chill |
| Epico (minore) | i - VI - III - VII | Lam - Fa - Do - Sol | grandioso, cinematografico | EDM, synthwave, trap melodica |
| Avventura | i - VII - VI - VII | Lam - Sol - Fa - Sol | eroico, in movimento | synthwave, videogioco, rock |
| Malinconico | i - iv - VII - III | Lam - Rem - Sol - Do | nostalgico, notturno | lo-fi, R&B, indie |
| Buio trap | i - VI - VII - i (o i - VI - V) | Lam - Fa - Sol - Lam | cupo, determinato | trap, drill |
| Drammatico (andaluso) | i - VII - VI - V | Lam - Sol - Fa - Mi | teso, spagnoleggiante | reggaeton, trap, flamenco-pop |

Note pratiche:
- Nei grafici minori, "epico" e "pop emotivo" hanno gli **stessi accordi** (La min-Fa-Do-Sol) ma partono da
  punti diversi: cambia dove "suona casa". Si può offrire una sola volta e spiegarlo nella scheda.
- "Andaluso" ha un Mi **maggiore** (contiene Sol#, fuori dalla scala di La minore naturale): con "Blocca sulla
  scala" attivo va ammesso come eccezione, altrimenti l'app lo "corregge" e perde il carattere. Idem V7.
- Per house: usare "Epico" o "Pop emotivo" con settime e ritmo pulsante; per lo-fi: sempre "Più colore".
- Giro di 12 battute (blues) e Canone (8 accordi: I-V-vi-iii-IV-I-IV-V) sono `nice-to-have`.
- **Ritmo dell'accordo** (opzione "Come suona"): *Tenuto* (nota lunga una battuta, default), *Pulsante*
  (accordi corti sul 1 e sul "e" del 2, tipo house/pop), *Arpeggio* (rimanda a sezione 2).
- Mostra sempre il nome in nota italiana o inglese secondo l'opzione già decisa (README decisione 8).

### 1.5 Errori comuni da evitare
1. **Accordi troppo bassi = fango**: terze e quinte sotto Do3 (MIDI 48) suonano confuse e sporcano il basso.
   Sotto quel limite meglio una sola nota (fondamentale) o due (fondamentale + quinta) [regola pratica
   diffusa, non verificata su fonte unica].
2. **Rivolti sempre in posizione base** = salti enormi tra un accordo e l'altro; usa il voice leading.
3. **Troppe note** (accordi da 6-7 note di default): confonde l'orecchio e la CPU del synth.
4. Accordi fuori scala senza avviso quando "Blocca sulla scala" è attivo (vedi andaluso).
5. Accordi e melodia nella **stessa zona di altezza**: la melodia sparisce. Suggerire melodia sopra Do4.
6. Lasciare la fondamentale doppia nel basso e nell'accordo alla stessa ottava: si somma il volume.

### 1.6 Implementazione
- `src/music/chords.ts`: tabella tipi (intervalli), `scaleChords(root, scale, withSevenths)` -> 7 accordi con
  grado romano; `voiceChord(notes, previous?)` per il voice leading. Funzioni pure, test facili. Difficoltà **bassa**.
- `src/music/progressions.ts`: dati `{ id, name, mood, genres, degrees: [{degree, quality}] }` validati con zod.
  Gli accordi si scrivono come **note normali** nel clip (modificabili con gli strumenti esistenti; l'export
  WAV funziona gratis). Difficoltà **bassa-media**.
- Priorità: striscia accordi scala = `MVP`; giri pronti (8-10) = `MVP`; voice leading = `MVP` (S);
  tipi avanzati, strum, voicing "aperto", basso = `v2`; progressione generata a caso = `nice`.

---

## 2. Arpeggiatore

**Cos'è:** invece di suonare le note di un accordo insieme, le suona **una dopo l'altra**, a ritmo regolare.
Suona "scintillante/in movimento" (musica elettronica, videogiochi). Da un accordo fermo esce un riff.

### 2.1 Come lo fanno
- **Ableton Live 12** [V]: *Style* (Up, Down, Converge, Diverge, Play Order, Chord Trigger, Random, Random
  Other, Random Once), *Rate* (sincronizzato al tempo o in ms), *Gate* (% della durata; oltre 100% le note si
  sovrappongono), *Steps/Distance* (quante volte ripete trasposto e di quanto, es. +12 semitoni = ottava
  sopra), *Groove* (swing), *Retrigger*, *Hold* (continua dopo che lasci i tasti), *Pattern Offset*.
- **FL Studio** [V]: arpeggiatore del piano roll con *Range* (ottave), *Time* (stretch/compressione),
  *Gate*, Pattern Normal/Flip/Alternate (in alto/basso/alternato). L'arpeggiatore del *canale*
  (impostazioni canale) ha direzione, range, ripetizione, tempo e gate; **pagina non letta** [NV].
- **GarageBand** [V]: *Arpeggiator* (Mac: dal menu Smart Controls con preset + ordine nota + range note +
  range ottave; iPad: **Note Order, Note Rate, Octave Range, Latch**). Nessun "gate" nominato.
- **BandLab**: **[NV]**.

Si vede il pattern: tutti hanno **ordine, velocità, ottave**; Ableton/FL aggiungono gate e hold.

### 2.2 Versione semplice consigliata (v2)
Interruttore **"Arpeggio"** sulla traccia strumento + 4 controlli:

| Controllo | Valori | Default [P] | Spiegazione semplice |
|---|---|---|---|
| Direzione | Su, Giù, Su e giù, Casuale | **Su** | in che ordine suonano le note |
| Velocità | 1/8, 1/16 (avanzato: 1/4, 1/16 terzine) | **1/16** | 1/16 = una nota per casella; 1/8 = una ogni due |
| Ottave | 1, 2, 3 | **1** (2 per sembrare "pieno") | quanto sale prima di ripartire |
| Nota corta/lunga (gate) | 30-100% | **70%** | corta = staccato "pizzicato"; lunga = legato |

Nascosti (avanzati): Converge/Diverge, ordine di inserimento, trasposizione per giro, swing (usa quello
globale), probabilità (nota saltata a caso), "mantieni la nota" (hold). La **velocity** segue la nota originale,
con accento leggero sul primo di ogni battito (+10) per dare ritmo [P].

**Comportamento non distruttivo (consigliato):** il clip contiene l'accordo (note lunghe); quando l'interruttore
è acceso il sequencer sostituisce ogni gruppo di note simultanee con la sequenza arpeggiata. Si sente e si
esporta uguale. Aggiungere **"Converti in note"** (distruttivo) come passo successivo (`v2`).
Regola: si arpeggiano le note che iniziano insieme e durano più di 1 step; le note singole corte restano com'erano.

### 2.3 Implementazione
- `arpeggiate(notes, { mode, rateSteps, gate, octaves })` pura in `src/music/arpeggio.ts`: allarga le note su N
  ottave, ordina, applica direzione, genera eventi {step, midi, durata, velocity} fino alla fine della nota
  originale. "Casuale" con **seed** salvato (deterministico: export = ascolto). Difficoltà **media**.
- Nel sequencer: usare la funzione sopra al posto di `Tone.Pattern` (che è pensato per tempo reale; la nostra
  griglia a step è deterministica e funziona in `Tone.Offline`). `Tone.Pattern` ha pattern "up/down/upDown/random"
  [V: docs.Tone.js]. Un campo `arp?: {...}` nello schema zod della traccia (retro-compatibile se opzionale).
- Errori da evitare: arpeggio con velocità 1/16 + 3 ottave su synth con rilascio lungo = poltiglia (suggerire
  rilascio breve/pluck); troppe voci simultanee (limite polifonia); arpeggio su basso (inutile).
- Priorità: `v2` (come in `10`); versione base (4 direzioni, 2 velocità, ottave, gate) è sforzo M.

---

## 3. Compressore e sidechain ("la cassa che abbassa il basso")

### 3.1 Concetti in parole semplici
- **Compressore:** un "fonoassorbente automatico del volume": quando il suono supera una **soglia** lo abbassa,
  così il forte e il piano si avvicinano. Risultato: suono più "compatto e presente".
  *Soglia* (dB): da dove inizia; *Rapporto*: quanto abbassa (3:1 = ogni 3 dB sopra la soglia ne escono 1);
  *Attacco*: quanto ci mette a intervenire; *Rilascio*: quanto ci mette a lasciar andare; *Makeup*: volume
  aggiunto dopo. [V: Ableton manual]
- **Sidechain:** il compressore ascolta **un altro suono** (la cassa) invece del proprio, e abbassa il volume del
  basso/pad ogni volta che la cassa suona. Effetto "pompa/respira" tipico house/EDM, e anche utile per far
  sentire la cassa senza coprirla. Il suono della cassa non viene aggiunto all'uscita. [V: Ableton manual]

### 3.2 Come lo fanno
- **Ableton Live 12** [V]: Compressor con Threshold, Ratio, Attack, Release, **Auto Release**, Knee, Makeup,
  Dry/Wet; sezione **Sidechain**: sorgente esterna (scegli la traccia della cassa), *EQ sidechain* (reagisce solo
  a certe frequenze) e *Listen* (senti solo la sorgente). Makeup non è disponibile con sidechain esterno.
- **FL Studio** [V]: *Fruity Limiter* (scheda COMP): THRESH, RATIO, KNEE, ATT, REL, CURVE (1 immediata - 8
  lenta), SUSTAIN (finestra RMS 0-1000 ms), GAIN. Sidechain: nel mixer si invia la traccia-cassa con "Sidechain to
  this track" e nel Limiter si sceglie la sorgente. Procedura per un principiante: lunga (4 passi).
- **GarageBand / BandLab:** non ho trovato una funzione sidechain documentata. **[NV]** (non dire che non l'hanno).
- Il caso reale: tutorial (MusicRadar, Mastering.com, EDMProd, Sonarworks) concordano **[V come tendenza, valori
  da forum/tutorial non standard]**: attacco veloce (~2-20 ms; ~4 ms per evitare "click"), rapporto da 4:1 a
  oltre 8:1 per pompa forte, soglia bassa abbastanza da far scattare ogni cassa, **rilascio regolato** così che
  il volume torni normale prima della cassa successiva (valori citati ~35-600 ms secondo lo stile). Per un
  equilibrio sottile (non pompa) bastano 1-3 dB di riduzione.

### 3.3 Compressore "normale" per traccia: versione semplice (v2)
Effetto nella lista come gli altri, con **3 manopole visibili**: **Quantità** (mappa soglia+rapporto insieme),
**Velocità** (attacco+rilascio: Lenta / Media / Veloce), **Volume finale** (makeup). Spunta "Auto" (rilascio
automatico). Avanzati: soglia, rapporto, attacco, rilascio, knee.
Valori di partenza [P]: soglia -18 dB, rapporto 3:1, attacco 10 ms, rilascio 120 ms, knee 6 dB; "Quantità" varia
soglia tra -10 e -30 dB e rapporto tra 2:1 e 6:1. Per i bassi: attacco più lento (20-30 ms) lascia passare
l'attacco della nota. Preset: "Compatta" (voce/basso), "Colla" (rapporto 2:1, ~2 dB), "Pompa" (vedi 3.4).
Tone.js: `Tone.Compressor` (threshold -100..0 dB, ratio 1..20, attack 0..1 s, release 0..1 s, knee 0..40 dB)
[V: docs]; i valori predefiniti di Tone **non letti** [NV]; è mono-sorgente (non ha ingresso sidechain) [V].
Difficoltà **bassa**; costo CPU più alto di un filtro (il file `master.ts` evita compressori sul master).
**Non** metterlo sul master: c'è già il limiter.

### 3.4 Sidechain: tre strade (dalla più semplice)
| Strada | Come funziona | Pro | Contro | Difficoltà |
|---|---|---|---|---|
| **A. "Pompa" a ritmo fisso** (ducking pianificato) | Un nodo `Tone.Gain` sulla traccia: a ogni battito (default) il volume scende a (1-quantità) e risale con una curva in "durata" ms | Semplicissimo, deterministico, funziona in export offline, nessun ingresso audio, CPU nulla | Non segue la cassa reale: se la cassa salta un colpo il basso pompa lo stesso | **bassa** |
| **B. "Pompa" agganciata alla cassa del pattern** | Come A ma i momenti sono i passi cassa del pattern batteria del progetto (si legge dal progetto, non dall'audio) | Segue davvero la cassa (anche trap/breakbeat), deterministico, niente audio | Un po' di logica in più (lettura pattern + loop); si perde se la batteria è sostituita da campioni (ma i passi restano nel progetto) | **media** |
| **C. Sidechain vero** | `Tone.Follower` (segue il volume) sul segnale della cassa, invertito e collegato al gain dell'altra traccia, oppure AudioWorklet | Fedele (ascolta la cassa vera), come le DAW | Complesso: nessun lookahead (il basso scende dopo l'attacco), routing tra tracce, in `Tone.Offline` da verificare, CPU, difficoltà a spiegarlo | **alta** |

**Consiglio: strada B** (con A come ripiego se la traccia cassa non c'è). Interruttore "Pompa" sulla traccia
strumento + due manopole: **Quantità** (0-100%) e **Durata** (corta/media/lunga). Mapping interno:
curva di ritorno **esponenziale** (suona più naturale di una rampa lineare) con attacco praticamente istantaneo
(~2-5 ms, per non fare click). Il rilascio non deve superare l'intervallo tra due casse: se supera, il basso non
risale mai.

Valori consigliati per genere [P] (BPM, quantità = quanto abbassa, durata = tempo di ritorno):

| Genere | Battiti pompati | Quantità | Durata ritorno | Note |
|---|---|---|---|---|
| House / EDM | ogni cassa (4 per battuta) | 60-80% | 150-250 ms (a 124-128 BPM un battito = ~470 ms) | effetto evidente, "respira" |
| Trap / drill | passi cassa del pattern (irregolari) | 30-50% | 100-180 ms | su 808 e pad; il basso 808 spesso già lungo: attenzione |
| Lo-fi / chill | cassa (di solito 1 e 3) | 20-35% | 250-400 ms | morbido, quasi impercettibile |
| Pop / rock | non usarlo (o 10-20%) | 10-20% | 120-200 ms | solo per far respirare la cassa |
| Trance / big-room | ogni cassa | 70-90% | 120-200 ms | molto marcato |

**Regola di sicurezza:** durata massima = 80% dell'intervallo tra le casse (a BPM alti va più breve).
Nascosti/avanzati: forma della curva, anticipo, "su quali tracce" (collegamento esplicito), solo-basso o tutti.
Si applica a **basso, pad, accordi**; mai a cassa e rullante.

### 3.5 Errori da evitare
1. **Sidechain esagerato** (quantità oltre 90% su tutto): il mix si "svuota" a ogni cassa e suona a pezzi.
2. **Rilascio troppo lungo**: il basso non torna mai al livello pieno prima della cassa seguente.
3. **Attacco troppo lento**: la cassa si sovrappone al basso nei primi ms e "perde botta".
4. **Attacco di zero**: click udibile; meglio 2-5 ms.
5. Pomparlo a ogni battito anche con ritmi di cassa irregolari (strada A in trap): usare la strada B.
6. Applicarlo a tutte le tracce incluse batteria e melodia principale.
7. Compressori in serie su ogni traccia: CPU e suono "schiacciato"; limitare a 1 per traccia.
8. Dimenticare il volume finale (makeup): la traccia sembra più debole.

### 3.6 Dove metterlo nel codice
- Nodo `duck: Tone.Gain` tra effetti e pan in `trackNode.ts` (`buildChain`), con volume gestito dal
  progetto (campo `duck?: {enabled, amount, release}` opzionale nello schema zod).
- Pianificazione nel sequencer (`Transport.schedule`) usando i tempi step del pattern cassa, con
  `gain.setValueAtTime` + `exponentialRampToValueAtTime`/`setTargetAtTime`; calcolo dei momenti in una funzione
  pura in `src/music/` (test: a 120 BPM, 4 casse, risultati noti). Con loop/seek ricordare di annullare
  gli eventi pianificati (come fa già `master.ts` con `cancelScheduledValues`).
- `audio-quality-checker`: aggiungere un caso "pompa attiva" alla baseline (RMS prima/dopo la cassa).

---

## 4. Raccomandazioni concrete (riassunto)
1. **Accordi** (`MVP`): striscia con i 7 accordi della scala (grado + nome, anteprima al clic) + "Più colore"
   (settima); inserimento come note normali; voice leading automatico; finestra MIDI 48-72; fondamentale nel
   basso solo su richiesta. **8-10 giri** con nome-emozione, gradi romani e esempio (tabella 1.4).
2. **Arpeggiatore** (`v2`): interruttore per traccia; direzione (Su/Giù/Su-Giù/Casuale con seed), velocità
   (1/16 default, 1/8), ottave (1-3, default 1), gate 70%. Non distruttivo + "Converti in note" dopo.
3. **Compressore** (`v2`): effetto con 3 manopole (Quantità, Velocità, Volume); default -18 dB, 3:1, 10 ms, 120 ms.
4. **Sidechain** (`v2`): "Pompa" a momenti noti (strada B: passi cassa del pattern); 2 manopole; per house
   60-80% per ~200 ms, lo-fi 20-35%. Il sidechain vero (`Tone.Follower`) solo `nice-to-have`.
5. Test: funzioni pure (`chords`, `arpeggiate`, calcolo momenti pompa) con Vitest; baseline `audio:check`.

### Decisioni per l'utente
- Giri di accordi: mostrare **numeri romani** o **solo nome-emozione**? (consiglio: nome grande, numeri piccoli).
- Arpeggiatore: partire solo non distruttivo o anche "Converti in note" subito?
- "Pompa": agganciata alla cassa del pattern (consigliato) o a ritmo fisso ogni battito?
- Rivolgere i generi supportati (6-8) per decidere quali preset di giri tenere.

### Non verificato in questa ricerca
- Elenco esatto dei tipi di Ableton *Stacks* e di FL *Stamp*; pagina del canale FL (arpeggiatore del channel).
- Funzioni di accordi, arpeggio e sidechain in BandLab; sidechain in GarageBand.
- Valori predefiniti di `Tone.Compressor`; `Tone.Follower` in rendering offline; qualità del ducking con
  `exponentialRamp` (si decide ascoltando).
- Tutte le cifre marcate [P] (soglie, tempi, percentuali) sono mie proposte, non standard.

## Fonti
- Ableton Live 12, effetti MIDI (Arpeggiator, Chord, Scale): https://www.ableton.com/en/live-manual/12/live-midi-effect-reference/
- Ableton Live 12, effetti audio (Compressor, sidechain): https://www.ableton.com/en/live-manual/12/live-audio-effect-reference/
- Ableton Live 12, MIDI Tools (Stacks): https://www.ableton.com/live-manual/12/midi-tools ;
  banche di accordi: https://help.ableton.com/hc/en-us/articles/14789643520668 ;
  Sound On Sound, generatori MIDI: https://www.soundonsound.com/techniques/ableton-live-12-midi-generators
- Ableton, Sidechain Compression parte 1 (storia, soglia/rapporto): https://www.ableton.com/en/blog/sidechain-compression-part-1/
- FL Studio, piano roll e Stamp: https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll.htm ;
  arpeggio: https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll_arpeggiate.htm ;
  Chord Progression: https://www.image-line.com/support/flstudio_online_betamanual/html/pianoroll_chordprogression.htm ;
  Fruity Limiter: https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Limiter.htm
- GarageBand: Mac https://support.apple.com/guide/garageband/gbndb52043b6/mac ;
  iPad https://support.apple.com/guide/garageband-ipad/chs39282dbe/ipados
- Sidechain (tutorial, valori indicativi): https://musicradar.com/how-to/sidechain-compression-mix ;
  https://mastering.com/sidechain-compression-guide/ ; https://edmprod.com/sidechain-compression ;
  https://www.sonarworks.com/blog/learn/sidechain-compression
- Tone.js Compressor: https://tonejs.github.io/docs/15.1.22/classes/Compressor.html ; Pattern: https://tonejs.github.io/docs/14.7.30/Pattern
