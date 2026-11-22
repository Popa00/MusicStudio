import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../factory'
import { LIMITS } from '../limits'
import type { Note, Project } from '../types'
import { addClip } from './clips'
import { addChord, writeProgression } from './chords'
import { findPattern, mapPattern, patternsOfTrack } from './helpers'
import { addTrack } from './tracks'

function setup(kind: 'synth' | 'drums' = 'synth', ts?: { beatsPerBar: number; beatUnit: 4 | 8 }) {
  const t = addTrack(createEmptyProject(), kind)
  const trackId = t.trackId ?? ''
  const project: Project = ts ? { ...t.project, timeSignature: ts } : t.project
  return { project, trackId, patternId: patternsOfTrack(project, trackId)[0].id }
}
const notesOf = (p: Project, id: string): Note[] => {
  const pat = findPattern(p, id)
  return pat?.kind === 'notes' ? pat.notes : []
}
const lengthOf = (p: Project, id: string) => findPattern(p, id)?.lengthBars
const CH = { pitches: [60, 64, 67], start: 4, duration: 4, velocity: 0.8 }

describe('addChord', () => {
  it('aggiunge le note con stesso start e durata e restituisce gli id', () => {
    const { project, patternId } = setup()
    const r = addChord(project, patternId, CH)
    const notes = notesOf(r.project, patternId)
    expect(notes.map((n) => n.pitch)).toEqual([60, 64, 67])
    expect(notes.every((n) => n.start === 4 && n.duration === 4)).toBe(true)
    expect(r.noteIds).toEqual(notes.map((n) => n.id))
  })
  it("se non c'è posto per tutte le note, non mette un accordo a metà", () => {
    const { project, patternId } = setup()
    const full = mapPattern(project, patternId, (p) =>
      p.kind === 'notes'
        ? { ...p, notes: Array.from({ length: LIMITS.notesPerPattern - 1 }, (_, i) => ({ id: `n${i}`, pitch: 40, start: 0, duration: 1, velocity: 0.5 })) }
        : p,
    )
    const r = addChord(full, patternId, CH)
    expect(r.noteIds).toEqual([])
    expect(r.project).toBe(full)
  })
  it('pattern inesistente: progetto invariato e nessun id', () => {
    const { project } = setup()
    const r = addChord(project, 'nope', CH)
    expect(r.project).toBe(project)
    expect(r.noteIds).toEqual([])
  })
  it('non modifica il progetto di partenza', () => {
    const { project, patternId } = setup()
    addChord(project, patternId, CH)
    expect(notesOf(project, patternId)).toEqual([])
  })
})

describe('writeProgression: base', () => {
  const four = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [60, 65, 69]]
  it('un pattern da 1 battuta si allunga a 4 con un accordo per battuta', () => {
    const { project, patternId } = setup()
    const next = writeProgression(project, patternId, four, 0.8)
    expect(lengthOf(next, patternId)).toBe(4)
    const notes = notesOf(next, patternId)
    expect(notes).toHaveLength(12)
    expect([...new Set(notes.map((n) => n.start))]).toEqual([0, 16, 32, 48])
    expect(notes.every((n) => n.duration === 16)).toBe(true)
  })
  it('sostituisce le note che c\'erano', () => {
    const { project, patternId } = setup()
    const old = addChord(project, patternId, CH).project
    const next = writeProgression(old, patternId, four, 0.8)
    expect(notesOf(next, patternId).some((n) => n.start === 4)).toBe(false)
  })
  it('un pattern da 8 battute ripete il giro 2 volte', () => {
    const { project, patternId } = setup()
    const long = mapPattern(project, patternId, (p) => ({ ...p, lengthBars: 8 }))
    const notes = notesOf(writeProgression(long, patternId, four, 0.8), patternId)
    expect(notes).toHaveLength(24)
    expect(notes.filter((n) => n.start === 0).map((n) => n.pitch)).toEqual([60, 64, 67])
    expect(notes.filter((n) => n.start === 64).map((n) => n.pitch)).toEqual([60, 64, 67])
  })
  it('pattern di batteria o lista vuota: progetto invariato', () => {
    const d = setup('drums')
    expect(writeProgression(d.project, d.patternId, four, 0.8)).toBe(d.project)
    const s = setup()
    expect(writeProgression(s.project, s.patternId, [], 0.8)).toBe(s.project)
  })
  it('pattern inesistente: progetto invariato', () => {
    const s = setup()
    expect(writeProgression(s.project, 'nope', four, 0.8)).toBe(s.project)
  })
  it('in 3/4 la battuta è di 12 step', () => {
    const s = setup('synth', { beatsPerBar: 3, beatUnit: 4 })
    const notes = notesOf(writeProgression(s.project, s.patternId, four, 0.8), s.patternId)
    expect([...new Set(notes.map((n) => n.start))]).toEqual([0, 12, 24, 36])
    expect(notes.every((n) => n.duration === 12)).toBe(true)
  })
})

describe('writeProgression: allungamento impedito', () => {
  it('se un blocco successivo lo blocca, gli accordi si accorciano per stare nel pattern', () => {
    const s = setup()
    const blocked = addClip(addClip(s.project, s.trackId, s.patternId, 0).project, s.trackId, s.patternId, 1).project
    const four = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [60, 65, 69]]
    const next = writeProgression(blocked, s.patternId, four, 0.8)
    expect(lengthOf(next, s.patternId)).toBe(1)
    const notes = notesOf(next, s.patternId)
    expect([...new Set(notes.map((n) => n.start))]).toEqual([0, 4, 8, 12])
    expect(notes.every((n) => n.duration === 4)).toBe(true)
  })
})
