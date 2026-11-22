import { previewNote } from '../../audio/live'
import { chordKey, diatonicChord, type ChordSpec } from '../../music/chordBuilder'
import { findProgression, resolveProgression } from '../../music/progressions'
import { stepsPerBar, stepsPerBeat } from '../../music/timing'
import { DEFAULT_NOTE_VELOCITY } from '../../music/velocity'
import { voiceAt, voiceFirst, voiceProgression } from '../../music/voicing'
import { addChord, writeProgression } from '../../project/ops/chords'
import { findPattern } from '../../project/ops/helpers'
import { patternSteps } from '../../project/ops/patternLength'
import { useProjectStore } from '../projectStore'
import { useUiStore, type ChordLength } from '../uiStore'
import { setNoteSelection } from './noteSelectionActions'

const store = () => useProjectStore.getState()
const ui = () => useUiStore.getState()

/** L'accordo sul grado `degree` della scala del brano, con la settima se "Più colore" è acceso. */
export function scaleChordSpec(degree: number): ChordSpec {
  const { tonic, mode } = chordKey(store().project.scale)
  return diatonicChord(tonic, mode, degree, ui().chordSeventh)
}

/** Quanto dura l'anteprima: abbastanza perché si senta anche con i suoni che entrano piano (pad, archi). */
const PREVIEW_SECONDS = 1.5

/** Fa sentire un accordo (tutte le note insieme). */
export function previewChord(trackId: string, pitches: readonly number[]): void {
  for (const pitch of pitches) previewNote(trackId, pitch, PREVIEW_SECONDS)
}

/** Sceglie (o toglie, se era già scelto) l'accordo della striscia, e lo fa sentire. */
export function toggleChordStamp(trackId: string, degree: number): void {
  if (ui().chordStamp === degree) return ui().set({ chordStamp: null })
  ui().set({ chordStamp: degree })
  previewChord(trackId, voiceFirst(scaleChordSpec(degree)))
}

/**
 * Accende o spegne "Più colore" (la settima) e fa sentire subito la differenza sull'accordo scelto
 * (o sul primo della scala, se non ne è scelto nessuno). Vale per gli accordi messi da ora in poi.
 */
export function toggleChordSeventh(trackId: string): void {
  ui().set({ chordSeventh: !ui().chordSeventh })
  previewChord(trackId, voiceFirst(scaleChordSpec(ui().chordStamp ?? 0)))
}

function lengthSteps(length: ChordLength): number {
  const ts = store().project.timeSignature
  // In 6/8 (e 9/8, 12/8) si sente il battito ogni 3 ottavi: "1 battito" dura 3 ottavi, non uno.
  const compound = ts.beatUnit === 8 && ts.beatsPerBar % 3 === 0
  if (length === 'beat') return compound ? 3 * stepsPerBeat(ts) : stepsPerBeat(ts)
  return length === 'half' ? Math.max(1, Math.floor(stepsPerBar(ts) / 2)) : stepsPerBar(ts)
}

/** Mette l'accordo scelto nel punto cliccato: la nota più grave vicino alla riga cliccata, tutto dentro `range`. */
export function stampChord(trackId: string, patternId: string, step: number, pitch: number, range?: { min: number; max: number }): void {
  const degree = ui().chordStamp
  const pattern = findPattern(store().project, patternId)
  if (degree === null || pattern?.kind !== 'notes') return
  const total = patternSteps(pattern, store().project.timeSignature)
  const pitches = voiceAt(scaleChordSpec(degree), pitch, range)
  const duration = Math.min(lengthSteps(ui().chordLength), total - step)
  const result = addChord(store().project, patternId, { pitches, start: step, duration, velocity: DEFAULT_NOTE_VELOCITY })
  if (pitches.length === 0 || result.noteIds.length === 0) return
  store().commit(result.project)
  setNoteSelection(result.noteIds)
  previewChord(trackId, pitches)
}

/** Scrive un giro pronto nel pattern, al posto delle note che c'erano (Ctrl+Z per tornare indietro). */
export function applyProgression(trackId: string, patternId: string, progressionId: string): void {
  const progression = findProgression(progressionId)
  if (!progression) return
  const chords = voiceProgression(resolveProgression(progression, store().project.scale).map((c) => c.spec))
  const next = writeProgression(store().project, patternId, chords, DEFAULT_NOTE_VELOCITY)
  if (next === store().project) return
  store().commit(next)
  setNoteSelection([])
  previewChord(trackId, chords[0])
}
