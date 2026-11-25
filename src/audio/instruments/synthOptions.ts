import type * as Tone from 'tone'
import type { SynthSettings } from '../../project/types'

type VoiceOptions = NonNullable<ConstructorParameters<typeof Tone.Synth>[0]>
type FilterOptions = NonNullable<ConstructorParameters<typeof Tone.Filter>[0]>

/**
 * Attacco massimo con l'arpeggio acceso. Una nota dell'arpeggio dura meno di un decimo di secondo:
 * con l'attacco lento di un pad (0,8 s) finirebbe prima di farsi sentire (misurato: -21 dB).
 */
export const ARP_MAX_ATTACK = 0.015

/**
 * Rilascio massimo con l'arpeggio acceso. Ogni nota continua a sfumare per tutto il rilascio: con
 * 8 note al secondo e un pad da 2,5 s si arriva a 20 voci insieme, oltre il limite di 16 (note perse,
 * processore sotto sforzo). Con 0,6 s restano circa 5 voci e un po' di coda.
 */
export const ARP_MAX_RELEASE = 0.6

/** Opzioni di ogni voce: solo oscillatore e inviluppo, così ogni nota costa poco al processore. */
export function toVoiceOptions(s: SynthSettings, arpeggio = false): VoiceOptions {
  const attack = arpeggio ? Math.min(s.attack, ARP_MAX_ATTACK) : s.attack
  const release = arpeggio ? Math.min(s.release, ARP_MAX_RELEASE) : s.release
  return {
    oscillator: { type: s.waveform },
    envelope: { attack, decay: s.decay, sustain: s.sustain, release },
  }
}

/** Un solo filtro per traccia (non uno per nota): "Brillantezza" e "Risonanza". */
export function toFilterOptions(s: SynthSettings): FilterOptions {
  return { type: 'lowpass', frequency: s.cutoff, Q: s.resonance, rolloff: -12 }
}
