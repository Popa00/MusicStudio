import { describe, expect, it } from 'vitest'
import { swingDelaySteps, NO_SWING } from './swing'

const g16 = (amount: number) => ({ amount, grid: 16 as const })
const g8 = (amount: number) => ({ amount, grid: 8 as const })

describe('swingDelaySteps: griglia 16', () => {
  it('ritarda solo gli step dispari di amount * 0.5', () => {
    expect(swingDelaySteps(1, g16(1))).toBeCloseTo(0.5)
    expect(swingDelaySteps(3, g16(0.5))).toBeCloseTo(0.25)
    expect(swingDelaySteps(15, g16(0.2))).toBeCloseTo(0.1)
  })
  it('non ritarda gli step pari', () => {
    for (const step of [0, 2, 4, 8, 14]) expect(swingDelaySteps(step, g16(1))).toBe(0)
  })
})

describe('swingDelaySteps: griglia 8', () => {
  it('ritarda lo step 2 di ogni battito di amount * 1', () => {
    expect(swingDelaySteps(2, g8(1))).toBeCloseTo(1)
    expect(swingDelaySteps(6, g8(0.5))).toBeCloseTo(0.5)
    expect(swingDelaySteps(14, g8(0.3))).toBeCloseTo(0.3)
  })
  it('gli step 1 e 3 si spostano di metà', () => {
    expect(swingDelaySteps(1, g8(1))).toBeCloseTo(0.5)
    expect(swingDelaySteps(3, g8(1))).toBeCloseTo(0.5)
    expect(swingDelaySteps(5, g8(0.4))).toBeCloseTo(0.2)
  })
  it('gli step sul battito non si spostano', () => {
    for (const step of [0, 4, 8, 12]) expect(swingDelaySteps(step, g8(1))).toBe(0)
  })
})

describe('swingDelaySteps: casi limite', () => {
  it('con amount 0 non ritarda nulla', () => {
    for (let s = 0; s < 16; s++) {
      expect(swingDelaySteps(s, g16(0))).toBe(0)
      expect(swingDelaySteps(s, NO_SWING)).toBe(0)
    }
  })
  it('amount oltre 1 è limitato a 1 e negativo a 0', () => {
    expect(swingDelaySteps(1, g16(5))).toBeCloseTo(0.5)
    expect(swingDelaySteps(1, g16(-3))).toBe(0)
  })
  it('amount NaN o Infinity non produce NaN', () => {
    expect(swingDelaySteps(1, g16(NaN))).toBe(0)
    expect(swingDelaySteps(2, g8(NaN))).toBe(0)
    // Infinity è trattato come valore non valido (0), non come "massimo": basta che il risultato sia sensato.
    for (const inf of [Infinity, -Infinity]) {
      const d = swingDelaySteps(1, g16(inf))
      expect(Number.isFinite(d)).toBe(true)
      expect(d).toBeGreaterThanOrEqual(0)
      expect(d).toBeLessThanOrEqual(0.5)
    }
  })
  it('gli step negativi seguono la stessa regola periodica', () => {
    expect(swingDelaySteps(-1, g16(1))).toBeCloseTo(0.5)
    expect(swingDelaySteps(-2, g16(1))).toBe(0)
    expect(swingDelaySteps(-2, g8(1))).toBeCloseTo(1)
    expect(swingDelaySteps(-4, g8(1))).toBe(0)
  })
  it("l'ordine dei colpi non si inverte mai per amount tra 0 e 1", () => {
    for (const grid of [8, 16] as const) {
      for (let a = 0; a <= 100; a++) {
        const swing = { amount: a / 100, grid }
        for (let s = -8; s < 64; s++) {
          const here = s + swingDelaySteps(s, swing)
          const next = s + 1 + swingDelaySteps(s + 1, swing)
          expect(next).toBeGreaterThan(here)
        }
      }
    }
  })
})
