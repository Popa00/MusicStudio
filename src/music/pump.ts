import type { Project, Track } from '../project/types'
import type { DrumVoiceId } from './drumPattern'
import type { TriggerEvent } from './schedule'

/**
 * "Pompa" (sidechain): il volume di una traccia si abbassa di colpo a ogni cassa e risale.
 * Non ascolta l'audio: usa i colpi scritti nei pattern, quindi suona uguale dal vivo e nell'export.
 */
export interface PumpSettings {
  on: boolean
  /** La traccia che comanda la pompa; null = tutte le casse del brano. */
  source: string | null
  /** Di quanti dB si abbassa il volume a ogni colpo. */
  depth: number
  /** Quanto ci mette ad abbassarsi, in secondi (pochi ms: a zero farebbe un "clic"). */
  attack: number
  /** Quanto ci mette a tornare al volume pieno, in secondi. */
  release: number
}

export const DEFAULT_PUMP: PumpSettings = { on: false, source: null, depth: 8, attack: 0.005, release: 0.2 }

/** I suoni che contano come "cassa". */
const KICKS: readonly DrumVoiceId[] = ['kick', 'kick808']

/** Valori di partenza per genere (proposte in docs/research/13, da ritoccare a orecchio). */
export const PUMP_PRESETS: { name: string; description: string; settings: Pick<PumpSettings, 'depth' | 'attack' | 'release'> }[] = [
  { name: 'House', description: 'Pompa evidente, il suono "respira" a ogni cassa', settings: { depth: 10, attack: 0.004, release: 0.2 } },
  { name: 'Big room', description: 'Molto marcata, tipica della musica da festival', settings: { depth: 16, attack: 0.003, release: 0.16 } },
  { name: 'Trap', description: 'Media e rapida, segue anche le casse irregolari', settings: { depth: 6, attack: 0.004, release: 0.14 } },
  { name: 'Lo-fi', description: 'Morbida e lenta, quasi impercettibile', settings: { depth: 3, attack: 0.008, release: 0.32 } },
  { name: 'Spazio alla cassa', description: 'Leggerissima: non si sente come effetto, fa solo sentire meglio la cassa', settings: { depth: 2, attack: 0.003, release: 0.12 } },
]

/** Le tracce che possono comandare la pompa di `target`: tutte tranne sé stessa. */
export function pumpSources(project: Project, targetId: string): Track[] {
  return project.tracks.filter((t) => t.id !== targetId)
}

function isKickTrack(track: Track): boolean {
  return track.kind === 'percussion' && KICKS.includes(track.sound.voice)
}

/** Questo colpo della traccia `source` fa scattare una pompa che ascolta `sourceId`? */
function triggers(sourceId: string | null, source: Track, event: TriggerEvent): boolean {
  if (sourceId !== null && sourceId !== source.id) return false
  // Da una batteria contano solo le casse (pompare sul charleston non avrebbe senso).
  if (event.kind === 'drum') return KICKS.includes(event.voice)
  return sourceId !== null || isKickTrack(source)
}

/** Le tracce (con la loro pompa accesa) che questo evento fa abbassare. La batteria non pompa mai. */
export function pumpedBy(project: Project, event: TriggerEvent): { trackId: string; pump: PumpSettings }[] {
  const source = project.tracks.find((t) => t.id === event.trackId)
  if (!source) return []
  const result: { trackId: string; pump: PumpSettings }[] = []
  for (const track of project.tracks) {
    if (track.id === source.id || track.kind === 'drums' || !track.pump?.on) continue
    if (triggers(track.pump.source, source, event)) result.push({ trackId: track.id, pump: track.pump })
  }
  return result
}

/** Il volume non torna pieno prima del colpo dopo: rilascio oltre l'80% dello spazio tra due battiti. */
export function releaseTooLong(release: number, bpm: number): boolean {
  return release > 0.8 * (60 / bpm)
}
