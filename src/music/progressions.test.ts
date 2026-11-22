import { describe, expect, it } from 'vitest'
import { findProgression, PROGRESSIONS, resolveProgression } from './progressions'
import type { ScaleType } from './scales'

const C_MAJOR = { root: 0, type: 'major' as ScaleType }
const resolve = (id: string, scale: { root: number; type: ScaleType } = C_MAJOR) => {
  const p = findProgression(id)
  if (!p) throw new Error(`giro mancante: ${id}`)
  return resolveProgression(p, scale)
}

describe('PROGRESSIONS', () => {
  it('gli id sono unici', () => {
    expect(new Set(PROGRESSIONS.map((p) => p.id)).size).toBe(PROGRESSIONS.length)
  })
  it('ogni giro ha nome, mood e generi e 4 o 8 accordi', () => {
    for (const p of PROGRESSIONS) {
      expect(p.name).not.toBe('')
      expect(p.mood).not.toBe('')
      expect(p.genres).not.toBe('')
      expect([4, 8]).toContain(p.steps.length)
    }
  })
  it('findProgression con id sconosciuto dà undefined', () => {
    expect(findProgression('non-esiste')).toBeUndefined()
  })
})

describe('resolveProgression', () => {
  it('"pop" in Do maggiore = Do Sol Lam Fa (I V vi IV)', () => {
    const r = resolve('pop')
    expect(r.map((c) => c.name)).toEqual(['Do', 'Sol', 'Lam', 'Fa'])
    expect(r.map((c) => c.roman)).toEqual(['I', 'V', 'vi', 'IV'])
  })
  it('un giro minore in Do maggiore usa La minore', () => {
    const r = resolve('emotivo')
    expect(r.map((c) => c.name)).toEqual(['Lam', 'Fa', 'Do', 'Sol'])
    expect(r.map((c) => c.roman)).toEqual(['i', 'VI', 'III', 'VII'])
  })
  it('"andaluso" in La minore finisce con Mi maggiore (Sol# presente)', () => {
    const r = resolve('andaluso', { root: 9, type: 'minor' })
    expect(r.map((c) => c.name)).toEqual(['Lam', 'Sol', 'Fa', 'Mi'])
    const last = r[3].spec
    expect(last.intervals.map((i) => (last.root + i) % 12)).toContain(8)
  })
  it('"jazz" = Rem7 Sol7 Domaj7 Lam7', () => {
    expect(resolve('jazz').map((c) => c.name)).toEqual(['Rem7', 'Sol7', 'Domaj7', 'Lam7'])
  })
  it('scala "none" e pentatoniche non danno errori né accordi sconosciuti', () => {
    for (const type of ['none', 'pentatonicMajor', 'pentatonicMinor'] as ScaleType[]) {
      for (const p of PROGRESSIONS) {
        const r = resolveProgression(p, { root: 3, type })
        expect(r).toHaveLength(p.steps.length)
        expect(r.every((c) => c.name !== '?')).toBe(true)
      }
    }
  })
  it('in La minore un giro maggiore usa Do maggiore (stesse note)', () => {
    expect(resolve('pop', { root: 9, type: 'minor' }).map((c) => c.name)).toEqual(['Do', 'Sol', 'Lam', 'Fa'])
  })
})
