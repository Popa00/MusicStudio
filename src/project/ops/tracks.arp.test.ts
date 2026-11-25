import { beforeEach, describe, expect, it } from 'vitest'
import { parseProject, serializeProject } from '../../io/projectFile'
import { DEFAULT_ARP } from '../../music/arpeggio'
import { emptyHistory } from '../../state/history'
import { setArp } from '../../state/actions/trackActions'
import { useProjectStore } from '../../state/projectStore'
import { createEmptyProject } from '../factory'
import { arpSchema } from '../schema/track'
import type { Project } from '../types'
import { findTrack } from './helpers'
import { addTrack, updateArp } from './tracks'

function synthProject() {
  const r = addTrack(createEmptyProject(), 'synth')
  return { project: r.project, id: r.trackId ?? '' }
}
const arpOf = (p: Project, id: string) => {
  const t = findTrack(p, id)
  return t?.kind === 'synth' ? t.arp : undefined
}

describe('updateArp', () => {
  it('una traccia nuova non ha arpeggio', () => {
    const { project, id } = synthProject()
    expect(arpOf(project, id)).toBeUndefined()
  })
  it('parte dai valori predefiniti e applica le modifiche', () => {
    const { project, id } = synthProject()
    expect(arpOf(updateArp(project, id, { on: true, mode: 'down' }), id)).toEqual({ ...DEFAULT_ARP, on: true, mode: 'down' })
  })
  it('le modifiche successive si sommano alle precedenti', () => {
    const { project, id } = synthProject()
    const p = updateArp(updateArp(project, id, { on: true, rate: 2 }), id, { octaves: 3 })
    expect(arpOf(p, id)).toMatchObject({ on: true, rate: 2, octaves: 3 })
  })
  it('ignora valori fuori range lasciando il progetto invariato', () => {
    const { project, id } = synthProject()
    const on = updateArp(project, id, { on: true })
    for (const bad of [{ octaves: 4 }, { octaves: 0 }, { octaves: 1.5 }, { gate: 0 }, { gate: 1.1 }, { gate: NaN }, { gate: Infinity }, { rate: 3 as 1 }, { mode: 'x' as 'up' }]) {
      expect(updateArp(on, id, bad)).toBe(on)
    }
  })
  it('accetta i valori ai bordi', () => {
    const { project, id } = synthProject()
    expect(arpOf(updateArp(project, id, { octaves: 3, gate: 0.1, rate: 4 }), id)).toMatchObject({ octaves: 3, gate: 0.1, rate: 4 })
    expect(arpOf(updateArp(project, id, { octaves: 1, gate: 1, rate: 1 }), id)).toMatchObject({ octaves: 1, gate: 1, rate: 1 })
  })
  it('una modifica non valida su traccia senza arpeggio non ne crea uno', () => {
    const { project, id } = synthProject()
    expect(arpOf(updateArp(project, id, { gate: 5 }), id)).toBeUndefined()
  })
  it('non muta il progetto di partenza', () => {
    const { project, id } = synthProject()
    const before = JSON.stringify(project)
    updateArp(project, id, { on: true })
    expect(JSON.stringify(project)).toBe(before)
  })
  it('batteria e traccia inesistente restano invariate', () => {
    const d = addTrack(createEmptyProject(), 'drums')
    expect(updateArp(d.project, d.trackId ?? '', { on: true })).toEqual(d.project)
    expect(updateArp(d.project, 'nope', { on: true })).toBe(d.project)
  })
})

describe('arpSchema e file di progetto', () => {
  it('rifiuta campi mancanti e tipi sbagliati', () => {
    expect(arpSchema.safeParse({ on: true }).success).toBe(false)
    expect(arpSchema.safeParse({ ...DEFAULT_ARP, on: 'si' }).success).toBe(false)
  })
  it('un progetto senza arpeggio (vecchi file) si apre ancora', () => {
    const { project } = synthProject()
    const r = parseProject(serializeProject(project))
    expect(r.ok).toBe(true)
  })
  it('salva e riapre un arpeggio identico', () => {
    const { project, id } = synthProject()
    const p = updateArp(project, id, { on: true, mode: 'upDown', rate: 4, octaves: 2, gate: 0.35 })
    const r = parseProject(serializeProject(p))
    expect(r.ok && arpOf(r.project, id)).toEqual(arpOf(p, id))
  })
  it('rifiuta un file con arpeggio fuori range', () => {
    const { project, id } = synthProject()
    const p = updateArp(project, id, { on: true })
    const text = serializeProject(p).replace('"octaves":1', '"octaves":99')
    expect(parseProject(text).ok).toBe(false)
  })
})

describe('setArp (azione)', () => {
  const initial = useProjectStore.getState()
  let id = ''
  beforeEach(() => {
    const s = synthProject()
    id = s.id
    useProjectStore.setState({ ...initial, project: s.project, history: emptyHistory() }, true)
  })
  const state = () => useProjectStore.getState()

  it("cambia l'arpeggio nel progetto", () => {
    setArp(id, { on: true })
    expect(arpOf(state().project, id)?.on).toBe(true)
  })
  it('è annullabile e ripristinabile', () => {
    setArp(id, { on: true })
    state().undo()
    expect(arpOf(state().project, id)).toBeUndefined()
    state().redo()
    expect(arpOf(state().project, id)?.on).toBe(true)
  })
  it('più modifiche del gate sono un solo passo di annulla', () => {
    setArp(id, { on: true })
    setArp(id, { gate: 0.5 })
    setArp(id, { gate: 0.6 })
    setArp(id, { gate: 0.8 })
    state().undo()
    expect(arpOf(state().project, id)).toMatchObject({ on: true, gate: DEFAULT_ARP.gate })
  })
  it('le altre modifiche sono un passo ciascuna', () => {
    setArp(id, { on: true })
    setArp(id, { mode: 'down' })
    setArp(id, { rate: 2 })
    state().undo()
    expect(arpOf(state().project, id)).toMatchObject({ mode: 'down', rate: 1 })
  })
  it('un valore non valido non crea un passo di annulla inutile', () => {
    setArp(id, { on: true })
    const past = state().history.past.length
    setArp(id, { octaves: 9 })
    expect(state().history.past.length).toBe(past)
  })
})
