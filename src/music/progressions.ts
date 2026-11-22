import { chordKey, chordName, diatonicChord, relativeTonic, romanNumeral, type ChordMode, type ChordSpec } from './chordBuilder'
import type { ScaleType } from './scales'

/** Un accordo del giro: il grado (0 = primo) e, se serve, un tipo diverso da quello "di casa". */
interface ProgressionStep {
  degree: number
  /** Es. il Mi maggiore del giro andaluso in La minore (la scala avrebbe Mi minore). */
  intervals?: readonly number[]
}

export interface Progression {
  id: string
  /** Nome che dice l'emozione: si mostra in grande. */
  name: string
  mood: string
  genres: string
  /** Su quale modo è pensato: in un brano dell'altro modo si usa la scala "parente" (stesse note). */
  mode: ChordMode
  /** Accordi con la settima (suono più morbido, jazz). */
  seventh?: boolean
  steps: readonly ProgressionStep[]
}

const MAJOR_TRIAD = [0, 4, 7]
const deg = (...degrees: number[]) => degrees.map((degree) => ({ degree }))

/** Giri famosi della musica pop (teoria diffusa, vedi docs/research/13-accordi-arpeggiatore-sidechain.md). */
export const PROGRESSIONS: readonly Progression[] = [
  { id: 'pop', name: 'Pop luminoso', mood: 'Speranza, da canzone radiofonica', genres: 'pop, rock, EDM', mode: 'major', steps: deg(0, 4, 5, 3) },
  { id: 'emotivo', name: 'Emotivo ed epico', mood: 'Nostalgia che si apre, grandioso', genres: 'pop, EDM, synthwave, trap melodica', mode: 'minor', steps: deg(0, 5, 2, 6) },
  { id: 'anni50', name: "Anni '50", mood: 'Dolce, retrò, innamorato', genres: 'pop retrò, doo-wop', mode: 'major', steps: deg(0, 5, 3, 4) },
  { id: 'rock', name: 'Rock semplice', mood: 'Diretto, energico', genres: 'rock, country, punk', mode: 'major', steps: deg(0, 3, 4, 3) },
  { id: 'jazz', name: 'Jazz morbido', mood: 'Rilassato, da caffè', genres: 'lo-fi, jazz, chill', mode: 'major', seventh: true, steps: deg(1, 4, 0, 5) },
  { id: 'avventura', name: 'Avventura', mood: 'Eroico, in movimento', genres: 'synthwave, videogiochi, rock', mode: 'minor', steps: deg(0, 6, 5, 6) },
  { id: 'malinconico', name: 'Malinconico', mood: 'Nostalgico, notturno', genres: 'lo-fi, R&B, indie', mode: 'minor', steps: deg(0, 3, 6, 2) },
  { id: 'buio', name: 'Buio', mood: 'Cupo, determinato', genres: 'trap, drill', mode: 'minor', steps: deg(0, 5, 6, 0) },
  {
    id: 'andaluso', name: 'Drammatico', mood: "Teso, spagnoleggiante: l'ultimo accordo esce dalla scala apposta", genres: 'reggaeton, flamenco-pop, trap',
    mode: 'minor', steps: [...deg(0, 6, 5), { degree: 4, intervals: MAJOR_TRIAD }],
  },
  { id: 'canone', name: 'Canone', mood: 'Solenne e luminoso, 8 accordi', genres: 'pop, ballate, classica', mode: 'major', steps: deg(0, 4, 5, 2, 3, 0, 3, 4) },
]

export interface ResolvedChord {
  spec: ChordSpec
  name: string
  roman: string
}

/** Gli accordi del giro nella scala del brano (con il modo "parente" se il giro è pensato per l'altro). */
export function resolveProgression(progression: Progression, scale: { root: number; type: ScaleType }): ResolvedChord[] {
  const key = chordKey(scale)
  const tonic = relativeTonic(key.tonic, key.mode, progression.mode)
  return progression.steps.map(({ degree, intervals }) => {
    const diatonic = diatonicChord(tonic, progression.mode, degree, progression.seventh)
    const spec = intervals ? { root: diatonic.root, intervals } : diatonic
    return { spec, name: chordName(spec), roman: romanNumeral(degree, spec) }
  })
}

export function findProgression(id: string): Progression | undefined {
  return PROGRESSIONS.find((p) => p.id === id)
}
