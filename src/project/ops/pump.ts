import { DEFAULT_PUMP, type PumpSettings } from '../../music/pump'
import { pumpSchema } from '../schema/track'
import type { Project } from '../types'
import { mapTrack } from './helpers'

/**
 * Cambia la "pompa" di una traccia (se manca parte dai valori predefiniti). Valori fuori range
 * vengono ignorati; la batteria non pompa e una traccia non può comandare sé stessa.
 */
export function updatePump(project: Project, trackId: string, changes: Partial<PumpSettings>): Project {
  return mapTrack(project, trackId, (t) => {
    if (t.kind === 'drums') return t
    const next = { ...DEFAULT_PUMP, ...t.pump, ...changes }
    if (next.source === trackId || (next.source !== null && !project.tracks.some((x) => x.id === next.source))) return t
    const parsed = pumpSchema.safeParse(next)
    return parsed.success ? { ...t, pump: parsed.data } : t
  })
}

/** Le pompe comandate da una traccia che sparisce tornano ad ascoltare tutte le casse. */
export function forgetPumpSource(project: Project, removedId: string): Project {
  if (!project.tracks.some((t) => t.pump?.source === removedId)) return project
  return {
    ...project,
    tracks: project.tracks.map((t) => (t.pump?.source === removedId ? { ...t, pump: { ...t.pump, source: null } } : t)),
  }
}
