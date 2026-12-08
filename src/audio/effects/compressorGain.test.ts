import { describe, expect, it } from 'vitest'
import { autoMakeupDb, outputGainDb } from './compressorGain'

describe('guadagno del compressore', () => {
  it('stima il guadagno automatico del browser (0,6 × riduzione a 0 dBFS)', () => {
    expect(autoMakeupDb(-18, 3)).toBeCloseTo(7.2)
    expect(autoMakeupDb(0, 10)).toBeCloseTo(0)
    expect(autoMakeupDb(-30, 1)).toBeCloseTo(0)
  })

  it('toglie il guadagno automatico, così il makeup scelto vale davvero quello', () => {
    expect(outputGainDb(4, -18, 3)).toBeCloseTo(4 - 7.2)
    expect(outputGainDb(0, 0, 4)).toBeCloseTo(0)
  })
})
