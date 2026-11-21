import { beforeEach, describe, expect, it } from 'vitest'
import { createEmptyProject } from '../../project/factory'
import { emptyHistory } from '../history'
import { useProjectStore } from '../projectStore'
import { changeSwing } from './projectActions'

const initial = useProjectStore.getState()
const s = () => useProjectStore.getState()

beforeEach(() => {
  useProjectStore.setState({ ...initial, project: createEmptyProject(), history: emptyHistory() }, true)
})

describe('changeSwing', () => {
  it('cambia lo swing del progetto', () => {
    changeSwing({ amount: 0.4, grid: 16 })
    expect(s().project.swing).toEqual({ amount: 0.4, grid: 16 })
  })
  it('più modifiche consecutive si uniscono in un solo annulla', () => {
    changeSwing({ amount: 0.1 })
    changeSwing({ amount: 0.2 })
    changeSwing({ amount: 0.3 })
    expect(s().history.mergeKey).toBe('swing')
    expect(s().history.past).toHaveLength(1)
    s().undo()
    expect(s().project.swing).toEqual({ amount: 0, grid: 8 })
  })
  it('il cambio di 1/8 o 1/16 è un passo di annulla a sé', () => {
    changeSwing({ amount: 0.4 })
    changeSwing({ grid: 16 })
    s().undo()
    expect(s().project.swing).toEqual({ amount: 0.4, grid: 8 })
  })
  it("un aggiornamento parziale tiene l'altro campo", () => {
    changeSwing({ grid: 16 })
    changeSwing({ amount: 0.5 })
    expect(s().project.swing).toEqual({ amount: 0.5, grid: 16 })
  })
  it("ripeti rimette l'ultimo valore", () => {
    changeSwing({ amount: 0.7 })
    s().undo()
    s().redo()
    expect(s().project.swing.amount).toBe(0.7)
  })
})
