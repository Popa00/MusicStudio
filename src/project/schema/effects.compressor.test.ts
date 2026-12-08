import { describe, expect, it } from 'vitest'
import { COMPRESSOR_PRESETS } from '../compressorPresets'
import { createEffectSettings } from '../effectDefaults'
import { compressorSchema } from './effects'

const valid = { id: 'c1', type: 'compressor', enabled: true, threshold: -18, ratio: 3, attack: 0.01, release: 0.12, knee: 6, makeup: 3 }
const ok = (changes: Record<string, unknown>) => compressorSchema.safeParse({ ...valid, ...changes }).success

const RANGES: [string, number, number][] = [
  ['threshold', -60, 0],
  ['ratio', 1, 20],
  ['attack', 0.001, 1],
  ['release', 0.01, 1],
  ['knee', 0, 40],
  ['makeup', 0, 24],
]

describe('compressorSchema: intervalli', () => {
  it('accetta un compressore con valori tipici', () => {
    expect(compressorSchema.safeParse(valid).success).toBe(true)
  })
  for (const [key, min, max] of RANGES) {
    it(`${key}: accetta i bordi ${min} e ${max}`, () => {
      expect(ok({ [key]: min })).toBe(true)
      expect(ok({ [key]: max })).toBe(true)
    })
    it(`${key}: rifiuta valori appena fuori dai bordi`, () => {
      const eps = Math.abs(max - min) * 1e-3
      expect(ok({ [key]: min - eps })).toBe(false)
      expect(ok({ [key]: max + eps })).toBe(false)
    })
    it(`${key}: rifiuta NaN, Infinity e testo`, () => {
      for (const bad of [NaN, Infinity, -Infinity, '1', null]) expect(ok({ [key]: bad })).toBe(false)
    })
  }
  it('rifiuta un parametro mancante', () => {
    const { ratio: _ratio, ...senza } = valid
    expect(compressorSchema.safeParse(senza).success).toBe(false)
  })
  it('rifiuta un tipo diverso', () => {
    expect(ok({ type: 'reverb' })).toBe(false)
  })
})

describe('COMPRESSOR_PRESETS e valori iniziali', () => {
  it('ha almeno un preset e nomi tutti diversi', () => {
    expect(COMPRESSOR_PRESETS.length).toBeGreaterThan(0)
    expect(new Set(COMPRESSOR_PRESETS.map((p) => p.name)).size).toBe(COMPRESSOR_PRESETS.length)
  })
  it('ogni preset rispetta lo schema', () => {
    for (const preset of COMPRESSOR_PRESETS) {
      const result = compressorSchema.safeParse({ ...valid, ...preset.settings })
      expect(result.success, preset.name).toBe(true)
    }
  })
  it('ogni preset ha nome e descrizione non vuoti', () => {
    for (const p of COMPRESSOR_PRESETS) {
      expect(p.name.length).toBeGreaterThan(0)
      expect(p.description.length).toBeGreaterThan(0)
    }
  })
  it('createEffectSettings("compressor") parte dal primo preset ed è valido', () => {
    const e = createEffectSettings('compressor')
    expect(e).toMatchObject({ type: 'compressor', enabled: true, ...COMPRESSOR_PRESETS[0].settings })
    expect(compressorSchema.safeParse(e).success).toBe(true)
  })
  it('ogni chiamata crea un id diverso', () => {
    expect(createEffectSettings('compressor').id).not.toBe(createEffectSettings('compressor').id)
  })
})
