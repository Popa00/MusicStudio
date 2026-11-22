import { identifyChord } from './chords'
import type { ScaleType } from './scales'

/** Un accordo da costruire: la fondamentale (0 = Do) e le distanze in semitoni delle sue note. */
export interface ChordSpec {
  root: number
  intervals: readonly number[]
}

/** Il "modo" su cui si costruiscono gli accordi: le 7 note della scala maggiore o minore. */
export type ChordMode = 'major' | 'minor'

const MODE_INTERVALS: Record<ChordMode, readonly number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const

const mod12 = (n: number) => ((n % 12) + 12) % 12

/**
 * Tonica e modo con cui costruire gli accordi della scala del brano. Le pentatoniche usano la scala
 * di 7 note da cui derivano; senza scala si usa la maggiore sulla nota scelta.
 */
export function chordKey(scale: { root: number; type: ScaleType }): { tonic: number; mode: ChordMode } {
  const minor = scale.type === 'minor' || scale.type === 'pentatonicMinor'
  return { tonic: scale.root, mode: minor ? 'minor' : 'major' }
}

/** La tonica dello stesso insieme di note nell'altro modo: Do maggiore ↔ La minore. */
export function relativeTonic(tonic: number, from: ChordMode, to: ChordMode): number {
  if (from === to) return tonic
  return mod12(from === 'major' ? tonic + 9 : tonic + 3)
}

/**
 * L'accordo costruito sul grado `degree` (0 = primo) prendendo una nota sì e una no della scala:
 * 1ª, 3ª e 5ª, più la 7ª con `seventh`.
 */
export function diatonicChord(tonic: number, mode: ChordMode, degree: number, seventh = false): ChordSpec {
  const scale = MODE_INTERVALS[mode]
  const d = mod12(degree) % 7
  const tones = [0, 2, 4, ...(seventh ? [6] : [])].map((k) => scale[(d + k) % 7] + 12 * Math.floor((d + k) / 7))
  return { root: mod12(tonic + tones[0]), intervals: tones.map((t) => t - tones[0]) }
}

/** Nome dell'accordo, es. "Lam", "Sol7", "Domaj7". */
export function chordName(spec: ChordSpec): string {
  return identifyChord(spec.intervals.map((i) => 60 + spec.root + i))?.name ?? '?'
}

/** Sigla con i numeri romani: maiuscolo = maggiore, minuscolo = minore, ° = diminuito (es. "vi", "V7", "vii°"). */
export function romanNumeral(degree: number, spec: ChordSpec): string {
  const [, third, fifth, seventh] = spec.intervals
  const numeral = ROMAN[mod12(degree) % 7]
  const minorThird = third === 3
  const base = minorThird ? numeral.toLowerCase() : numeral
  if (minorThird && fifth === 6) return seventh === 10 ? `${base}ø7` : `${base}°`
  if (fifth === 8) return `${base}+`
  if (seventh === undefined) return base
  return seventh === 11 ? `${base}maj7` : `${base}7`
}
