import { describe, expect, it } from 'vitest'
import type { SynthSettings } from '../../project/types'
import { ARP_MAX_ATTACK, ARP_MAX_RELEASE, toFilterOptions, toVoiceOptions } from './synthOptions'

const settings: SynthSettings = {
  waveform: 'sawtooth',
  attack: 0.02,
  decay: 0.3,
  sustain: 0.6,
  release: 1.5,
  cutoff: 2400,
  resonance: 4,
} as SynthSettings

describe('toVoiceOptions', () => {
  it('mappa la forma d\'onda sull\'oscillatore', () => {
    expect(toVoiceOptions(settings).oscillator).toEqual({ type: 'sawtooth' })
  })

  it('mappa i quattro valori dell\'inviluppo ADSR', () => {
    expect(toVoiceOptions(settings).envelope).toEqual({ attack: 0.02, decay: 0.3, sustain: 0.6, release: 1.5 })
  })

  it('non include filtro né altri campi (voci leggere)', () => {
    expect(Object.keys(toVoiceOptions(settings)).sort()).toEqual(['envelope', 'oscillator'])
  })

  it('segue ogni forma d\'onda dello schema', () => {
    for (const waveform of ['sine', 'triangle', 'sawtooth', 'square'] as const) {
      expect(toVoiceOptions({ ...settings, waveform }).oscillator).toEqual({ type: waveform })
    }
  })
})

describe('toVoiceOptions con l\'arpeggio', () => {
  it('accorcia un attacco lento, così le note brevi dell\'arpeggio si sentono', () => {
    const pad = { ...settings, attack: 0.8 }
    expect(toVoiceOptions(pad, true).envelope).toMatchObject({ attack: ARP_MAX_ATTACK, decay: 0.3, sustain: 0.6 })
    expect(toVoiceOptions(pad, false).envelope).toMatchObject({ attack: 0.8 })
  })

  it('accorcia un rilascio lungo, così le code non si accavallano oltre il limite di voci', () => {
    const pad = { ...settings, release: 2.5 }
    expect(toVoiceOptions(pad, true).envelope).toMatchObject({ release: ARP_MAX_RELEASE })
    expect(toVoiceOptions(pad, false).envelope).toMatchObject({ release: 2.5 })
    expect(toVoiceOptions({ ...settings, release: 0.2 }, true).envelope).toMatchObject({ release: 0.2 })
  })

  it('lascia com\'è un attacco già corto', () => {
    expect(toVoiceOptions({ ...settings, attack: 0.005 }, true).envelope).toMatchObject({ attack: 0.005 })
  })
})

describe('toFilterOptions', () => {
  it('è un passa-basso con rolloff -12', () => {
    const o = toFilterOptions(settings)
    expect(o.type).toBe('lowpass')
    expect(o.rolloff).toBe(-12)
  })

  it('usa cutoff come frequenza e risonanza come Q', () => {
    const o = toFilterOptions(settings)
    expect(o.frequency).toBe(2400)
    expect(o.Q).toBe(4)
  })

  it('accetta i valori ai bordi dello schema', () => {
    expect(toFilterOptions({ ...settings, cutoff: 50, resonance: 0.1 })).toMatchObject({ frequency: 50, Q: 0.1 })
    expect(toFilterOptions({ ...settings, cutoff: 18000, resonance: 15 })).toMatchObject({ frequency: 18000, Q: 15 })
  })
})
