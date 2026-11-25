import { describe, expect, it } from 'vitest'
import { DEFAULT_ARP, type ArpSettings } from '../../music/arpeggio'
import { TemplateBuilder } from '../../project/templates/build'
import type { Project } from '../../project/types'
import { describeTracks, type Focus } from './tracksText'

const NO_FOCUS: Focus = { trackId: null, patternId: null }

function withArp(arp?: Partial<ArpSettings>): string {
  const b = new TemplateBuilder('t', 100)
  const synth = b.synth('Accordi', 'Piano elettrico')
  const project: Project = {
    ...b.project,
    tracks: b.project.tracks.map((t) => (t.id === synth.id && t.kind === 'synth' && arp ? { ...t, arp: { ...DEFAULT_ARP, ...arp } } : t)),
  }
  return describeTracks(project, NO_FOCUS).join('\n')
}

describe('describeTracks: arpeggio', () => {
  it('senza arpeggio non lo menziona', () => {
    expect(withArp()).not.toContain('ARPEGGIO')
  })
  it('con arpeggio spento non lo menziona', () => {
    expect(withArp({ on: false })).not.toContain('ARPEGGIO')
  })
  it('con arpeggio acceso lo descrive: modo, velocità e ottave', () => {
    expect(withArp({ on: true, mode: 'upDown', rate: 2, octaves: 2 })).toContain('ARPEGGIO acceso (su e giù, ottavi, 2 ottave)')
  })
  it('usa il singolare per una sola ottava', () => {
    expect(withArp({ on: true, mode: 'up', rate: 1, octaves: 1 })).toContain('(su, sedicesimi, 1 ottava)')
  })
  it('descrive tutti i modi e tutte le velocità', () => {
    expect(withArp({ on: true, mode: 'down', rate: 4 })).toContain('(giù, quarti,')
    expect(withArp({ on: true, mode: 'random' })).toContain('(a caso,')
  })
})
