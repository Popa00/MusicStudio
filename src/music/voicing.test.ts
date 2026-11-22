import { describe, expect, it } from 'vitest'
import { diatonicChord, type ChordSpec } from './chordBuilder'
import { voiceAt, voiceFirst, voiceNear, voiceProgression } from './voicing'

const mod12 = (n: number) => ((n % 12) + 12) % 12
const classesOf = (spec: ChordSpec) => [...new Set(spec.intervals.map((i) => mod12(spec.root + i)))].sort((a, b) => a - b)
const classesOfPitches = (p: number[]) => [...new Set(p.map(mod12))].sort((a, b) => a - b)

const C: ChordSpec = { root: 0, intervals: [0, 4, 7] }
const G: ChordSpec = { root: 7, intervals: [0, 4, 7] }
const ALL_SPECS: ChordSpec[] = Array.from({ length: 12 }, (_, tonic) => tonic).flatMap((tonic) =>
  (['major', 'minor'] as const).flatMap((mode) =>
    [0, 1, 2, 3, 4, 5, 6].flatMap((d) => [diatonicChord(tonic, mode, d), diatonicChord(tonic, mode, d, true)]),
  ),
)

describe('voiceFirst', () => {
  it('Do maggiore: posizione base vicino al Do centrale', () => {
    expect(voiceFirst(C)).toEqual([60, 64, 67])
  })
  it("è sempre in posizione base, dentro un'ottava e nella zona 52-79", () => {
    for (const spec of ALL_SPECS) {
      const v = voiceFirst(spec)
      expect(mod12(v[0])).toBe(mod12(spec.root))
      expect(v[v.length - 1] - v[0]).toBeLessThan(12)
      expect(v[0]).toBeGreaterThanOrEqual(52)
      expect(v[v.length - 1]).toBeLessThanOrEqual(79)
      expect(classesOfPitches(v)).toEqual(classesOf(spec))
    }
  })
})

describe('voiceNear', () => {
  it('dopo Do-Mi-Sol, Sol maggiore tiene il Sol comune: Si-Re-Sol', () => {
    expect(voiceNear(G, [60, 64, 67])).toEqual([59, 62, 67])
  })
  it('resta nella zona e contiene le classi di altezza giuste', () => {
    for (const spec of ALL_SPECS) {
      const v = voiceNear(spec, [60, 64, 67])
      expect(v[0]).toBeGreaterThanOrEqual(52)
      expect(v[v.length - 1]).toBeLessThanOrEqual(79)
      expect(classesOfPitches(v)).toEqual(classesOf(spec))
    }
  })
  it('lo stesso accordo di prima non si muove', () => {
    expect(voiceNear(C, [60, 64, 67])).toEqual([60, 64, 67])
  })
})

describe('voiceProgression', () => {
  it('lista vuota dà lista vuota', () => {
    expect(voiceProgression([])).toEqual([])
  })
  it('il primo è in posizione base e gli altri seguono voiceNear', () => {
    const out = voiceProgression([C, G])
    expect(out[0]).toEqual(voiceFirst(C))
    expect(out[1]).toEqual(voiceNear(G, out[0]))
  })
})

describe('voiceAt', () => {
  it("se la riga cliccata è una nota dell'accordo, è la più grave", () => {
    expect(voiceAt(C, 60)[0]).toBe(60)
    expect(voiceAt(C, 64)[0]).toBe(64)
    expect(voiceAt(C, 67)[0]).toBe(67)
  })
  it("una riga fuori dall'accordo sceglie la nota dell'accordo più vicina", () => {
    expect(voiceAt(C, 61)[0]).toBe(60)
  })
  it('ai bordi bassi e in alto fino a 120 resta tra 0 e 127 con le classi giuste', () => {
    for (const pitch of [0, 1, 96, 120]) {
      for (const spec of ALL_SPECS) {
        const v = voiceAt(spec, pitch)
        expect(Math.min(...v)).toBeGreaterThanOrEqual(0)
        expect(Math.max(...v)).toBeLessThanOrEqual(127)
        expect(classesOfPitches(v)).toEqual(classesOf(spec))
      }
    }
  })
  it('con la riga cliccata più alta (127) non lancia e tiene le note <= 127', () => {
    for (const spec of ALL_SPECS) {
      const v = voiceAt(spec, 127)
      expect(Math.max(...v)).toBeLessThanOrEqual(127)
    }
  })
})

describe('voiceAt: dentro la tastiera visibile', () => {
  const range = { min: 24, max: 96 }
  it('cliccando in cima o in fondo l\'accordo resta tutto visibile', () => {
    for (const spec of ALL_SPECS) {
      for (const pitch of [24, 25, 95, 96]) {
        const v = voiceAt(spec, pitch, range)
        expect(v.length).toBeGreaterThan(0)
        expect(Math.min(...v)).toBeGreaterThanOrEqual(24)
        expect(Math.max(...v)).toBeLessThanOrEqual(96)
      }
    }
  })
  it('se l\'accordo non ci sta restituisce una lista vuota invece di un errore', () => {
    expect(voiceAt(ALL_SPECS[0], 60, { min: 60, max: 62 })).toEqual([])
  })
})
