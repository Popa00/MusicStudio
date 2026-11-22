import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../../project/factory'
import { findPattern, patternsOfTrack } from '../../project/ops/helpers'
import { addTrack } from '../../project/ops/tracks'
import type { Note } from '../../project/types'
import { emptyHistory } from '../history'
import { useProjectStore } from '../projectStore'
import { useUiStore } from '../uiStore'
import { applyProgression, stampChord, toggleChordSeventh, toggleChordStamp } from './chordActions'

const preview = vi.hoisted(() => vi.fn())
vi.mock('../../audio/live', () => ({ previewNote: preview }))

const projectInitial = useProjectStore.getState()
const uiInitial = useUiStore.getState()
const s = () => useProjectStore.getState()
const ui = () => useUiStore.getState()

function setup(): { trackId: string; patternId: string } {
  const t = addTrack(createEmptyProject(), 'synth')
  const trackId = t.trackId ?? ''
  useProjectStore.setState({ ...projectInitial, project: t.project, history: emptyHistory() }, true)
  useUiStore.setState({ ...uiInitial }, true)
  return { trackId, patternId: patternsOfTrack(t.project, trackId)[0].id }
}
const notesOf = (id: string): Note[] => {
  const p = findPattern(s().project, id)
  return p?.kind === 'notes' ? p.notes : []
}

beforeEach(() => preview.mockClear())

describe('toggleChordStamp', () => {
  it('sceglie l\'accordo e lo fa sentire', () => {
    const { trackId } = setup()
    toggleChordStamp(trackId, 0)
    expect(ui().chordStamp).toBe(0)
    expect(preview.mock.calls.map((c) => c[1])).toEqual([60, 64, 67])
  })
  it('un secondo clic sullo stesso accordo lo toglie senza suonare', () => {
    const { trackId } = setup()
    toggleChordStamp(trackId, 4)
    preview.mockClear()
    toggleChordStamp(trackId, 4)
    expect(ui().chordStamp).toBeNull()
    expect(preview).not.toHaveBeenCalled()
  })
  it('un altro accordo sostituisce il precedente', () => {
    const { trackId } = setup()
    toggleChordStamp(trackId, 0)
    toggleChordStamp(trackId, 3)
    expect(ui().chordStamp).toBe(3)
  })
})

describe('stampChord', () => {
  it('senza accordo scelto non fa nulla', () => {
    const { trackId, patternId } = setup()
    stampChord(trackId, patternId, 0, 60)
    expect(notesOf(patternId)).toEqual([])
    expect(s().history.past).toHaveLength(0)
  })
  it('mette le note dell\'accordo e le seleziona', () => {
    const { trackId, patternId } = setup()
    ui().set({ chordStamp: 0 })
    stampChord(trackId, patternId, 0, 60)
    const notes = notesOf(patternId)
    expect(notes.map((n) => n.pitch)).toEqual([60, 64, 67])
    expect(ui().selectedNoteIds).toEqual(notes.map((n) => n.id))
    expect(notes.every((n) => n.start === 0 && n.duration === 16)).toBe(true)
  })
  it('durata: mezza battuta e un battito', () => {
    const { trackId, patternId } = setup()
    ui().set({ chordStamp: 0, chordLength: 'half' })
    stampChord(trackId, patternId, 0, 60)
    expect(notesOf(patternId)[0].duration).toBe(8)
    ui().set({ chordLength: 'beat' })
    stampChord(trackId, patternId, 8, 60)
    expect(notesOf(patternId).at(-1)?.duration).toBe(4)
  })
  it('la durata è limitata alla fine del pattern', () => {
    const { trackId, patternId } = setup()
    ui().set({ chordStamp: 0, chordLength: 'bar' })
    stampChord(trackId, patternId, 10, 60)
    expect(notesOf(patternId).every((n) => n.duration === 6)).toBe(true)
  })
  it('con le "settime" accese aggiunge una quarta nota', () => {
    const { trackId, patternId } = setup()
    ui().set({ chordStamp: 4, chordSeventh: true })
    stampChord(trackId, patternId, 0, 60)
    expect(notesOf(patternId)).toHaveLength(4)
  })
})

describe('applyProgression', () => {
  it('scrive il giro, con un solo annulla, e svuota la selezione', () => {
    const { trackId, patternId } = setup()
    ui().set({ selectedNoteIds: ['x'] })
    applyProgression(trackId, patternId, 'pop')
    expect(findPattern(s().project, patternId)?.lengthBars).toBe(4)
    expect(notesOf(patternId)).toHaveLength(12)
    expect(ui().selectedNoteIds).toEqual([])
    expect(s().history.past).toHaveLength(1)
    s().undo()
    expect(notesOf(patternId)).toEqual([])
    expect(findPattern(s().project, patternId)?.lengthBars).toBe(1)
  })
  it('un giro sconosciuto non cambia nulla', () => {
    const { trackId, patternId } = setup()
    applyProgression(trackId, patternId, 'non-esiste')
    expect(s().history.past).toHaveLength(0)
    expect(notesOf(patternId)).toEqual([])
  })
})

describe('toggleChordSeventh', () => {
  it('accende la settima e fa sentire subito l\'accordo con 4 note', () => {
    const { trackId } = setup()
    toggleChordSeventh(trackId)
    expect(ui().chordSeventh).toBe(true)
    // Do maggiore senza accordo scelto: si sente il primo, Domaj7 (Do Mi Sol Si).
    expect(preview.mock.calls.map((c) => c[1])).toEqual([60, 64, 67, 71])
  })
  it("con un accordo scelto fa sentire quello, e un secondo clic torna all'accordo di 3 note", () => {
    const { trackId } = setup()
    ui().set({ chordStamp: 4 })
    toggleChordSeventh(trackId)
    preview.mockClear()
    toggleChordSeventh(trackId)
    expect(ui().chordSeventh).toBe(false)
    expect(preview.mock.calls).toHaveLength(3)
  })
})
