import { describe, expect, it } from 'vitest'
import { DEFAULT_PUMP, type PumpSettings } from '../../music/pump'
import { TemplateBuilder } from '../../project/templates/build'
import type { Project } from '../../project/types'
import { describeTracks } from './tracksText'

const text = (p: Project) => describeTracks(p, { trackId: null, patternId: null }).join('\n')

/** Basso con la pompa data; `pump` riceve gli id di batteria e strumento per scegliere la sorgente. */
function fixture(pump?: (ids: { drums: string; lead: string }) => Partial<PumpSettings>) {
  const b = new TemplateBuilder('t', 100)
  const drums = b.drums('Cassa e piatti')
  const bass = b.synth('Basso', 'Piano elettrico')
  const lead = b.synth('Lead', 'Piano elettrico')
  const changes = pump?.({ drums: drums.id, lead: lead.id })
  return {
    ...b.project,
    tracks: b.project.tracks.map((t) => (t.id === bass.id && changes ? { ...t, pump: { ...DEFAULT_PUMP, on: true, ...changes } } : t)),
  } as Project
}

describe('describeTracks: pompa', () => {
  it('con la pompa accesa dice "POMPA (sidechain) accesa" e i dettagli', () => {
    expect(text(fixture(() => ({ depth: 10, release: 0.2 })))).toContain(
      'POMPA (sidechain) accesa: -10 dB a ogni colpo di cassa, rilascio 200 ms',
    )
  })
  it('con una batteria come sorgente nomina la cassa di quella batteria', () => {
    expect(text(fixture((ids) => ({ source: ids.drums })))).toContain('a ogni cassa di «Cassa e piatti»')
  })
  it('con uno strumento come sorgente nomina la nota di quello strumento', () => {
    expect(text(fixture((ids) => ({ source: ids.lead })))).toContain('a ogni nota di «Lead»')
  })
  it('senza pompa o con pompa spenta non la nomina', () => {
    expect(text(fixture())).not.toContain('POMPA')
    expect(text(fixture(() => ({ on: false })))).not.toContain('POMPA')
  })
  it('una sorgente che non esiste più ricade su "colpo di cassa"', () => {
    expect(text(fixture(() => ({ source: 'sparita' })))).toContain('a ogni colpo di cassa')
  })
  it('arrotonda il rilascio ai millisecondi', () => {
    expect(text(fixture(() => ({ release: 0.1234 })))).toContain('rilascio 123 ms')
  })
})
