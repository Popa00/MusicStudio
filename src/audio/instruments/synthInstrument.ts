import * as Tone from 'tone'
import type { SynthSettings } from '../../project/types'
import { toFilterOptions, toVoiceOptions } from './synthOptions'
import type { Instrument } from './types'

/** Volume di base: più note insieme si sommano, serve margine. */
const SYNTH_LEVEL_DB = -6

/**
 * Le forme d'onda hanno energia molto diversa a parità di ampiezza (la quadra è la più "piena"):
 * senza compensazione, cambiando preset il volume saltava fino a 18 dB.
 */
const WAVEFORM_TRIM_DB: Record<SynthSettings['waveform'], number> = {
  sine: 0,
  triangle: 0,
  sawtooth: -3,
  square: -6,
}

export function synthLevelDb(settings: SynthSettings): number {
  return SYNTH_LEVEL_DB + WAVEFORM_TRIM_DB[settings.waveform]
}

/**
 * Note contemporanee per traccia, code di rilascio comprese: oltre, Tone scarta le note nuove.
 * Con 10 gli accordi di suoni a coda lunga (es. Tappeto scuro, 4 s) perdevano note.
 */
const MAX_VOICES = 16

function frequency(pitch: number): number {
  return Tone.Frequency(pitch, 'midi').toFrequency()
}

function createPoly(settings: SynthSettings, output: Tone.InputNode, arpeggio = false): Tone.PolySynth {
  const poly = new Tone.PolySynth(Tone.Synth, toVoiceOptions(settings, arpeggio)).connect(output)
  poly.maxPolyphony = MAX_VOICES
  return poly
}

/**
 * Voci leggere → un filtro unico → volume. Le note suonate dal vivo (tastiera, piano roll) usano
 * un secondo PolySynth, creato solo al primo uso: se condividessero le voci con il brano, il
 * rilascio di una nota del brano potrebbe colpire una nota suonata dal vivo sulla stessa altezza.
 * Con l'arpeggio acceso le note del brano hanno un attacco corto; quelle dal vivo restano come il suono.
 */
export function createSynthInstrument(settings: SynthSettings, arpeggio = false): Instrument {
  const output = new Tone.Volume(synthLevelDb(settings))
  const filter = new Tone.Filter(toFilterOptions(settings)).connect(output)
  const sequenced = createPoly(settings, filter, arpeggio)
  let live: Tone.PolySynth | null = null
  let current = settings
  let currentArp = arpeggio
  const livePoly = () => (live ??= createPoly(current, filter))

  return {
    output,
    play: (event, time, stepSeconds) => {
      if (event.kind !== 'note') return
      const duration = event.durationSteps * stepSeconds
      if (!(duration > 0) || !Number.isFinite(duration)) return
      sequenced.triggerAttackRelease(frequency(event.pitch), duration, time, event.velocity)
    },
    noteOn: (pitch, velocity) => livePoly().triggerAttack(frequency(pitch), Tone.now(), velocity),
    noteOff: (pitch) => live?.triggerRelease(frequency(pitch), Tone.now()),
    releaseAll: () => {
      sequenced.releaseAll()
      live?.releaseAll()
    },
    update: (track) => {
      if (track.kind !== 'synth') return
      const arp = track.arp?.on ?? false
      if (track.synth === current && arp === currentArp) return
      // Accendendo l'arpeggio, l'accordo che sta suonando sfuma: altrimenti resterebbe sotto le note dell'arpeggio.
      if (arp && !currentArp) sequenced.releaseAll(Tone.now())
      current = track.synth
      currentArp = arp
      sequenced.set(toVoiceOptions(current, arp))
      live?.set(toVoiceOptions(current))
      // Mai filter.set(): con "rolloff" Tone ricrea i filtri a ogni chiamata (click e nodi orfani).
      filter.frequency.rampTo(current.cutoff, 0.05)
      filter.Q.rampTo(current.resonance, 0.05)
      output.volume.rampTo(synthLevelDb(current), 0.05)
    },
    dispose: () => {
      sequenced.dispose()
      live?.dispose()
      filter.dispose()
      output.dispose()
    },
  }
}
