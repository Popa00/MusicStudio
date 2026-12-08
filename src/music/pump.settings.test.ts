import { describe, expect, it } from 'vitest'
import { pumpSchema } from '../project/schema/track'
import { createEmptyProject, createTrack } from '../project/factory'
import { DEFAULT_PUMP, PUMP_PRESETS, pumpSources, releaseTooLong } from './pump'

describe('releaseTooLong', () => {
  it('a 120 BPM un battito dura 0,5 s: il limite è 0,4 s', () => {
    expect(releaseTooLong(0.2, 120)).toBe(false)
    expect(releaseTooLong(0.41, 120)).toBe(true)
  })
  it('esattamente all\'80% del battito non è ancora troppo lungo', () => {
    expect(releaseTooLong(0.8 * (60 / 100), 100)).toBe(false)
  })
  it('a BPM alti anche un rilascio breve è troppo lungo', () => {
    expect(releaseTooLong(0.2, 300)).toBe(true)
  })
  it('a BPM bassi lo stesso rilascio va bene', () => {
    expect(releaseTooLong(0.7, 60)).toBe(false)
    expect(releaseTooLong(0.9, 60)).toBe(true)
  })
  it('rilascio zero non è mai troppo lungo', () => {
    expect(releaseTooLong(0, 400)).toBe(false)
  })
})

describe('pumpSources', () => {
  it('elenca tutte le tracce tranne quella stessa', () => {
    const a = { ...createTrack('drums', 'A'), id: 'a' }
    const b = { ...createTrack('synth', 'B'), id: 'b' }
    const c = { ...createTrack('synth', 'C'), id: 'c' }
    const project = { ...createEmptyProject(), tracks: [a, b, c] }
    expect(pumpSources(project, 'b').map((t) => t.id)).toEqual(['a', 'c'])
  })
  it('con una sola traccia non c\'è nessuna sorgente', () => {
    const project = { ...createEmptyProject(), tracks: [{ ...createTrack('synth', 'A'), id: 'a' }] }
    expect(pumpSources(project, 'a')).toEqual([])
  })
  it('con id sconosciuto elenca tutte le tracce', () => {
    const project = { ...createEmptyProject(), tracks: [{ ...createTrack('synth', 'A'), id: 'a' }] }
    expect(pumpSources(project, 'manca')).toHaveLength(1)
  })
})

describe('DEFAULT_PUMP e PUMP_PRESETS', () => {
  it('DEFAULT_PUMP è valido per lo schema ed è spento, su tutte le casse', () => {
    expect(pumpSchema.safeParse(DEFAULT_PUMP).success).toBe(true)
    expect(DEFAULT_PUMP).toMatchObject({ on: false, source: null })
  })
  it('ogni preset, applicato ai valori di partenza, è valido', () => {
    for (const p of PUMP_PRESETS) {
      expect(pumpSchema.safeParse({ ...DEFAULT_PUMP, ...p.settings }).success, p.name).toBe(true)
    }
  })
  it('i preset hanno nomi diversi e descrizioni non vuote', () => {
    expect(new Set(PUMP_PRESETS.map((p) => p.name)).size).toBe(PUMP_PRESETS.length)
    for (const p of PUMP_PRESETS) expect(p.description.length).toBeGreaterThan(0)
  })
  it('lo schema rifiuta valori fuori range, NaN e Infinity', () => {
    const bad = [{ depth: -1 }, { depth: 31 }, { attack: 0 }, { attack: 0.06 }, { release: 0.01 }, { release: 1.1 }, { depth: NaN }, { release: Infinity }, { source: '' }]
    for (const b of bad) expect(pumpSchema.safeParse({ ...DEFAULT_PUMP, ...b }).success).toBe(false)
  })
  it('lo schema accetta i valori ai bordi', () => {
    expect(pumpSchema.safeParse({ ...DEFAULT_PUMP, depth: 0, attack: 0.001, release: 0.02 }).success).toBe(true)
    expect(pumpSchema.safeParse({ ...DEFAULT_PUMP, depth: 30, attack: 0.05, release: 1 }).success).toBe(true)
  })
})
