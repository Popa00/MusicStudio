import type { NotePatternData, Project } from '../project/types'
import { arpeggiate, type ArpSettings, type PlayedNote } from './arpeggio'

interface Arpeggiated {
  arp: ArpSettings
  notes: PlayedNote[]
  /** Le stesse note divise per step di inizio: il sequencer le cerca a ogni sedicesimo. */
  byStart: Map<number, PlayedNote[]>
}

const cache = new WeakMap<NotePatternData, Arpeggiated>()
const NONE: readonly PlayedNote[] = []

/** L'arpeggio della traccia, se è uno strumento con l'arpeggio acceso. */
export function trackArp(project: Project, trackId: string): ArpSettings | undefined {
  const track = project.tracks.find((t) => t.id === trackId)
  return track?.kind === 'synth' && track.arp?.on ? track.arp : undefined
}

/**
 * Il calcolo si ricorda per pattern e impostazioni (lo stato non si modifica mai sul posto),
 * così il sequencer non lo rifà a ogni sedicesimo.
 */
function arpeggiated(pattern: NotePatternData, arp: ArpSettings): Arpeggiated {
  const cached = cache.get(pattern)
  if (cached?.arp === arp) return cached
  const notes = arpeggiate(pattern.notes, arp)
  const byStart = new Map<number, PlayedNote[]>()
  for (const note of notes) {
    const list = byStart.get(note.start)
    if (list) list.push(note)
    else byStart.set(note.start, [note])
  }
  const entry = { arp, notes, byStart }
  cache.set(pattern, entry)
  return entry
}

/** Le note che si sentono davvero: quelle del pattern, oppure la loro versione arpeggiata. */
export function playableNotes(pattern: NotePatternData, arp: ArpSettings | undefined): readonly PlayedNote[] {
  return arp?.on ? arpeggiated(pattern, arp).notes : pattern.notes
}

/** Le note che si sentono e partono allo step `step` del pattern. */
export function notesStartingAt(pattern: NotePatternData, step: number, arp: ArpSettings | undefined): readonly PlayedNote[] {
  if (!arp?.on) return pattern.notes.filter((n) => n.start === step)
  return arpeggiated(pattern, arp).byStart.get(step) ?? NONE
}
