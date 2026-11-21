import { describe, expect, it } from 'vitest'
import { DRUM_VOICES } from '../music/drumPattern'
import { electronicBeat } from '../project/templates/electronicBeat'
import type { Project } from '../project/types'
import { parseAnyVersion } from './migrate'
import { parseProject, serializeProject } from './projectFile'

type Json = Record<string, unknown>

function withoutSwing(project: Project, formatVersion: number): Json {
  const { swing: _swing, ...rest } = project
  return { ...rest, formatVersion } as Json
}

function toV1(project: Project): Json {
  const patterns = project.patterns.map((p) => {
    if (p.kind !== 'drums') return p
    const steps: Json = {}
    for (const v of DRUM_VOICES) steps[v] = p.steps[v].map((x) => x > 0)
    return { ...p, steps }
  })
  return { ...withoutSwing(project, 1), patterns }
}

describe('migrazione: swing', () => {
  const files: [string, Json][] = [
    ['v1', toV1(electronicBeat())],
    ['v2', withoutSwing(electronicBeat(), 2)],
    ['v3', withoutSwing(electronicBeat(), 3)],
  ]
  for (const [nome, data] of files) {
    it(`un file ${nome} senza swing si apre con swing {0, 8} e versione 4`, () => {
      const result = parseAnyVersion(data)
      if (!result.success) throw new Error(result.error.message)
      expect(result.data.swing).toEqual({ amount: 0, grid: 8 })
      expect(result.data.formatVersion).toBe(4)
    })
  }
  it('un file v4 senza swing è rifiutato', () => {
    expect(parseAnyVersion(withoutSwing(electronicBeat(), 4)).success).toBe(false)
    expect(parseProject(JSON.stringify(withoutSwing(electronicBeat(), 4))).ok).toBe(false)
  })
  it('swing con amount 1,5 è rifiutato', () => {
    const data = { ...electronicBeat(), swing: { amount: 1.5, grid: 8 } }
    expect(parseProject(JSON.stringify(data)).ok).toBe(false)
  })
  it('swing con amount negativo o grid 12 è rifiutato', () => {
    expect(parseProject(JSON.stringify({ ...electronicBeat(), swing: { amount: -0.1, grid: 8 } })).ok).toBe(false)
    expect(parseProject(JSON.stringify({ ...electronicBeat(), swing: { amount: 0.5, grid: 12 } })).ok).toBe(false)
  })
  it('un progetto con swing fa il giro salva e apri', () => {
    const project = { ...electronicBeat(), swing: { amount: 0.37, grid: 16 as const } }
    const result = parseProject(serializeProject(project))
    if (!result.ok) throw new Error(result.error)
    expect(result.project.swing).toEqual({ amount: 0.37, grid: 16 })
    expect(result.project).toEqual(project)
  })
})

describe('migrazione: swing delle tracce', () => {
  const withoutTrackSwing = (project: Project): Json => ({
    ...project,
    tracks: project.tracks.map((t) => {
      const { swing: _swing, ...mixer } = t.mixer
      return { ...t, mixer }
    }),
  })
  it('un file senza lo swing delle tracce si apre con 1 (segue lo swing del brano)', () => {
    const result = parseProject(JSON.stringify(withoutTrackSwing(electronicBeat())))
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.project.tracks.every((t) => t.mixer.swing === 1)).toBe(true)
  })
  it('rifiuta uno swing di traccia fuori da 0..1', () => {
    const project = electronicBeat()
    const bad = { ...project, tracks: project.tracks.map((t) => ({ ...t, mixer: { ...t.mixer, swing: 2 } })) }
    expect(parseProject(JSON.stringify(bad)).ok).toBe(false)
  })
})
