import { describe, expect, it } from 'vitest'
import { arpeggiate, DEFAULT_ARP, pickIndex, type ArpSettings, type PlayedNote } from './arpeggio'

const arp = (changes: Partial<ArpSettings> = {}): ArpSettings => ({ ...DEFAULT_ARP, on: true, gate: 1, ...changes })
const note = (pitch: number, start = 0, duration = 4, velocity = 0.8): PlayedNote => ({ pitch, start, duration, velocity })
const chord = (duration = 4, start = 0) => [60, 64, 67].map((p) => note(p, start, duration))
const pitches = (notes: PlayedNote[]) => notes.map((n) => n.pitch)

describe('arpeggiate: regole di base', () => {
  it('senza note restituisce una lista vuota', () => {
    expect(arpeggiate([], arp())).toEqual([])
  })
  it('lascia invariate le note lunghe quanto il passo o meno', () => {
    const notes = [note(60, 0, 1), note(64, 2, 1)]
    expect(arpeggiate(notes, arp({ rate: 1 }))).toEqual(notes)
    expect(arpeggiate([note(60, 0, 2)], arp({ rate: 2 }))).toEqual([note(60, 0, 2)])
  })
  it('suona un accordo lungo 4 step una nota per step, dal basso verso l\'alto', () => {
    const out = arpeggiate(chord(4), arp())
    expect(pitches(out)).toEqual([60, 64, 67, 60])
    expect(out.map((n) => n.start)).toEqual([0, 1, 2, 3])
  })
  it('con rate 2 mette una nota ogni due step', () => {
    const out = arpeggiate(chord(8), arp({ rate: 2 }))
    expect(out.map((n) => n.start)).toEqual([0, 2, 4, 6])
  })
  it('la durata segue il gate e viene tagliata alla fine dell\'accordo', () => {
    const out = arpeggiate(chord(5), arp({ rate: 4, gate: 0.5 }))
    expect(out.map((n) => n.duration)).toEqual([2, 1])
  })
  it('l\'ultima nota non supera la fine dell\'accordo (gate 1, resto di 1 step)', () => {
    const out = arpeggiate(chord(3), arp({ rate: 2 }))
    expect(out[1]).toMatchObject({ start: 2, duration: 1 })
  })
  it('mantiene la velocity della nota sorgente', () => {
    const out = arpeggiate([note(60, 0, 4, 0.3), note(64, 0, 4, 0.9)], arp())
    expect(out.map((n) => n.velocity)).toEqual([0.3, 0.9, 0.3, 0.9])
  })
  it('non modifica le note di partenza', () => {
    const notes = chord(4)
    const copy = JSON.parse(JSON.stringify(notes))
    arpeggiate(notes, arp())
    expect(notes).toEqual(copy)
  })
  it('una nota lunga da sola resta com’è (una linea di basso non si sbriciola)', () => {
    expect(arpeggiate([note(60, 0, 3)], arp({ octaves: 3 }))).toEqual([note(60, 0, 3)])
  })
  it('una nota lunga con una corta allo stesso step non è un accordo: restano entrambe', () => {
    const notes = [note(60, 0, 1), note(64, 0, 4)]
    expect(arpeggiate(notes, arp())).toEqual(notes)
  })
  it('l\'ordine di ingresso delle note non conta', () => {
    const shuffled = [note(67), note(60), note(64)]
    expect(arpeggiate(shuffled, arp())).toEqual(arpeggiate(chord(), arp()))
  })
  it('il risultato è ordinato per inizio e poi per altezza (note corte comprese)', () => {
    const out = arpeggiate([note(72, 1, 1), ...chord(4)], arp())
    expect(out.map((n) => [n.start, n.pitch])).toEqual([[0, 60], [1, 64], [1, 72], [2, 67], [3, 60]])
  })
})

describe('arpeggiate: gruppi e note che finiscono prima', () => {
  it('accordi con inizi diversi sono arpeggiati separatamente', () => {
    const out = arpeggiate([...chord(2, 0), ...chord(2, 4)], arp())
    expect(out.map((n) => n.start)).toEqual([0, 1, 4, 5])
  })
  it('quando una nota finisce prima, l\'arpeggio usa solo quelle rimaste', () => {
    const out = arpeggiate([note(60, 0, 2), note(64, 0, 4)], arp())
    expect(pitches(out)).toEqual([60, 64, 64, 64])
  })
  it('una nota lunga e una corta che partono insieme: la corta è un gruppo a parte', () => {
    const out = arpeggiate([note(60, 0, 1), note(64, 0, 3)], arp())
    expect(out.filter((n) => n.start === 0).map((n) => n.pitch)).toEqual([60, 64])
  })
})

describe('arpeggiate: ottave', () => {
  it('con 2 ottave aggiunge le note un\'ottava sopra', () => {
    expect(pitches(arpeggiate(chord(6), arp({ octaves: 2 })))).toEqual([60, 64, 67, 72, 76, 79])
  })
  it('con 3 ottave arriva a +24', () => {
    expect(pitches(arpeggiate([note(60, 0, 4), note(64, 0, 4)], arp({ octaves: 3 })))).toEqual([60, 64, 72, 76])
    expect(pitches(arpeggiate([note(60, 0, 6), note(64, 0, 6)], arp({ octaves: 3 }))).slice(4)).toEqual([84, 88])
  })
  it('non supera mai 127', () => {
    const out = arpeggiate([note(118, 0, 3), note(120, 0, 3)], arp({ octaves: 3 }))
    expect(out.every((n) => n.pitch <= 127)).toBe(true)
    expect(pitches(out)).toEqual([118, 120, 118])
  })
  it('scarta i duplicati quando due note distano un\'ottava', () => {
    expect(pitches(arpeggiate([note(60, 0, 3), note(72, 0, 3)], arp({ octaves: 2 })))).toEqual([60, 72, 84])
  })
})

describe('arpeggiate: modi', () => {
  it('down parte dall\'alto', () => {
    expect(pitches(arpeggiate(chord(4), arp({ mode: 'down' })))).toEqual([67, 64, 60, 67])
  })
  it('upDown va su e giù senza ripetere gli estremi', () => {
    expect(pitches(arpeggiate(chord(8), arp({ mode: 'upDown' })))).toEqual([60, 64, 67, 64, 60, 64, 67, 64])
  })
  it('random è deterministico e non ripete la stessa nota due volte di fila', () => {
    const a = arpeggiate(chord(32), arp({ mode: 'random' }))
    expect(arpeggiate(chord(32), arp({ mode: 'random' }))).toEqual(a)
    for (let i = 1; i < a.length; i++) expect(a[i].pitch).not.toBe(a[i - 1].pitch)
  })
})

describe('pickIndex', () => {
  it('con una sola nota è sempre 0', () => {
    for (const mode of ['up', 'down', 'upDown', 'random'] as const) expect(pickIndex(mode, 5, 1, 0, 0)).toBe(0)
  })
  it('upDown con due note alterna 0 1', () => {
    expect([0, 1, 2, 3].map((k) => pickIndex('upDown', k, 2, 0, -1))).toEqual([0, 1, 0, 1])
  })
  it('random resta nell\'intervallo valido', () => {
    let prev = -1
    for (let k = 0; k < 200; k++) {
      prev = pickIndex('random', k, 5, 7, prev)
      expect(prev).toBeGreaterThanOrEqual(0)
      expect(prev).toBeLessThan(5)
    }
  })
})
