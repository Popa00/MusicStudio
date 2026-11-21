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

import { eventsAtStep } from '../music/schedule'
import { stepSeconds } from '../music/timing'
import { scheduleSequencer } from './sequencer'
import type { AudioGraph } from './graph/graph'
import type { Project } from '../project/types'

function run(swing: { amount: number; grid: 8 | 16 }, step: number, bpm = 120, timeSignature = { beatsPerBar: 4, beatUnit: 4 }, tracks: unknown[] = []) {
  const project = { bpm, swing, timeSignature, tracks } as unknown as Project
  transport.getTicksAtTime.mockReturnValue(step * (transport.PPQ / 4))
  vi.mocked(eventsAtStep).mockReturnValue([{ trackId: 'a' }] as never)
  const playTimes: number[] = []
  const ticks: number[] = []
  const onSteps: number[] = []
  const graph = { track: () => ({ instrument: { play: (_e: unknown, t: number) => playTimes.push(t) } }) } as unknown as AudioGraph
  const metronome = { tick: (_s: number, _ts: unknown, t: number) => ticks.push(t) }
  const source = {
    project: () => project,
    target: () => ({ mode: 'song' as const }),
    metronome: () => true,
    onStep: (_s: number, t: number) => onSteps.push(t),
  }
  scheduleSequencer(graph, source, metronome as never)
  transport.callback!(10)
  return { playTimes, ticks, onSteps, seconds: stepSeconds(bpm) }
}

describe('scheduleSequencer: swing', () => {
  beforeEach(() => {
    vi.mocked(eventsAtStep).mockReset()
    transport.scheduleRepeat.mockImplementation((cb: (time: number) => void) => {
      transport.callback = cb
      return 7
    })
  })

  it('lo step dispari con swing 1 su 16 suona mezzo step dopo', () => {
    const r = run({ amount: 1, grid: 16 }, 1)
    expect(r.playTimes[0]).toBeCloseTo(10 + 0.5 * r.seconds)
  })
  it('metronomo e onStep ricevono il tempo regolare', () => {
    const r = run({ amount: 1, grid: 16 }, 1)
    expect(r.ticks).toEqual([10])
    expect(r.onSteps).toEqual([10])
  })
  it('lo step pari suona sul tempo regolare', () => {
    expect(run({ amount: 1, grid: 16 }, 2).playTimes).toEqual([10])
  })
  it('senza swing tutto suona sul tempo regolare', () => {
    expect(run({ amount: 0, grid: 8 }, 1).playTimes).toEqual([10])
  })
  it('in 7/8 il primo battito di ogni battuta resta al suo posto', () => {
    const sevenEight = { beatsPerBar: 7, beatUnit: 8 }
    // La seconda battuta comincia allo step 14 (14 % 4 = 2: contando dall'inizio sarebbe "in mezzo").
    expect(run({ amount: 1, grid: 8 }, 14, 120, sevenEight).playTimes).toEqual([10])
    const r = run({ amount: 1, grid: 8 }, 16, 120, sevenEight)
    expect(r.playTimes[0]).toBeCloseTo(10 + r.seconds)
  })
  it('le note già in corso, riprese dopo un salto, ripartono senza ritardo', () => {
    vi.mocked(sustainedNotesAt).mockReturnValueOnce([{ trackId: 'b' }] as never)
    const r = run({ amount: 1, grid: 16 }, 1)
    expect(r.playTimes[0]).toBeCloseTo(10 + 0.5 * r.seconds)
    expect(r.playTimes[1]).toBe(10)
  })
  it('ogni traccia segue lo swing quanto dice il suo mixer', () => {
    const tracks = (follow: number) => [{ id: 'a', mixer: { swing: follow } }]
    const half = run({ amount: 1, grid: 16 }, 1, 120, undefined, tracks(0.5))
    expect(half.playTimes[0]).toBeCloseTo(10 + 0.25 * half.seconds)
    expect(run({ amount: 1, grid: 16 }, 1, 120, undefined, tracks(0)).playTimes).toEqual([10])
  })
  it('il ritardo scala con il BPM', () => {
    const slow = run({ amount: 1, grid: 16 }, 1, 60)
    const fast = run({ amount: 1, grid: 16 }, 1, 240)
    expect(slow.playTimes[0] - 10).toBeCloseTo(0.5 * slow.seconds)
    expect(fast.playTimes[0] - 10).toBeCloseTo(0.5 * fast.seconds)
  })
})
