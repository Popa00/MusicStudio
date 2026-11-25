import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../project/factory'
import { patternsOfTrack } from '../project/ops/helpers'
import { addNote } from '../project/ops/notes'
import { addTrack, updateArp } from '../project/ops/tracks'
import type { NotePatternData, Project } from '../project/types'
import { DEFAULT_ARP } from './arpeggio'
import { playableNotes, trackArp } from './playableNotes'

function setup(kind: 'synth' | 'drums' = 'synth') {
  const t = addTrack(createEmptyProject(), kind)
  const trackId = t.trackId ?? ''
  let project: Project = t.project
  const pattern = patternsOfTrack(project, trackId)[0]
  for (const pitch of [60, 64]) project = addNote(project, pattern.id, { pitch, start: 0, duration: 4, velocity: 0.8 }).project
  return { project, trackId, patternId: pattern.id }
}
const notesOf = (p: Project, id: string) => patternsOfTrack(p, id)[0] as NotePatternData

describe('trackArp', () => {
  it('senza arpeggio impostato non restituisce nulla', () => {
    const { project, trackId } = setup()
    expect(trackArp(project, trackId)).toBeUndefined()
  })
  it('con arpeggio spento non restituisce nulla', () => {
    const { project, trackId } = setup()
    expect(trackArp(updateArp(project, trackId, { on: false, mode: 'down' }), trackId)).toBeUndefined()
  })
  it('con arpeggio acceso restituisce le impostazioni', () => {
    const { project, trackId } = setup()
    expect(trackArp(updateArp(project, trackId, { on: true }), trackId)).toEqual({ ...DEFAULT_ARP, on: true })
  })
  it('traccia inesistente: nulla', () => {
    expect(trackArp(setup().project, 'non-esiste')).toBeUndefined()
  })
  it('batteria: nulla anche se si prova ad accendere', () => {
    const { project, trackId } = setup('drums')
    expect(trackArp(updateArp(project, trackId, { on: true }), trackId)).toBeUndefined()
  })
})

describe('playableNotes', () => {
  it('senza arpeggio (o spento) restituisce le note del pattern, la stessa lista', () => {
    const { project, trackId } = setup()
    const pattern = notesOf(project, trackId)
    expect(playableNotes(pattern, undefined)).toBe(pattern.notes)
    expect(playableNotes(pattern, { ...DEFAULT_ARP, on: false })).toBe(pattern.notes)
  })
  it('con arpeggio acceso restituisce le note arpeggiate', () => {
    const { project, trackId } = setup()
    const out = playableNotes(notesOf(project, trackId), { ...DEFAULT_ARP, on: true })
    expect(out.map((n) => [n.start, n.pitch])).toEqual([[0, 60], [1, 64], [2, 60], [3, 64]])
  })
  it('ricorda il risultato per lo stesso pattern e le stesse impostazioni', () => {
    const { project, trackId } = setup()
    const pattern = notesOf(project, trackId)
    const arp = { ...DEFAULT_ARP, on: true }
    expect(playableNotes(pattern, arp)).toBe(playableNotes(pattern, arp))
  })
  it('ricalcola quando cambiano le impostazioni', () => {
    const { project, trackId } = setup()
    const pattern = notesOf(project, trackId)
    const a = playableNotes(pattern, { ...DEFAULT_ARP, on: true })
    const b = playableNotes(pattern, { ...DEFAULT_ARP, on: true, mode: 'down' })
    expect(a.map((n) => n.pitch)).toEqual([60, 64, 60, 64])
    expect(b.map((n) => n.pitch)).toEqual([64, 60, 64, 60])
  })
  it('ricalcola quando il pattern cambia (nuovo oggetto)', () => {
    const { project, trackId, patternId } = setup()
    const arp = { ...DEFAULT_ARP, on: true }
    const before = playableNotes(notesOf(project, trackId), arp)
    const next = addNote(project, patternId, { pitch: 67, start: 0, duration: 4, velocity: 0.8 }).project
    const after = playableNotes(notesOf(next, trackId), arp)
    expect(after).not.toBe(before)
    expect(after.map((n) => n.pitch)).toEqual([60, 64, 67, 60])
  })
})
