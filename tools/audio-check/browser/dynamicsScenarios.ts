import { DEFAULT_PUMP, PUMP_PRESETS } from '../../../src/music/pump'
import { DEFAULT_NOTE_VELOCITY } from '../../../src/music/velocity'
import { COMPRESSOR_PRESETS } from '../../../src/project/compressorPresets'
import { createEffectSettings } from '../../../src/project/effectDefaults'
import { TemplateBuilder } from '../../../src/project/templates/build'
import type { Project } from '../../../src/project/types'
import type { Scenario } from './scenarios'

const CHORD = [60, 64, 67]

/** Accordo di Piano elettrico per 2 battute, senza compressore o con un suo preset. */
function compressedChord(preset: string | null): Project {
  const b = new TemplateBuilder('prova', 120)
  const track = b.synth('Strumento', 'Piano elettrico')
  const settings = COMPRESSOR_PRESETS.find((p) => p.name === preset)?.settings
  const effects = settings ? [{ ...createEffectSettings('compressor'), ...settings }] : []
  b.project = { ...b.project, tracks: b.project.tracks.map((t) => ({ ...t, effects })) }
  b.place(b.notePattern(track, 'accordo', CHORD.map((p) => [p, 0, 8, DEFAULT_NOTE_VELOCITY])), 0, 1)
  return b.project
}

/** Cassa a ogni battito + pad tenuto per 2 battute, con la pompa "House" sul pad (o spenta). */
function pumpedPad(pump: boolean): Project {
  const b = new TemplateBuilder('prova', 124)
  const drums = b.drums('Batteria')
  const pad = b.synth('Accordi', 'Pad atmosferico')
  const house = PUMP_PRESETS[0].settings
  b.project = { ...b.project, tracks: b.project.tracks.map((t) => (t.id === pad.id ? { ...t, pump: { ...DEFAULT_PUMP, ...house, on: pump } } : t)) }
  b.place(b.drumPattern(drums, 'cassa', { kick: [0, 4, 8, 12] }), 0, 1)
  b.place(b.notePattern(pad, 'pad', CHORD.map((p) => [p, 0, 32, DEFAULT_NOTE_VELOCITY]), 2), 0)
  return b.project
}

export const DYNAMICS_SCENARIOS: Scenario[] = [
  ...[null, ...COMPRESSOR_PRESETS.map((p) => p.name)].map((preset) => ({
    name: `effetto-compressore-${preset ? preset.toLowerCase().replace(/\s+/g, '-') : 'spento'}`, category: 'effetti' as const,
    description: `Preset "Piano elettrico", accordo ripetuto, ${preset ? `compressore "${preset}"` : 'senza compressore'}`,
    expect: { mix: true }, build: () => compressedChord(preset),
  })),
  ...[false, true].map((on) => ({
    name: `pompa-pad-${on ? 'accesa' : 'spenta'}`, category: 'effetti' as const,
    description: `Cassa a ogni battito + "Pad atmosferico", pompa "House" ${on ? 'accesa' : 'spenta'}`,
    expect: { mix: true }, build: () => pumpedPad(on),
  })),
]
