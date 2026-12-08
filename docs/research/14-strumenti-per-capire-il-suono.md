# 14 - Strumenti per "capire" il suono (l'IA non può ascoltare)

Data ricerca: 2026-12-08. Complementa `13` (sidechain) e `tools/audio-check/README.md`.
Legenda affidabilità: **[V]** verificato su fonte citata (PyPI, README, documentazione); **[P]** proposta mia
(da provare); **[NV]** non verificato. I dati di versione/licenza sono quelli letti oggi su PyPI/GitHub: possono
cambiare. Il venv attuale (`tools/audio-check/.venv`) è Python 3.14 con numpy/scipy/matplotlib.

Idea guida [P]: l'IA non ascolta, ma **legge numeri e immagini**. Quindi ogni strumento serve a trasformare il suono
in (a) un piccolo file JSON/testo che l'assistente locale (LM Studio) può leggere e (b) un grafico che l'utente e
Claude possono guardare. Non serve un'IA "che ascolta": servono misure affidabili descritte a parole.

---

## 1. Verificare i NOSTRI render (priorità alta, quasi zero dipendenze nuove)

Problema: il "pump" del sidechain (-10 dB sul pad a ogni cassa) l'utente non lo sente. Come dimostrarlo con i numeri.

### 1.1 Misure
| Misura | Cos'è, in parole semplici | Come | Difficoltà |
|---|---|---|---|
| **Inviluppo RMS** | "Quanto è forte" il suono, a finestre di 10-20 ms: la linea che segue il volume | `numpy`: radice della media dei quadrati per finestra, poi `20*log10` (dB) | bassa |
| **Onset (attacco)** | L'istante in cui parte una nota/cassa | Sulla traccia cassa da sola: `scipy.signal.find_peaks` sull'inviluppo; oppure `librosa.onset.onset_detect` | bassa |
| **Profondità del ducking** | Di quanti dB scende il pad quando suona la cassa | Con pad **da solo**: livello RMS appena prima della cassa (A) vs minimo nei ~100 ms dopo (B): `B - A` in dB. Si media su tutte le casse | bassa |
| **Tempo di ritorno (release)** | Quanto ci mette il pad a risalire | Tempo dal minimo fino a -1 dB dal livello A | bassa |
| **Sincronia** | Il calo cade davvero sul colpo? | Differenza fra tempo dell'onset e tempo del minimo (deve essere ~0-20 ms) | bassa |

Il trucco che rende la misura inattaccabile [P]: esportare **due render dello stesso pad**, uno con sidechain e uno
senza (l'app sa già esportare "ogni traccia da sola"). La differenza `con - senza` in dB, campione per campione, è
esattamente la **riduzione di guadagno** applicata: niente stima, è la verità. Criterio da test: la profondità
misurata sta entro ±1,5 dB del valore impostato (es. -10 dB) [P, soglia da provare].

### 1.2 Confronto A/B onesto: pareggiare il volume
Se B è più forte di A, sembra "meglio" anche se non lo è. Prima di confrontare, si portano i due file allo stesso
**LUFS** (loudness percepita, standard ITU-R BS.1770). Strumento: **pyloudnorm** [V]: licenza MIT, v0.2.0 (gen
2026), Python >=3.9, dipende solo da numpy+scipy (puro Python: funziona su 3.14, installa in secondi). Calcola LUFS
integrato; poi si applica il guadagno `target - misurato` e si confronta. Alternativa: `ffmpeg -af loudnorm` (non
ho verificato che ffmpeg sia installato) [NV].

### 1.3 Visualizzazioni che fanno "vedere/sentire" il pump
1. **Grafico a 3 righe, stesso asse tempo [P]**: (a) onde della cassa con marcatori, (b) pad con/senza sidechain
   sovrapposti (il "respiro" si vede come una sega), (c) curva della riduzione di guadagno in dB. Evidenzia con
   una banda colorata i -10 dB attesi.
2. **Numeri in italiano** nel report: "Il pad scende di 9,6 dB a ogni cassa e risale in 180 ms (impostato: -10 dB,
   release 200 ms)". L'assistente locale lo può ripetere senza interpretare grafici.
3. **File WAV di prova "da ascoltare"** [P]: pad + cassa esportati con un **ritmo esagerato** (profondità -20 dB,
   release lungo) per far sentire la differenza all'utente; poi si torna al valore reale. Serve a orientare
   l'orecchio, non a misurare.
4. **Spettrogramma** (già in `plots.py`): il pump appare come tacche verticali scure periodiche sulle frequenze del pad.
5. **Cavallo di Troia**: l'app ha già `ReductionMeter.tsx` (indicatore di riduzione): confrontarlo con la misura
   offline è un test di coerenza (stessa riduzione in UI e nel WAV) [P].

Difficoltà complessiva: **bassa**; lavoro stimato: un modulo `analysis/dynamics.py` (~120 righe) + 1 scenario.

---

## 2. Analizzare brani di riferimento (file locali)

### 2.1 Cosa significa ogni analisi (per non musicisti)
- **Tempo/battiti (beat tracking)**: la velocità (BPM) e dove cadono i "battiti" (il piede che batte).
- **Tonalità (key)**: la "nota di casa" e se suona maggiore (aperto) o minore (cupo): es. "La minore".
- **Accordi**: la sequenza di gruppi di note sotto la melodia (Am - F - C - G).
- **Trascrizione melodia/basso in MIDI**: ricavare le note da un audio, per riusarle nel piano roll.
- **Separazione in stem**: dividere il brano in voce, batteria, basso, altro.
- **Struttura**: dove iniziano strofa, ritornello, ponte.
- **LUFS**: volume percepito. **Bilanciamento spettrale**: quanta energia c'è su bassi/medi/acuti.
- **Tag genere/mood e embedding (CLAP/MERT)**: un'IA riassume il brano in un elenco di numeri; brani "simili"
  hanno numeri vicini. Serve per cercare/confrontare, non per "capire" davvero.

### 2.2 Tabella degli strumenti (stato a dicembre 2026)
Colonna "Win/Py3.14": come si installa sul nostro PC (Windows, Python 3.14, **GPU AMD senza CUDA**).

| Strumento | Fa | Licenza | Win / Py3.14 / CPU-GPU | Manutenzione, precisione, browser |
|---|---|---|---|---|
| **librosa 1.0.1** | tempo, beat, onset, chroma, spettro, segmentazione | ISC (permissiva) [V] | **Sì**: richiede Py>=3.12, classifier 3.12-3.14; numba>=0.61 (numba 0.63+ supporta 3.14) [V]. Solo CPU. Install ~100-200 MB con numba/scikit-learn [NV] | Attiva (rilascio 12/11/2026) [V]. Nessun dato di precisione ufficiale letto [NV]. No JS |
| **pyloudnorm 0.2.0** | LUFS (BS.1770) | MIT [V] | **Sì**, puro Python (numpy+scipy), pochi KB [V] | Rilascio gen 2026 [V]. Standard, preciso per definizione |
| **Essentia** (C++/Python) | key, beat, loudness, modelli TF di genere/mood | **AGPL-3.0** [V] | **No su Windows nativo**: la doc dice "Python bindings not supported" su Windows, si usa WSL; wheel pip solo Linux/macOS [V] | Attiva (2.1b6.dev, mag 2026) [V]. Ottimi algoritmi di key/ritmo (precisione: [NV]) |
| **essentia.js** | come sopra, nel **browser/Node** (WebAssembly) | **AGPL-3.0** [V] | Nessuna installazione Python: gira in Chrome | "Rapid development", compatibilità non garantita [V]. Unico candidato JS serio |
| **madmom** | beat/downbeat/chord (reti neurali) | Codice BSD, **modelli CC BY-NC-SA 4.0 (non commerciale)** [V] | PyPI: solo sorgente 0.16.1 (2018), da compilare con C++; su 3.14 non verificato [NV]; CPU | Poco chiara [NV]. Base di molti altri (allin1, BeatNet, Omnizart) |
| **BeatNet** | beat/downbeat in tempo reale | licenza non su PyPI [NV] | **No**: pin `numba==0.54.1`, ultimo rilascio nov 2023 [V] | Ferma [V] |
| **Basic Pitch** (Spotify) | audio -> note MIDI (polifonico, strumento-agnostico) | Apache-2.0 [V] | README: Py 3.7-3.11; v0.4.0 ago 2024; su Py>=3.11 chiede TensorFlow<2.15.1 [V] -> **non installabile su 3.14** (deduzione [P]). Su Windows usa ONNX; `pip install 'basic-pitch[onnx]'` in un **venv separato Py 3.11** è la via [P]. CPU, modello piccolo | Nessun numero di precisione nel README ("lavora meglio su uno strumento alla volta") [V]. Versione browser: `basic-pitch-ts` su npm [V, non provata] |
| **Demucs / HTDemucs** | stem (voce, batteria, basso, altro) | Codice MIT; **pesi: licenza "non chiara", il modello a 6 stem probabilmente CC-NC** [V] | v4.1.0 (lug 2026), Py>=3.10, dipende da PyTorch [V]. PyTorch Windows supporta Py 3.10-3.14 [V, pytorch.org] ma wheel esatte cp314 [NV]. **GPU AMD RX 5700 XT: ROCm su Windows copre solo RDNA3/4 [V] -> usare CPU**: ~1,5x la durata del brano [V] | Fork "ufficiale" di A. Défossez, non più sviluppato attivamente [V]. SDR 9,0 dB su MUSDB HQ (HT Demucs fine-tuned) [V]. Pesi di centinaia di MB [NV] |
| **Spleeter** | stem (2/4/5) | MIT (pesi: [NV]) | **No**: PyPI Py<3.12, TensorFlow 2.12.1 fisso [V] | Superato da Demucs [P] |
| **Chordino / NNLS-Chroma** (Vamp) | accordi da audio | **GPL** [V] | Binari Windows precompilati (plugin Vamp, Sonic Visualiser/Audacity) [V]; si esegue da riga di comando con **Sonic Annotator** o dal modulo Python `vamp` [P]. Solo CPU | Progetto accademico stabile (QMUL). Precisione [NV] |
| **autochord** | accordi (wrapper di Chordino + TF) | metadati MIT [V] ma incorpora Chordino GPL [P] | **No**: ultimo rilascio ott 2021, richiede tensorflow>=2.6 [V] | Ferma |
| **Omnizart** | trascrizione multi-strumento, accordi, battiti | MIT [V] | v0.6.3 (mag 2026), richiede madmom + TF (su 3.14 chiede `tf-nightly`) [V] -> fragile; non provato [NV] | Attiva ma pesante; sconsigliato per iniziare [P] |
| **CREPE / torchcrepe** | altezza della nota (una voce/strumento alla volta) | MIT [V] | torchcrepe 0.0.24 (mag 2025), dipende da torch+librosa [V]; 3.14 [NV]; CPU ok | Solo monofonico. Alternativa senza modelli: `librosa.pyin` [P] |
| **allin1** (All-In-One) | BPM, battiti, downbeat, **sezioni con etichette** (intro/verse/chorus...) | MIT [V] | Richiede PyTorch + **NATTEN da compilare a mano su Windows** + madmom da git [V] -> **difficile**; meglio WSL/Linux [P] | Stato dell'arte su Harmonix Set (paper arXiv 2307.16425) [V]; repo con 38 commit, nessun rilascio [V]. Consiglia WAV: l'MP3 sposta i tempi di 20-40 ms [V] |
| **CLAP (LAION)** | embedding audio-testo: tag "a parole", somiglianza | Repo CC0 [V]; licenza dei checkpoint [NV] | `pip install laion-clap`, README su Py 3.10 + PyTorch 1.11 [V] -> venv separato; CPU | Zero-shot ESC-50 ~90-93%, GTZAN (generi) 51-71% [V]: **buono sui suoni, mediocre sui generi**. "Work in progress" [V] |
| **MERT** | embedding musicali (accordi, generi, strumenti) | **CC-BY-NC-4.0 (solo non commerciale)** [V] | Via `transformers`; modello 330M parametri (dal nome); CPU lenta ma fattibile [P] | Utile per ricerca/classificazione, non per output leggibile [P] |
| **Sonic Visualiser 5.2.1** | programma grafico: spettrogramma, annotazioni, plugin Vamp | open source; GPL [NV] | **Sì**, Windows [V]; GUI per l'utente | Mar 2025 [V]. Ottimo per l'utente per "guardare" un brano e far girare Chordino |
| **Qwen2-Audio-7B** | LLM che "ascolta" e risponde a domande | Apache-2.0 [V] | 7B parametri: in fp16 ~14 GB [P] > 8 GB di VRAM della RX 5700 XT [P]. Nessuna prova che llama.cpp/LM Studio gestiscano l'audio [V: non trovato]; esistono GGUF di terzi per l'SDK Nexa | Vedi 2.3 |
| **MU-LLaMA / SALMONN** | LLM musicali (domande/descrizioni) | MU-LLaMA pesi MIT [V], ma la base LLaMA ha la sua licenza Meta [V]; SALMONN [NV] | MU-LLaMA: inferenza provata con una V100 da 32 GB e ~49 GB di RAM [V, via M2UGen] -> **non realistico** | Ricerca accademica |

### 2.3 Gli "LLM che ascoltano": servono?
**No, per ora** [P]. (1) Non girano comodamente sulla nostra GPU (8 GB, AMD, senza CUDA). (2) Sono poco affidabili
su fatti musicali precisi (tonalità, tempo, accordi): lo dice anche la letteratura recente sulla comprensione
"fattuale" (arXiv 2511.05550, [NV] nei dettagli). (3) Un approccio migliore è **misurare con strumenti
specializzati e dare all'LLM locale il risultato in testo** (es. "BPM 96; tonalità La minore (confidenza 0,71);
accordi Am-F-C-G; ritornello a 0:48; LUFS -9,1; molta energia sotto 120 Hz"). L'assistente locale oggi riceve già un
riassunto testuale del progetto (`src/assistant/summary/`): basta aggiungere una sezione "brano di riferimento" [P].

### 2.4 Limiti da dire all'utente
- Su un brano mixato **tonalità e accordi sono stime** (spesso sbagliano di una tonalità "parente", es. La min vs Do magg).
- **Trascrizione da mix completo**: scadente; meglio prima separare gli stem (Demucs) e poi trascrivere il basso.
- Strumenti addestrati su dati limitati (pop/rock occidentale) vanno peggio su elettronica, lo-fi, generi non occidentali [P].
- Verifica gratuita: **testarli sui nostri brani di esempio**, di cui conosciamo tempo, tonalità e accordi esatti [P].

---

## 3. Raccomandazioni

### 3.1 Primo passo (piccolo, MVP) - dentro `tools/audio-check`
1. `pip install pyloudnorm` nel venv attuale (+ `--only-binary=:all:` come da README). Nessun altro pacchetto nuovo.
2. `analysis/dynamics.py`: inviluppo RMS, onset della cassa, **profondità e release del ducking** (con/senza
   sidechain, vedi 1.1), con grafico a 3 righe (1.3). Nuovo scenario in `browser/dynamicsScenarios.ts` (esiste già).
3. `analysis/loudness.py`: LUFS + pareggio per confronto A/B (1.2). Regole in `checks.py` (profondità entro ±1,5 dB).
4. Testo del report in italiano con i numeri (1.3 punto 2). Costo: 1-2 giornate; rischio basso.

### 3.2 Secondo passo - script nuovo `tools/reference-analysis/` (stesso venv, solo librosa + pyloudnorm)
`analyze.py brano.wav` -> `analisi.json` + PNG. Contenuto [P]: BPM e battiti (`librosa.beat.beat_track`), tonalità
(profili Krumhansl-Schmuckler sul chroma: ~40 righe, nostro codice), accordi semplici (confronto chroma con
modelli di triadi maggiori/minori, per battuta), energia per sezioni (`librosa.segment`), LUFS, bilanciamento in
6-7 bande (sub, bassi, medio-bassi, medi, medio-alti, acuti) con confronto col nostro render. Licenze tutte permissive.
Poi collaudo sui nostri brani di esempio. Difficoltà: media.

### 3.3 Più avanti (opzionale, ognuno in venv separato, tutto su CPU)
1. **Demucs** (CPU, ~1,5x durata) per separare stem da un riferimento; pesi con licenza incerta: **solo uso personale**.
2. **Basic Pitch** in venv Python 3.11 con ONNX: basso/melodia -> MIDI -> importabile nel piano roll (c'è già l'import MIDI).
3. **Sonic Visualiser + Chordino** per l'utente (GUI), oppure Chordino da riga di comando (GPL: ok per uso locale).
4. **allin1** (sezioni) o **Essentia** (key/ritmo) solo via **WSL** (compilazione/AGPL): lavoro alto, beneficio medio.
5. **CLAP** per "trova brani/preset simili" o tag a parole: nice-to-have.
6. essentia.js nel browser solo se servisse analizzare i file direttamente nell'app: AGPL, quindi attenzione se mai si distribuisse.

### 3.4 Licenze: regola pratica [P]
App **solo locale e personale**: GPL/AGPL non obbligano a nulla finché non si distribuisce il programma. Le licenze
**non commerciali** (madmom-modelli, MERT, forse Demucs 6 stem) vanno bene per uso personale, ma bloccano un'eventuale
condivisione/vendita. Se l'app un giorno si distribuisce: usare solo ISC/MIT/Apache/BSD (librosa, pyloudnorm, Basic Pitch).

## 4. Dubbi aperti per l'utente
1. Vuoi analizzare brani di riferimento (sezione 2) o per ora ti basta la verifica dei nostri render (sezione 1)?
2. Accetti di installare un secondo Python (3.11) e/o WSL per Basic Pitch/Essentia/allin1 (versione 3.14 non supportata)?
3. L'app resterà personale (licenze NC/GPL ok) o potrebbe essere condivisa?
4. Vuoi che l'assistente locale riceva l'analisi di un riferimento come testo (consigliato)?

## Fonti
- librosa 1.0.1: https://pypi.org/pypi/librosa/json · Numba 3.14: https://numba.discourse.group/t/ann-numba-0-63-0b1-llvmlite-0-46-0b1-python-3-14-support/3068
- pyloudnorm: https://pypi.org/pypi/pyloudnorm/json
- Essentia (install): https://essentia.upf.edu/installing.html · PyPI https://pypi.org/pypi/essentia/json · essentia.js: https://github.com/mtg/essentia.js
- madmom: https://github.com/CPJKU/madmom · https://pypi.org/pypi/madmom/json
- BeatNet: https://pypi.org/pypi/beatnet/json
- Basic Pitch: https://github.com/spotify/basic-pitch · https://pypi.org/pypi/basic-pitch/json
- Demucs: https://github.com/adefossez/demucs · https://pypi.org/pypi/demucs/json
- Spleeter: https://pypi.org/pypi/spleeter/json
- Chordino/NNLS: https://code.soundsoftware.ac.uk/projects/nnls-chroma · Sonic Visualiser: https://www.sonicvisualiser.org/
- autochord: https://pypi.org/pypi/autochord/json · Omnizart: https://pypi.org/pypi/omnizart/json · torchcrepe: https://pypi.org/pypi/torchcrepe/json
- allin1: https://github.com/mir-aidj/all-in-one · https://arxiv.org/abs/2307.16425
- CLAP: https://github.com/LAION-AI/CLAP · MERT: https://huggingface.co/m-a-p/MERT-v1-330M
- Qwen2-Audio: https://huggingface.co/Qwen/Qwen2-Audio-7B-Instruct · MU-LLaMA: https://huggingface.co/mu-llama/MU-LLaMA
- AMD ROCm Windows: https://rocm.docs.amd.com/projects/radeon-ryzen/en/latest/docs/compatibility/compatibilityrad/windows/windows_compatibility.html
- PyTorch Windows: https://pytorch.org/get-started/locally/
