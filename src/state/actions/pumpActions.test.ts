import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_PUMP } from '../../music/pump'
import { createEmptyProject } from '../../project/factory'
import { addTrack } from '../../project/ops/tracks'
import { emptyHistory } from '../history'
import { useProjectStore } from '../projectStore'
import { deleteTrack, setPump } from './trackActions'

const initial = useProjectStore.getState()
const s = () => useProjectStore.getState()
let bass = ''
let lead = ''
const pumpOf = (id: string) => s().project.tracks.find((t) => t.id === id)?.pump

beforeEach(() => {
  const a = addTrack(createEmptyProject(), 'synth')
  const b = addTrack(a.project, 'synth')
  bass = a.trackId ?? ''
  lead = b.trackId ?? ''
  useProjectStore.setState({ ...initial, project: b.project, history: emptyHistory() }, true)
})

describe('setPump', () => {
  it('accende la pompa con i valori predefiniti', () => {
    setPump(bass, { on: true })
    expect(pumpOf(bass)).toEqual({ ...DEFAULT_PUMP, on: true })
  })
  it('annulla e ripeti', () => {
    setPump(bass, { on: true })
    s().undo()
    expect(pumpOf(bass)).toBeUndefined()
    s().redo()
    expect(pumpOf(bass)?.on).toBe(true)
  })
  it('molti movimenti dello stesso cursore sono un solo passo di annulla', () => {
    setPump(bass, { on: true })
    setPump(bass, { depth: 5 })
    setPump(bass, { depth: 7 })
    setPump(bass, { depth: 9 })
    expect(pumpOf(bass)?.depth).toBe(9)
    s().undo()
    expect(pumpOf(bass)?.on).toBe(true)
    expect(pumpOf(bass)?.depth).toBe(DEFAULT_PUMP.depth)
  })
  it('cursori diversi non si uniscono tra loro', () => {
    setPump(bass, { on: true })
    setPump(bass, { depth: 5 })
    setPump(bass, { release: 0.5 })
    s().undo()
    expect(pumpOf(bass)).toMatchObject({ depth: 5, release: DEFAULT_PUMP.release })
  })
  it('cursori di tracce diverse non si uniscono', () => {
    setPump(bass, { on: true })
    setPump(lead, { on: true })
    setPump(bass, { depth: 5 })
    setPump(lead, { depth: 6 })
    s().undo()
    expect(pumpOf(lead)?.depth).toBe(DEFAULT_PUMP.depth)
    expect(pumpOf(bass)?.depth).toBe(5)
  })
  it('interruttore e sorgente sono un passo ciascuno', () => {
    setPump(bass, { source: lead })
    setPump(bass, { on: true })
    setPump(bass, { on: false })
    expect(s().history.past).toHaveLength(3)
  })
  it('un valore non valido non aggiunge passi di annulla', () => {
    setPump(bass, { on: true })
    const steps = s().history.past.length
    setPump(bass, { depth: 99 })
    setPump(bass, { source: bass })
    expect(s().history.past).toHaveLength(steps)
  })
  it('deleteTrack azzera la sorgente delle pompe e annulla la riporta', () => {
    setPump(bass, { source: lead })
    deleteTrack(lead)
    expect(pumpOf(bass)?.source).toBeNull()
    s().undo()
    expect(pumpOf(bass)?.source).toBe(lead)
  })
})
