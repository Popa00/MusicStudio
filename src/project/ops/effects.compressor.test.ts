import { describe, expect, it } from 'vitest'
import { parseProject, serializeProject } from '../../io/projectFile'
import { createEmptyProject } from '../factory'
import type { EffectSettings, Project } from '../types'
import { addEffect, updateEffect } from './effects'
import { findTrack } from './helpers'
import { addTrack } from './tracks'

type Compressor = Extract<EffectSettings, { type: 'compressor' }>

function fixture() {
  const a = addTrack(createEmptyProject(), 'synth')
  const trackId = a.trackId ?? ''
  const project = addEffect(a.project, trackId, 'compressor')
  const compressor = () => (findTrack(project, trackId)?.effects[0]) as Compressor
  return { project, trackId, effect: compressor() }
}
const effectOf = (p: Project, trackId: string) => findTrack(p, trackId)?.effects[0] as Compressor

describe('compressore: addEffect e updateEffect', () => {
  it('addEffect aggiunge un compressore con i valori del primo preset', () => {
    const f = fixture()
    expect(f.effect).toMatchObject({ type: 'compressor', enabled: true, threshold: -18, ratio: 3 })
  })
  it('applica valori validi senza toccare id e tipo', () => {
    const f = fixture()
    const p = updateEffect(f.project, f.trackId, f.effect.id, { ratio: 8, makeup: 6 })
    expect(effectOf(p, f.trackId)).toMatchObject({ id: f.effect.id, type: 'compressor', ratio: 8, makeup: 6, threshold: -18 })
  })
  it('accetta i valori ai bordi', () => {
    const f = fixture()
    const p = updateEffect(f.project, f.trackId, f.effect.id, { threshold: -60, ratio: 20, knee: 40, makeup: 24 })
    expect(effectOf(p, f.trackId)).toMatchObject({ threshold: -60, ratio: 20, knee: 40, makeup: 24 })
  })
  it('rifiuta valori fuori range, NaN e Infinity: il progetto resta lo stesso', () => {
    const f = fixture()
    const cases = [{ threshold: 1 }, { ratio: 0.5 }, { ratio: 21 }, { attack: 0 }, { release: NaN }, { knee: -1 }, { makeup: Infinity }]
    for (const c of cases) {
      expect(updateEffect(f.project, f.trackId, f.effect.id, c as Partial<EffectSettings>)).toBe(f.project)
    }
  })
  it('si può spegnere con enabled: false', () => {
    const f = fixture()
    const p = updateEffect(f.project, f.trackId, f.effect.id, { enabled: false })
    expect(effectOf(p, f.trackId).enabled).toBe(false)
  })
  it('non muta il progetto di partenza', () => {
    const f = fixture()
    const before = JSON.stringify(f.project)
    updateEffect(f.project, f.trackId, f.effect.id, { ratio: 10 })
    expect(JSON.stringify(f.project)).toBe(before)
  })
})

describe('compressore: salvataggio e file vecchi', () => {
  it('salva e riapre un progetto con compressore identico', () => {
    const f = fixture()
    expect(parseProject(serializeProject(f.project))).toEqual({ ok: true, project: f.project })
  })
  it('un file con un compressore fuori range viene rifiutato', () => {
    const f = fixture()
    const data = JSON.parse(serializeProject(f.project))
    data.tracks[0].effects[0].ratio = 99
    const result = parseProject(JSON.stringify(data))
    expect(result.ok).toBe(false)
  })
  it('un file vecchio senza compressore né pompa si apre ancora', () => {
    const a = addTrack(createEmptyProject(), 'synth')
    const data = JSON.parse(serializeProject(addEffect(a.project, a.trackId ?? '', 'reverb')))
    expect(data.tracks[0].pump).toBeUndefined()
    const result = parseProject(JSON.stringify(data))
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.project.tracks[0].pump).toBeUndefined()
  })
})
