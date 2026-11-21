import { beforeEach, describe, expect, it } from 'vitest'
import { createEmptyProject } from '../../project/factory'
import { emptyHistory } from '../history'
import { useProjectStore } from '../projectStore'
import { applyGenreSwing } from './rhythmActions'

const initial = useProjectStore.getState()
const s = () => useProjectStore.getState()

beforeEach(() => {
  useProjectStore.setState({ ...initial, project: createEmptyProject(), history: emptyHistory() }, true)
})

describe('applyGenreSwing', () => {
  it('hip-hop mette swing 0,3 sugli ottavi', () => {
    applyGenreSwing('hiphop')
    expect(s().project.swing).toEqual({ amount: 0.3, grid: 8 })
  })
  it('house mette swing sui sedicesimi', () => {
    applyGenreSwing('house')
    expect(s().project.swing).toEqual({ amount: 0.2, grid: 16 })
  })
  it('un genere senza swing (techno) non cambia nulla', () => {
    const before = s().project.swing
    applyGenreSwing('techno')
    expect(s().project.swing).toEqual(before)
    expect(s().history.past).toHaveLength(0)
  })
  it('un genere sconosciuto non cambia nulla', () => {
    applyGenreSwing('xyz')
    expect(s().history.past).toHaveLength(0)
  })
  it('si annulla', () => {
    applyGenreSwing('lofi')
    s().undo()
    expect(s().project.swing).toEqual({ amount: 0, grid: 8 })
  })
})
