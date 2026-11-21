import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../factory'
import { setSwing } from './song'

const base = createEmptyProject()

describe('setSwing', () => {
  it('imposta quantità e griglia', () => {
    expect(setSwing(base, { amount: 0.5, grid: 16 }).swing).toEqual({ amount: 0.5, grid: 16 })
  })
  it('limita amount tra 0 e 1', () => {
    expect(setSwing(base, { amount: 3 }).swing.amount).toBe(1)
    expect(setSwing(base, { amount: -1 }).swing.amount).toBe(0)
  })
  it('arrotonda a 2 decimali', () => {
    expect(setSwing(base, { amount: 0.3333 }).swing.amount).toBe(0.33)
    expect(setSwing(base, { amount: 0.678 }).swing.amount).toBe(0.68)
  })
  it('una griglia diversa da 16 diventa 8', () => {
    expect(setSwing(base, { grid: 12 as never }).swing.grid).toBe(8)
    expect(setSwing(base, { grid: 4 as never }).swing.grid).toBe(8)
  })
  it("un aggiornamento parziale mantiene l'altro campo", () => {
    const p = setSwing(base, { amount: 0.4, grid: 16 })
    expect(setSwing(p, { amount: 0.6 }).swing).toEqual({ amount: 0.6, grid: 16 })
    expect(setSwing(p, { grid: 8 }).swing).toEqual({ amount: 0.4, grid: 8 })
  })
  it('amount NaN non produce NaN', () => {
    expect(Number.isNaN(setSwing(base, { amount: NaN }).swing.amount)).toBe(false)
  })
  it('non muta il progetto di partenza', () => {
    const copy = structuredClone(base)
    setSwing(base, { amount: 0.9, grid: 16 })
    expect(base).toEqual(copy)
  })
})
