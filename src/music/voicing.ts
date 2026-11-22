import type { ChordSpec } from './chordBuilder'

/**
 * Dove mettere le note di un accordo sulla tastiera ("voicing"). Si usano solo posizioni strette
 * (tutte le note dentro un'ottava), in qualsiasi rivolto: cambia quale nota sta sotto.
 */

/** Sotto questa nota (Mi2) un accordo pieno diventa "fango": confuso e sovrapposto al basso. */
const LOWEST_CHORD_NOTE = 52
/** Zona comoda per gli accordi: tra Mi2 e Sol4 per la nota più grave, mai sopra Sol5. */
const BOTTOM_RANGE: [number, number] = [LOWEST_CHORD_NOTE, 67]
const HIGHEST_CHORD_NOTE = 79
/** Centro della zona degli accordi (Si bemolle 3): a parità, si preferisce restare vicino. */
const CENTER = 58

const mod12 = (n: number) => ((n % 12) + 12) % 12

/** Tutte le posizioni strette con la nota più grave tra `lo` e `hi` e la più acuta entro `top`. */
function closeVoicings(spec: ChordSpec, lo: number, hi: number, top = 127): number[][] {
  const classes = spec.intervals.map((i) => mod12(spec.root + i))
  const result: number[][] = []
  for (let bottom = lo; bottom <= hi; bottom++) {
    if (!classes.includes(mod12(bottom))) continue
    const offsets = [...new Set(classes.map((pc) => mod12(pc - bottom)))].sort((a, b) => a - b)
    const pitches = offsets.map((o) => bottom + o)
    if (bottom >= 0 && pitches[pitches.length - 1] <= Math.min(127, top)) result.push(pitches)
  }
  return result
}

const isRootPosition = (pitches: number[], spec: ChordSpec) => mod12(pitches[0]) === mod12(spec.root)
const mean = (pitches: number[]) => pitches.reduce((s, p) => s + p, 0) / pitches.length

/** Quanto devono muoversi le note per passare da un accordo all'altro (ogni nota va alla più vicina). */
function movement(from: number[], to: number[]): number {
  const nearest = (p: number, set: number[]) => Math.min(...set.map((q) => Math.abs(p - q)))
  return to.reduce((s, p) => s + nearest(p, from), 0) + from.reduce((s, p) => s + nearest(p, to), 0)
}

/** Il primo accordo: in posizione base (la fondamentale sotto), vicino al centro della zona. */
export function voiceFirst(spec: ChordSpec): number[] {
  const options = closeVoicings(spec, ...BOTTOM_RANGE).filter((v) => isRootPosition(v, spec))
  return options.reduce((best, v) => (Math.abs(v[0] - CENTER) <= Math.abs(best[0] - CENTER) ? v : best))
}

/** L'accordo che segue `previous` muovendo le note il meno possibile ("voice leading"). */
export function voiceNear(spec: ChordSpec, previous: readonly number[]): number[] {
  const options = closeVoicings(spec, ...BOTTOM_RANGE).filter((v) => v[v.length - 1] <= HIGHEST_CHORD_NOTE)
  const score = (v: number[]) => movement([...previous], v) * 100 + Math.abs(mean(v) - CENTER)
  return options.reduce((best, v) => (score(v) < score(best) ? v : best))
}

/** Un giro di accordi: il primo in posizione base, gli altri vicini al precedente. */
export function voiceProgression(specs: readonly ChordSpec[]): number[][] {
  const voiced: number[][] = []
  for (const spec of specs) voiced.push(voiced.length === 0 ? voiceFirst(spec) : voiceNear(spec, voiced[voiced.length - 1]))
  return voiced
}

/**
 * L'accordo messo dove si clicca: la nota più grave è la nota dell'accordo più vicina al punto cliccato,
 * con tutto l'accordo dentro `range` (la parte di tastiera visibile). Lista vuota se non ci sta.
 */
export function voiceAt(spec: ChordSpec, pitch: number, range = { min: 0, max: 127 }): number[] {
  const options = closeVoicings(spec, Math.max(range.min, pitch - 12), Math.min(range.max, pitch + 12), range.max)
  const distance = (v: number[]) => Math.abs(v[0] - pitch) * 2 + (isRootPosition(v, spec) ? 0 : 1)
  return options.reduce<number[]>((best, v) => (best.length === 0 || distance(v) < distance(best) ? v : best), [])
}
