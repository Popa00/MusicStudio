import { createPattern, createTrack } from '../factory'
import { LIMITS } from '../limits'
import { DEFAULT_ARP, type ArpSettings } from '../../music/arpeggio'
import { arpSchema, synthSettingsSchema } from '../schema/track'
import type { MixerSettings, Project, SynthSettings, TrackKind } from '../types'
import { clampNumber, mapTrack, nextName } from './helpers'
import { forgetPumpSource } from './pump'

const DEFAULT_NAMES: Record<TrackKind, string> = { drums: 'Batteria', synth: 'Strumento', percussion: 'Percussione' }

/** Aggiunge una traccia con un primo pattern vuoto. */
export function addTrack(project: Project, kind: TrackKind): { project: Project; trackId: string | null } {
  if (project.tracks.length >= LIMITS.tracks || project.patterns.length >= LIMITS.patterns) {
    return { project, trackId: null }
  }
  const name = nextName(DEFAULT_NAMES[kind], project.tracks.map((t) => t.name))
  const track = createTrack(kind, name)
  const pattern = createPattern(track, 'Pattern 1', project.timeSignature)
  return {
    project: { ...project, tracks: [...project.tracks, track], patterns: [...project.patterns, pattern] },
    trackId: track.id,
  }
}

/** Elimina la traccia con i suoi pattern e i suoi blocchi (e le pompe che comandava tornano su "tutte le casse"). */
export function removeTrack(project: Project, trackId: string): Project {
  return forgetPumpSource(
    {
      ...project,
      tracks: project.tracks.filter((t) => t.id !== trackId),
      patterns: project.patterns.filter((p) => p.trackId !== trackId),
      clips: project.clips.filter((c) => c.trackId !== trackId),
    },
    trackId,
  )
}

export function renameTrack(project: Project, trackId: string, name: string): Project {
  return mapTrack(project, trackId, (t) => ({ ...t, name: name.slice(0, LIMITS.nameLength) }))
}

export function updateMixer(project: Project, trackId: string, changes: Partial<MixerSettings>): Project {
  return mapTrack(project, trackId, (t) => {
    const mixer = { ...t.mixer, ...changes }
    mixer.volumeDb = clampNumber(mixer.volumeDb, -60, 6)
    mixer.pan = clampNumber(mixer.pan, -1, 1)
    mixer.swing = Math.round(clampNumber(mixer.swing, 0, 1) * 100) / 100
    return { ...t, mixer }
  })
}

/** Cambia le impostazioni del sintetizzatore. Valori fuori range vengono ignorati. */
export function updateSynth(project: Project, trackId: string, changes: Partial<SynthSettings>): Project {
  return mapTrack(project, trackId, (t) => {
    if (t.kind !== 'synth') return t
    const parsed = synthSettingsSchema.safeParse({ ...t.synth, ...changes })
    return parsed.success ? { ...t, synth: parsed.data } : t
  })
}

/** Cambia l'arpeggio di uno strumento (se manca parte dai valori predefiniti). Valori fuori range vengono ignorati. */
export function updateArp(project: Project, trackId: string, changes: Partial<ArpSettings>): Project {
  return mapTrack(project, trackId, (t) => {
    if (t.kind !== 'synth') return t
    const parsed = arpSchema.safeParse({ ...DEFAULT_ARP, ...t.arp, ...changes })
    return parsed.success ? { ...t, arp: parsed.data } : t
  })
}
