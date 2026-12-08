import { beforeEach, describe, expect, it, vi } from 'vitest'

const engine = vi.hoisted(() => ({ liveGraph: vi.fn() }))
vi.mock('tone', () => ({ now: () => 0 }))
vi.mock('./engine', () => engine)

import { compressorReductionDb } from './live'

type Fx = { id: string; enabled: boolean; reduction?: () => number }

/** Un grafo finto: `settings` sono gli effetti del progetto, `nodes` quelli realmente creati (solo gli accesi). */
function setGraph(settings: Fx[], reductions: Record<string, () => number>) {
  const nodes = settings.filter((e) => e.enabled).map((e) => ({ reductionDb: reductions[e.id] }))
  engine.liveGraph.mockReturnValue({ track: (id: string) => (id === 't' ? { track: { effects: settings }, effects: nodes } : undefined) })
}

describe('compressorReductionDb', () => {
  beforeEach(() => engine.liveGraph.mockReset())

  it('senza motore audio vale 0', () => {
    engine.liveGraph.mockReturnValue(null)
    expect(compressorReductionDb('t', 'c')).toBe(0)
  })
  it('traccia inesistente: 0', () => {
    setGraph([], {})
    expect(compressorReductionDb('altra', 'c')).toBe(0)
  })
  it('effetto inesistente: 0', () => {
    setGraph([{ id: 'c', enabled: true }], { c: () => -5 })
    expect(compressorReductionDb('t', 'manca')).toBe(0)
  })
  it('restituisce la riduzione in dB (negativa)', () => {
    setGraph([{ id: 'c', enabled: true }], { c: () => -6.5 })
    expect(compressorReductionDb('t', 'c')).toBe(-6.5)
  })
  it('un valore positivo viene portato a 0 (mai guadagno)', () => {
    setGraph([{ id: 'c', enabled: true }], { c: () => 3 })
    expect(compressorReductionDb('t', 'c')).toBe(0)
  })
  it('NaN, Infinity e -Infinity valgono 0', () => {
    for (const v of [NaN, Infinity, -Infinity]) {
      setGraph([{ id: 'c', enabled: true }], { c: () => v })
      expect(compressorReductionDb('t', 'c')).toBe(0)
    }
  })
  it('un effetto senza misuratore (es. riverbero) vale 0', () => {
    setGraph([{ id: 'r', enabled: true }], {})
    expect(compressorReductionDb('t', 'r')).toBe(0)
  })
  it('gli effetti spenti non contano nell\'indice: si legge il compressore giusto', () => {
    setGraph(
      [{ id: 'off', enabled: false }, { id: 'a', enabled: true }, { id: 'c', enabled: true }],
      { a: () => -1, c: () => -9 },
    )
    expect(compressorReductionDb('t', 'c')).toBe(-9)
  })
  it('un compressore spento vale 0', () => {
    setGraph([{ id: 'c', enabled: false }, { id: 'x', enabled: true }], { c: () => -9, x: () => -2 })
    expect(compressorReductionDb('t', 'c')).toBe(0)
  })
})
