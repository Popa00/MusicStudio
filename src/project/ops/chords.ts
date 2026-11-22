import { stepsPerBar } from '../../music/timing'
import { newId } from '../ids'
import { LIMITS } from '../limits'
import type { Note, Project } from '../types'
import { findPattern, mapPattern } from './helpers'
import { addNote, clampNote } from './notes'
import { patternSteps, setPatternLength } from './patternLength'

/** Aggiunge un accordo (più note che partono insieme), intero o per niente se il pattern è quasi pieno. */
export function addChord(
  project: Project,
  patternId: string,
  chord: { pitches: readonly number[]; start: number; duration: number; velocity: number },
): { project: Project; noteIds: string[] } {
  const pattern = findPattern(project, patternId)
  if (pattern?.kind !== 'notes' || pattern.notes.length + chord.pitches.length > LIMITS.notesPerPattern) return { project, noteIds: [] }
  let next = project
  const noteIds: string[] = []
  for (const pitch of chord.pitches) {
    const result = addNote(next, patternId, { pitch, start: chord.start, duration: chord.duration, velocity: chord.velocity })
    if (result.project !== next) noteIds.push(result.noteId)
    next = result.project
  }
  return { project: next, noteIds }
}

/**
 * Scrive un giro di accordi nel pattern al posto delle note che c'erano (Ctrl+Z per tornare indietro).
 * Ogni accordo dura una battuta: il pattern si allunga fino a contenere il giro (se i suoi blocchi nel brano
 * lo permettono) e, se è più lungo, il giro si ripete. Se non può allungarsi, gli accordi si accorciano.
 */
export function writeProgression(project: Project, patternId: string, chords: readonly (readonly number[])[], velocity: number): Project {
  const pattern = findPattern(project, patternId)
  if (pattern?.kind !== 'notes' || chords.length === 0) return project
  const wanted = Math.max(pattern.lengthBars, Math.min(LIMITS.patternBars, chords.length))
  const resized = setPatternLength(project, patternId, wanted)
  const current = findPattern(resized, patternId)
  if (!current) return project
  const total = patternSteps(current, resized.timeSignature)
  const barSteps = stepsPerBar(resized.timeSignature)
  const chordSteps = current.lengthBars >= chords.length ? barSteps : Math.max(1, Math.floor(total / chords.length))
  const notes: Note[] = []
  for (let start = 0, i = 0; start + chordSteps <= total; start += chordSteps, i++) {
    for (const pitch of chords[i % chords.length]) {
      notes.push(clampNote({ id: newId(), pitch, start, duration: chordSteps, velocity }, total))
    }
  }
  return mapPattern(resized, patternId, (p) => (p.kind === 'notes' ? { ...p, notes: notes.slice(0, LIMITS.notesPerPattern) } : p))
}
