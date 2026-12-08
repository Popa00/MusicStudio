import { describe, expect, it } from 'vitest'
import { createEmptyProject, createTrack, defaultPercussionSound } from '../project/factory'
import type { Project, Track } from '../project/types'
import type { DrumVoiceId } from './drumPattern'
import { DEFAULT_PUMP, pumpedBy, type PumpSettings } from './pump'
import type { TriggerEvent } from './schedule'

const pumpOn = (source: string | null = null): PumpSettings => ({ ...DEFAULT_PUMP, on: true, source })
const withPump = (t: Track, pump?: PumpSettings): Track => ({ ...t, pump })
const projectOf = (...tracks: Track[]): Project => ({ ...createEmptyProject(), tracks })
const drum = (trackId: string, voice: DrumVoiceId): TriggerEvent => ({ kind: 'drum', trackId, voice, velocity: 1 })
const note = (trackId: string): TriggerEvent => ({ kind: 'note', trackId, pitch: 60, durationSteps: 1, velocity: 1 })
const percussion = (id: string, voice: DrumVoiceId): Track => ({ ...createTrack('percussion', id), kind: 'percussion', id, sound: defaultPercussionSound(voice) })
const named = (kind: 'drums' | 'synth', id: string): Track => ({ ...createTrack(kind, id), id })
const ids = (r: ReturnType<typeof pumpedBy>) => r.map((x) => x.trackId)

describe('pumpedBy: sorgente "tutte le casse" (source null)', () => {
  const drums = named('drums', 'drums')
  const bass = withPump(named('synth', 'bass'), pumpOn())

  it('la cassa della batteria fa pompare la traccia', () => {
    expect(ids(pumpedBy(projectOf(drums, bass), drum('drums', 'kick')))).toEqual(['bass'])
  })
  it('anche la cassa 808 della batteria', () => {
    expect(ids(pumpedBy(projectOf(drums, bass), drum('drums', 'kick808')))).toEqual(['bass'])
  })
  it('il charleston e gli altri colpi non fanno pompare', () => {
    for (const v of ['hihatClosed', 'hihatOpen', 'snare', 'clap'] as DrumVoiceId[]) {
      expect(pumpedBy(projectOf(drums, bass), drum('drums', v))).toEqual([])
    }
  })
  it('restituisce le impostazioni della pompa della traccia', () => {
    expect(pumpedBy(projectOf(drums, bass), drum('drums', 'kick'))[0].pump).toEqual(pumpOn())
  })
  it('una traccia percussione con voce kick fa pompare con qualsiasi nota', () => {
    const k = percussion('k', 'kick')
    expect(ids(pumpedBy(projectOf(k, bass), note('k')))).toEqual(['bass'])
    const k8 = percussion('k8', 'kick808')
    expect(ids(pumpedBy(projectOf(k8, bass), note('k8')))).toEqual(['bass'])
  })
  it('una percussione con altra voce (charleston, rullante) non fa pompare', () => {
    for (const voice of ['hihatClosed', 'snare'] as DrumVoiceId[]) {
      expect(pumpedBy(projectOf(percussion('p', voice), bass), note('p'))).toEqual([])
    }
  })
  it('una traccia strumento non fa pompare con source null', () => {
    expect(pumpedBy(projectOf(named('synth', 'lead'), bass), note('lead'))).toEqual([])
  })
  it('più tracce con la pompa accesa pompano insieme, ognuna con le sue impostazioni', () => {
    const pad = withPump(named('synth', 'pad'), { ...pumpOn(), depth: 3 })
    const r = pumpedBy(projectOf(drums, bass, pad), drum('drums', 'kick'))
    expect(ids(r)).toEqual(['bass', 'pad'])
    expect(r[1].pump.depth).toBe(3)
  })
})

describe('pumpedBy: sorgente esplicita', () => {
  const target = (source: string | null) => withPump(named('synth', 'bass'), pumpOn(source))

  it('solo la traccia indicata fa pompare, le altre no', () => {
    const p = projectOf(named('drums', 'd'), named('synth', 'lead'), named('synth', 'arp'), target('lead'))
    expect(ids(pumpedBy(p, note('lead')))).toEqual(['bass'])
    expect(pumpedBy(p, note('arp'))).toEqual([])
    expect(pumpedBy(p, drum('d', 'kick'))).toEqual([])
  })
  it('una batteria indicata fa pompare solo con le casse', () => {
    const p = projectOf(named('drums', 'd'), target('d'))
    expect(ids(pumpedBy(p, drum('d', 'kick')))).toEqual(['bass'])
    expect(ids(pumpedBy(p, drum('d', 'kick808')))).toEqual(['bass'])
    expect(pumpedBy(p, drum('d', 'hihatClosed'))).toEqual([])
  })
  it('una percussione indicata fa pompare con qualsiasi voce', () => {
    const p = projectOf(percussion('p', 'hihatClosed'), target('p'))
    expect(ids(pumpedBy(p, note('p')))).toEqual(['bass'])
  })
  it('uno strumento indicato fa pompare con qualsiasi nota', () => {
    const p = projectOf(named('synth', 'lead'), target('lead'))
    expect(ids(pumpedBy(p, note('lead')))).toEqual(['bass'])
  })
  it('una sorgente cancellata non fa pompare nessuno', () => {
    const p = projectOf(named('drums', 'd'), target('cancellata'))
    expect(pumpedBy(p, drum('d', 'kick'))).toEqual([])
  })
})

describe('pumpedBy: casi che non pompano', () => {
  it('pompa spenta: nessun effetto', () => {
    const off = withPump(named('synth', 'bass'), { ...pumpOn(), on: false })
    expect(pumpedBy(projectOf(named('drums', 'd'), off), drum('d', 'kick'))).toEqual([])
  })
  it('traccia senza pompa (file vecchio): nessun effetto', () => {
    expect(pumpedBy(projectOf(named('drums', 'd'), named('synth', 'bass')), drum('d', 'kick'))).toEqual([])
  })
  it('una traccia non pompa mai sé stessa', () => {
    const k = withPump(percussion('k', 'kick'), pumpOn())
    expect(pumpedBy(projectOf(k), note('k'))).toEqual([])
    const self = withPump(percussion('k', 'kick'), pumpOn('k'))
    expect(pumpedBy(projectOf(self), note('k'))).toEqual([])
  })
  it('la batteria non pompa mai, nemmeno con la pompa accesa nei dati', () => {
    const d2 = withPump(named('drums', 'd2'), pumpOn())
    expect(pumpedBy(projectOf(named('drums', 'd'), d2), drum('d', 'kick'))).toEqual([])
  })
  it('evento di una traccia inesistente: nessun effetto', () => {
    const bass = withPump(named('synth', 'bass'), pumpOn())
    expect(pumpedBy(projectOf(bass), drum('manca', 'kick'))).toEqual([])
  })
  it('progetto senza tracce: nessun effetto', () => {
    expect(pumpedBy(createEmptyProject(), drum('d', 'kick'))).toEqual([])
  })
})
