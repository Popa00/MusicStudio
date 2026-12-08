import { describe, expect, it } from 'vitest'
import { DEFAULT_PUMP } from '../music/pump'
import { createEmptyProject } from '../project/factory'
import type { Track } from '../project/types'
import { normalizeProject } from './normalize'

const mixer = { volumeDb: 0, pan: 0, mute: false, solo: false, swing: 1 }
const drums: Track = { id: 'd', name: 'Batteria', kind: 'drums', mixer, effects: [] }
const percussion = (source: string | null): Track => ({
  id: 'p', name: 'Perc', kind: 'percussion', mixer, effects: [],
  sound: { voice: 'conga', tune: 0, length: 1 },
  pump: { ...DEFAULT_PUMP, on: true, source },
})
const pumpOf = (tracks: Track[]) => normalizeProject({ ...createEmptyProject(), tracks }).tracks.find((t) => t.id === 'p')?.pump

describe('normalizeProject: sorgente della pompa', () => {
  it('tiene una sorgente che esiste', () => {
    expect(pumpOf([drums, percussion('d')])?.source).toBe('d')
  })
  it('una sorgente inesistente torna su "tutte le casse"', () => {
    expect(pumpOf([drums, percussion('manca')])?.source).toBeNull()
  })
  it('una traccia che comanda sé stessa torna su "tutte le casse"', () => {
    expect(pumpOf([drums, percussion('p')])?.source).toBeNull()
  })
  it('senza pompa non aggiunge niente', () => {
    const { pump: _omit, ...plain } = percussion(null)
    expect(pumpOf([drums, plain as Track])).toBeUndefined()
  })
})
