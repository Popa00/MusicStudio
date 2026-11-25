/**
 * Arpeggiatore: invece di suonare insieme le note di un accordo, le suona una dopo l'altra a ritmo
 * regolare. Non cambia le note salvate: il sequencer suona quelle calcolate qui (anche nell'export).
 */

export const ARP_MODES = ['up', 'down', 'upDown', 'random'] as const
export type ArpMode = (typeof ARP_MODES)[number]

/** Ogni quanti step (sedicesimi) parte una nota: 1 = 1/16, 2 = 1/8, 4 = 1/4. */
export const ARP_RATES = [1, 2, 4] as const
export type ArpRate = (typeof ARP_RATES)[number]

export interface ArpSettings {
  on: boolean
  mode: ArpMode
  rate: ArpRate
  /** Su quante ottave sale prima di ripartire (1-3). */
  octaves: number
  /** Quanta parte del suo spazio occupa ogni nota: 0.7 = un po' staccata, 1 = legata. */
  gate: number
}

export const DEFAULT_ARP: ArpSettings = { on: false, mode: 'up', rate: 1, octaves: 1, gate: 0.7 }

/** Una nota da suonare: come quelle del piano roll, ma la durata può essere una frazione di step. */
export interface PlayedNote {
  pitch: number
  start: number
  duration: number
  velocity: number
}

interface Voice {
  pitch: number
  velocity: number
}

/**
 * Le note che partono insieme (almeno due: un accordo) e durano più di una "nota dell'arpeggio"
 * diventano una fila di note; le altre restano come sono, così una linea di basso non si sbriciola.
 * Il risultato è ordinato per inizio.
 */
export function arpeggiate(notes: readonly PlayedNote[], arp: ArpSettings): PlayedNote[] {
  const groups = new Map<number, PlayedNote[]>()
  for (const note of notes) {
    const group = groups.get(note.start)
    if (group) group.push(note)
    else groups.set(note.start, [note])
  }
  const result: PlayedNote[] = []
  for (const [start, group] of groups) {
    const long = group.filter((n) => n.duration > arp.rate)
    if (long.length < 2) result.push(...group)
    else result.push(...group.filter((n) => n.duration <= arp.rate), ...arpeggiateGroup(start, long, arp))
  }
  return result.sort((a, b) => a.start - b.start || a.pitch - b.pitch)
}

function arpeggiateGroup(start: number, group: PlayedNote[], arp: ArpSettings): PlayedNote[] {
  const end = Math.max(...group.map((n) => n.start + n.duration))
  const out: PlayedNote[] = []
  let previous = -1
  let pool: Voice[] = []
  let poolUntil = -Infinity
  for (let t = start, k = 0; t < end; t += arp.rate, k++) {
    // La fila si ricalcola solo quando una nota dell'accordo finisce (da lì in poi si usano quelle rimaste).
    if (t >= poolUntil) {
      const sounding = group.filter((n) => n.start + n.duration > t)
      pool = voicesOf(sounding, arp.octaves)
      poolUntil = Math.min(...sounding.map((n) => n.start + n.duration))
    }
    if (pool.length === 0) continue
    const index = pickIndex(arp.mode, k, pool.length, start, previous)
    previous = index
    const voice = pool[index]
    out.push({ pitch: voice.pitch, start: t, duration: Math.min(arp.rate * arp.gate, end - t), velocity: voice.velocity })
  }
  return out
}

/** Le note dal basso all'alto, ripetute un'ottava sopra per ogni ottava in più (senza uscire dal MIDI). */
function voicesOf(notes: PlayedNote[], octaves: number): Voice[] {
  const sorted = [...notes].sort((a, b) => a.pitch - b.pitch)
  const voices: Voice[] = []
  const seen = new Set<number>()
  for (let o = 0; o < octaves; o++) {
    for (const n of sorted) {
      const pitch = n.pitch + 12 * o
      if (pitch > 127 || seen.has(pitch)) continue
      seen.add(pitch)
      voices.push({ pitch, velocity: n.velocity })
    }
  }
  return voices
}

/** Quale nota della fila suonare al passo `k`. */
export function pickIndex(mode: ArpMode, k: number, count: number, seed: number, previous: number): number {
  if (count === 1) return 0
  switch (mode) {
    case 'up':
      return k % count
    case 'down':
      return count - 1 - (k % count)
    case 'upDown': {
      // Su e giù senza ripetere la nota in cima e quella in fondo: 0 1 2 1 0 1 2 1...
      const period = 2 * count - 2
      const i = k % period
      return i < count ? i : period - i
    }
    case 'random': {
      // "Casuale" ma sempre uguale per lo stesso brano: si sente come si esporta. Mai la stessa nota due volte di fila.
      const index = hash(seed * 1000 + k) % count
      return index === previous ? (index + 1) % count : index
    }
  }
}

/** Numero pseudo-casuale fisso a partire da un intero. */
function hash(n: number): number {
  let x = (n + 0x9e3779b9) | 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return (x ^ (x >>> 16)) >>> 0
}
