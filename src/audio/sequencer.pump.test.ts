import { beforeEach, describe, expect, it, vi } from 'vitest'

const transport = vi.hoisted(() => ({
  callback: null as ((time: number) => void) | null,
  scheduleRepeat: vi.fn(),
  getTicksAtTime: vi.fn(() => 0),
  clear: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
  PPQ: 192,
}))

vi.mock('tone', () => ({ getTransport: () => transport }))
vi.mock('../music/schedule', () => ({ eventsAtStep: vi.fn() }))
vi.mock('../music/chase', () => ({ sustainedNotesAt: vi.fn(() => []) }))

import { sustainedNotesAt } from '../music/chase'
import { DEFAULT_PUMP } from '../music/pump'
import { eventsAtStep, type TriggerEvent } from '../music/schedule'
import { stepSeconds } from '../music/timing'
import type { Project } from '../project/types'
import type { AudioGraph } from './graph/graph'
import { scheduleSequencer } from './sequencer'

const pump = { ...DEFAULT_PUMP, on: true }
const tracks = [
  { id: 'd', kind: 'drums', mixer: { swing: 1 } },
  { id: 'bass', kind: 'synth', mixer: { swing: 1 }, pump },
  { id: 'off', kind: 'synth', mixer: { swing: 1 }, pump: { ...pump, on: false } },
]
const kick: TriggerEvent = { kind: 'drum', trackId: 'd', voice: 'kick', velocity: 1 }
const hat: TriggerEvent = { kind: 'drum', trackId: 'd', voice: 'hihatClosed', velocity: 1 }

function run(events: TriggerEvent[], step = 0, swing = { amount: 0, grid: 16 as const }, bpm = 120) {
  const project = { bpm, swing, timeSignature: { beatsPerBar: 4, beatUnit: 4 }, tracks } as unknown as Project
  transport.getTicksAtTime.mockReturnValue(step * (transport.PPQ / 4))
  vi.mocked(eventsAtStep).mockReturnValue(events)
  const triggers: { trackId: string; at: number; pump: unknown }[] = []
  const nodeOf = (trackId: string) => ({
    instrument: { play: vi.fn() },
    pump: { trigger: (at: number, p: unknown) => triggers.push({ trackId, at, pump: p }) },
  })
  const nodes = new Map(tracks.map((t) => [t.id, nodeOf(t.id)]))
  const graph = { track: (id: string) => nodes.get(id) } as unknown as AudioGraph
  const source = { project: () => project, target: () => ({ mode: 'song' as const }), metronome: () => false }
  scheduleSequencer(graph, source, null)
  transport.callback!(10)
  return { triggers, seconds: stepSeconds(bpm) }
}

describe('scheduleSequencer: pompa', () => {
  beforeEach(() => {
    vi.mocked(eventsAtStep).mockReset()
    vi.mocked(sustainedNotesAt).mockReset().mockReturnValue([])
    transport.scheduleRepeat.mockImplementation((cb: (time: number) => void) => {
      transport.callback = cb
      return 7
    })
  })

  it('una cassa fa scattare la pompa della traccia con le sue impostazioni', () => {
    expect(run([kick]).triggers).toEqual([{ trackId: 'bass', at: 10, pump }])
  })
  it('il charleston non fa scattare nulla', () => {
    expect(run([hat]).triggers).toEqual([])
  })
  it('la pompa spenta non scatta', () => {
    expect(run([kick]).triggers.map((t) => t.trackId)).not.toContain('off')
  })
  it('nessun evento: nessuno scatto', () => {
    expect(run([]).triggers).toEqual([])
  })
  it('due casse nello stesso step scattano due volte', () => {
    expect(run([kick, kick]).triggers).toHaveLength(2)
  })
  it('con lo swing scatta al tempo ritardato della cassa', () => {
    const r = run([kick], 1, { amount: 1, grid: 16 })
    expect(r.triggers[0].at).toBeCloseTo(10 + 0.5 * r.seconds)
  })
  it('sullo step pari con swing scatta sul tempo regolare', () => {
    expect(run([kick], 2, { amount: 1, grid: 16 }).triggers[0].at).toBe(10)
  })
  it('le note già in corso riprese dopo un salto non fanno scattare la pompa', () => {
    vi.mocked(sustainedNotesAt).mockReturnValueOnce([kick])
    expect(run([]).triggers).toEqual([])
  })
  it('lo scatto avviene una volta sola anche se la cassa è anche tra le note riprese', () => {
    vi.mocked(sustainedNotesAt).mockReturnValueOnce([kick])
    expect(run([kick]).triggers).toHaveLength(1)
  })
  it('una traccia mancante nel grafo non ferma la riproduzione', () => {
    const project = { bpm: 120, swing: { amount: 0, grid: 16 }, timeSignature: { beatsPerBar: 4, beatUnit: 4 }, tracks } as unknown as Project
    vi.mocked(eventsAtStep).mockReturnValue([kick])
    const onStep = vi.fn()
    const graph = { track: () => undefined } as unknown as AudioGraph
    scheduleSequencer(graph, { project: () => project, target: () => ({ mode: 'song' as const }), metronome: () => false, onStep }, null)
    transport.callback!(10)
    expect(onStep).toHaveBeenCalledWith(0, 10)
  })
})
