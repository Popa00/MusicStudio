import { describe, expect, it } from 'vitest'
import { chordKey, chordName, diatonicChord, relativeTonic, romanNumeral } from './chordBuilder'

describe('chordKey', () => {
  it('minor e pentatonicMinor usano il modo minore', () => {
    expect(chordKey({ root: 9, type: 'minor' })).toEqual({ tonic: 9, mode: 'minor' })
    expect(chordKey({ root: 2, type: 'pentatonicMinor' })).toEqual({ tonic: 2, mode: 'minor' })
  })
  it('le altre scale (e "none") usano il modo maggiore', () => {
    expect(chordKey({ root: 0, type: 'major' }).mode).toBe('major')
    expect(chordKey({ root: 0, type: 'pentatonicMajor' }).mode).toBe('major')
    expect(chordKey({ root: 5, type: 'none' })).toEqual({ tonic: 5, mode: 'major' })
  })
})

describe('relativeTonic', () => {
  it('Do maggiore diventa La minore e viceversa', () => {
    expect(relativeTonic(0, 'major', 'minor')).toBe(9)
    expect(relativeTonic(9, 'minor', 'major')).toBe(0)
  })
  it('gira intorno alle 12 note', () => {
    expect(relativeTonic(7, 'major', 'minor')).toBe(4)
    expect(relativeTonic(11, 'minor', 'major')).toBe(2)
  })
  it('con lo stesso modo non cambia nulla', () => {
    expect(relativeTonic(5, 'minor', 'minor')).toBe(5)
  })
})

describe('diatonicChord', () => {
  it('in Do maggiore costruisce I, ii e vii°', () => {
    expect(diatonicChord(0, 'major', 0)).toEqual({ root: 0, intervals: [0, 4, 7] })
    expect(diatonicChord(0, 'major', 1)).toEqual({ root: 2, intervals: [0, 3, 7] })
    expect(diatonicChord(0, 'major', 6)).toEqual({ root: 11, intervals: [0, 3, 6] })
  })
  it('con la settima: Imaj7, V7 e ii7', () => {
    expect(diatonicChord(0, 'major', 0, true).intervals).toEqual([0, 4, 7, 11])
    expect(diatonicChord(0, 'major', 4, true).intervals).toEqual([0, 4, 7, 10])
    expect(diatonicChord(0, 'major', 1, true).intervals).toEqual([0, 3, 7, 10])
  })
  it('in La minore il VI è Fa e il VII è Sol', () => {
    expect(diatonicChord(9, 'minor', 5)).toEqual({ root: 5, intervals: [0, 4, 7] })
    expect(diatonicChord(9, 'minor', 6)).toEqual({ root: 7, intervals: [0, 4, 7] })
  })
  it('un grado oltre il settimo riparte dal primo', () => {
    expect(diatonicChord(0, 'major', 7)).toEqual(diatonicChord(0, 'major', 0))
  })
  it('un grado negativo non produce valori non validi', () => {
    const c = diatonicChord(0, 'major', -1)
    expect(c.root).toBeGreaterThanOrEqual(0)
    expect(c.root).toBeLessThan(12)
  })
})

describe('chordName', () => {
  it('dà i nomi italiani con le sigle', () => {
    expect(chordName({ root: 9, intervals: [0, 3, 7] })).toBe('Lam')
    expect(chordName({ root: 7, intervals: [0, 4, 7, 10] })).toBe('Sol7')
    expect(chordName({ root: 0, intervals: [0, 4, 7, 11] })).toBe('Domaj7')
    expect(chordName({ root: 0, intervals: [0, 4, 7] })).toBe('Do')
  })
  it('un insieme di note non riconosciuto dà "?"', () => {
    expect(chordName({ root: 0, intervals: [0, 1, 2] })).toBe('?')
  })
})

describe('romanNumeral', () => {
  const t = (degree: number, seventh = false) => romanNumeral(degree, diatonicChord(0, 'major', degree, seventh))
  it('maiuscolo per maggiore, minuscolo per minore', () => {
    expect(t(0)).toBe('I')
    expect(t(1)).toBe('ii')
    expect(t(4)).toBe('V')
    expect(t(5)).toBe('vi')
  })
  it('il diminuito ha il pallino', () => {
    expect(t(6)).toBe('vii°')
  })
  it('con la settima: Imaj7, V7, ii7', () => {
    expect(t(0, true)).toBe('Imaj7')
    expect(t(4, true)).toBe('V7')
    expect(t(1, true)).toBe('ii7')
  })
  it('il semidiminuito è viiø7', () => {
    expect(t(6, true)).toBe('viiø7')
  })
  it("l'aumentato ha il +", () => {
    expect(romanNumeral(2, { root: 4, intervals: [0, 4, 8] })).toBe('III+')
  })
})
