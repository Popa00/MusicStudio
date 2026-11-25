import { describe, expect, it } from 'vitest'
import { LIMITS, MAX_PATTERN_STEPS } from '../project/limits'
import { arpeggiate, DEFAULT_ARP, type PlayedNote } from './arpeggio'

describe('arpeggiate con un file costruito apposta', () => {
  it('il caso peggiore ammesso (tutte le note insieme, lunghissime, 3 ottave) resta veloce e limitato', () => {
    const notes: PlayedNote[] = Array.from({ length: LIMITS.notesPerPattern }, (_, i) => ({
      pitch: i % 128,
      start: 0,
      duration: MAX_PATTERN_STEPS,
      velocity: 0.8,
    }))
    const began = performance.now()
    const out = arpeggiate(notes, { ...DEFAULT_ARP, on: true, octaves: 3 })
    const elapsed = performance.now() - began
    expect(out).toHaveLength(MAX_PATTERN_STEPS)
    expect(elapsed).toBeLessThan(50)
  })
})
