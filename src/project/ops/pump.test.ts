import { describe, expect, it } from 'vitest'
import { DEFAULT_PUMP } from '../../music/pump'
import { parseProject, serializeProject } from '../../io/projectFile'
import { createEmptyProject } from '../factory'
import type { Project } from '../types'
import { findTrack } from './helpers'
import { forgetPumpSource, updatePump } from './pump'
import { addTrack, removeTrack } from './tracks'

function fixture() {
  let project: Project = createEmptyProject()
  const ids: Record<string, string> = {}
  for (const [name, kind] of [['drums', 'drums'], ['bass', 'synth'], ['lead', 'synth']] as const) {
    const r = addTrack(project, kind)
    project = r.project
    ids[name] = r.trackId ?? ''
  }
  return { project, ...ids } as { project: Project; drums: string; bass: string; lead: string }
}
const pumpOf = (p: Project, id: string) => findTrack(p, id)?.pump

describe('updatePump', () => {
  it('senza pompa parte dai valori predefiniti', () => {
    const f = fixture()
    expect(pumpOf(updatePump(f.project, f.bass, { on: true }), f.bass)).toEqual({ ...DEFAULT_PUMP, on: true })
  })
  it('cambia solo i campi indicati e conserva gli altri', () => {
    const f = fixture()
    const p1 = updatePump(f.project, f.bass, { on: true, depth: 12 })
    const p2 = updatePump(p1, f.bass, { release: 0.4 })
    expect(pumpOf(p2, f.bass)).toEqual({ ...DEFAULT_PUMP, on: true, depth: 12, release: 0.4 })
  })
  it('accetta i valori ai bordi', () => {
    const f = fixture()
    const p = updatePump(f.project, f.bass, { depth: 30, attack: 0.001, release: 1 })
    expect(pumpOf(p, f.bass)).toMatchObject({ depth: 30, attack: 0.001, release: 1 })
  })
  it('valori non validi vengono ignorati e il progetto resta lo stesso', () => {
    const f = fixture()
    for (const c of [{ depth: 31 }, { depth: -1 }, { attack: 0 }, { release: 2 }, { depth: NaN }, { release: Infinity }]) {
      expect(updatePump(f.project, f.bass, c)).toBe(f.project)
    }
  })
  it('una modifica con un campo valido e uno non valido non applica nulla', () => {
    const f = fixture()
    expect(updatePump(f.project, f.bass, { on: true, depth: 99 })).toBe(f.project)
  })
  it('la batteria non cambia', () => {
    const f = fixture()
    expect(updatePump(f.project, f.drums, { on: true })).toBe(f.project)
  })
  it('una traccia non può comandare sé stessa', () => {
    const f = fixture()
    expect(updatePump(f.project, f.bass, { source: f.bass })).toBe(f.project)
  })
  it('una sorgente inesistente viene rifiutata', () => {
    const f = fixture()
    expect(updatePump(f.project, f.bass, { source: 'manca' })).toBe(f.project)
  })
  it('una sorgente esistente (batteria o strumento) viene accettata', () => {
    const f = fixture()
    expect(pumpOf(updatePump(f.project, f.bass, { source: f.drums }), f.bass)?.source).toBe(f.drums)
    expect(pumpOf(updatePump(f.project, f.bass, { source: f.lead }), f.bass)?.source).toBe(f.lead)
  })
  it('si può tornare a "tutte le casse" con source null', () => {
    const f = fixture()
    const p = updatePump(updatePump(f.project, f.bass, { source: f.drums }), f.bass, { source: null })
    expect(pumpOf(p, f.bass)?.source).toBeNull()
  })
  it('traccia sconosciuta: nessun cambiamento', () => {
    const f = fixture()
    expect(updatePump(f.project, 'manca', { on: true })).toBe(f.project)
  })
  it('non muta il progetto di partenza', () => {
    const f = fixture()
    const before = JSON.stringify(f.project)
    updatePump(f.project, f.bass, { on: true, source: f.drums })
    expect(JSON.stringify(f.project)).toBe(before)
  })
  it('una pompa accesa si salva e si riapre identica', () => {
    const f = fixture()
    const p = updatePump(updatePump(f.project, f.bass, { on: true, depth: 9 }), f.bass, { source: f.drums })
    expect(parseProject(serializeProject(p))).toEqual({ ok: true, project: p })
  })
})

describe('forgetPumpSource e removeTrack', () => {
  const withSource = () => {
    const f = fixture()
    const project = updatePump(updatePump(f.project, f.bass, { on: true }), f.bass, { source: f.lead })
    return { ...f, project }
  }
  it('forgetPumpSource rimette a null le pompe che ascoltavano la traccia tolta', () => {
    const f = withSource()
    expect(pumpOf(forgetPumpSource(f.project, f.lead), f.bass)).toMatchObject({ on: true, source: null })
  })
  it('lascia stare le pompe con altra sorgente o su tutte le casse', () => {
    const f = withSource()
    const other = forgetPumpSource(f.project, f.drums)
    expect(other).toBe(f.project)
  })
  it('senza pompe restituisce lo stesso progetto', () => {
    const f = fixture()
    expect(forgetPumpSource(f.project, f.lead)).toBe(f.project)
  })
  it('removeTrack toglie la traccia e azzera la sorgente delle pompe che la usavano', () => {
    const f = withSource()
    const p = removeTrack(f.project, f.lead)
    expect(findTrack(p, f.lead)).toBeUndefined()
    expect(pumpOf(p, f.bass)).toMatchObject({ on: true, source: null })
  })
  it('removeTrack di un\'altra traccia non tocca la sorgente', () => {
    const f = withSource()
    expect(pumpOf(removeTrack(f.project, f.drums), f.bass)?.source).toBe(f.lead)
  })
})
