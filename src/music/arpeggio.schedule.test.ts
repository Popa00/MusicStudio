import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../project/factory'
import { addClip } from '../project/ops/clips'
import { patternsOfTrack } from '../project/ops/helpers'
import { addNote } from '../project/ops/notes'
import { addTrack, updateArp } from '../project/ops/tracks'
import type { Project } from '../project/types'
import { sustainedNotesAt } from './chase'
import { eventsAtStep, type PlayTarget } from './schedule'

const SONG: PlayTarget = { mode: 'song' }

/** Accordo Do-Mi-Sol lungo una battuta (16 step) sulla battuta 0. */
function fixture(arp?: Parameters<typeof updateArp>[2]) {
  const t = addTrack(createEmptyProject(), 'synth')
  const trackId = t.trackId ?? ''
  const patternId = patternsOfTrack(t.project, trackId)[0].id
  let project: Project = t.project
  for (const pitch of [60, 64, 67]) project = addNote(project, patternId, { pitch, start: 0, duration: 16, velocity: 0.8 }).project
  project = addClip(project, trackId, patternId, 0).project
  if (arp) project = updateArp(project, trackId, arp)
  return { project, trackId }
}
const pitchesAt = (p: Project, step: number) =>
  eventsAtStep(p, SONG, step).flatMap((e) => (e.kind === 'note' ? [e.pitch] : [])).sort((a, b) => a - b)

describe('eventsAtStep con arpeggio', () => {
  it("senza arpeggio l'accordo parte intero allo step 0 e niente dopo", () => {
    const { project } = fixture()
    expect(pitchesAt(project, 0)).toEqual([60, 64, 67])
    expect(pitchesAt(project, 1)).toEqual([])
  })
  it('con arpeggio spento si comporta come senza', () => {
    expect(pitchesAt(fixture({ on: false }).project, 0)).toEqual([60, 64, 67])
  })
  it('con arpeggio acceso parte una nota per step', () => {
    const { project } = fixture({ on: true })
    expect([0, 1, 2, 3, 4].map((s) => pitchesAt(project, s))).toEqual([[60], [64], [67], [60], [64]])
  })
  it('gli eventi hanno durata frazionaria (rate 1, gate 0.7)', () => {
    const [e] = eventsAtStep(fixture({ on: true }).project, SONG, 0)
    expect(e).toMatchObject({ kind: 'note', durationSteps: 0.7 })
  })
  it("l'ultima nota dell'arpeggio cade nell'ultimo step della battuta", () => {
    const { project } = fixture({ on: true })
    expect(pitchesAt(project, 15)).toHaveLength(1)
    expect(pitchesAt(project, 16)).toEqual([])
  })
  it("l'arpeggio di una traccia non tocca un'altra traccia", () => {
    const a = fixture({ on: true })
    const t2 = addTrack(a.project, 'synth')
    const id2 = t2.trackId ?? ''
    const pid2 = patternsOfTrack(t2.project, id2)[0].id
    let p = addNote(t2.project, pid2, { pitch: 50, start: 0, duration: 16, velocity: 1 }).project
    p = addNote(p, pid2, { pitch: 55, start: 0, duration: 16, velocity: 1 }).project
    p = addClip(p, id2, pid2, 0).project
    expect(pitchesAt(p, 1)).toEqual([64])
    expect(pitchesAt(p, 0)).toEqual([50, 55, 60])
  })
})

describe('sustainedNotesAt con arpeggio', () => {
  const sustained = (p: Project, step: number) =>
    sustainedNotesAt(p, SONG, step).flatMap((e) => (e.kind === 'note' ? [e.pitch] : []))
  it("senza arpeggio recupera tutto l'accordo", () => {
    expect(sustained(fixture().project, 5).sort()).toEqual([60, 64, 67])
  })
  it('con arpeggio a passo 1 e gate 1 a metà passo non si recupera nulla di nuovo', () => {
    expect(sustained(fixture({ on: true, gate: 1 }).project, 4)).toEqual([])
  })
  it('con arpeggio recupera solo la nota in corso, per il tempo che resta', () => {
    const e = sustainedNotesAt(fixture({ on: true, rate: 4, gate: 1 }).project, SONG, 5)
    expect(e).toHaveLength(1)
    expect(e[0]).toMatchObject({ pitch: 64, durationSteps: 3 })
  })
})
