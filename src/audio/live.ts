import * as Tone from 'tone'
import type { DrumVoiceId } from '../music/drumPattern'
import { DEFAULT_DRUM_VELOCITY } from '../music/velocity'
import { liveGraph } from './engine'

/** Suona una nota dal vivo sulla traccia (tastiera del PC, tasti del piano roll). */
export function previewNoteOn(trackId: string, pitch: number, velocity = 0.8): void {
  liveGraph()?.track(trackId)?.instrument.noteOn(pitch, velocity)
}

export function previewNoteOff(trackId: string, pitch: number): void {
  liveGraph()?.track(trackId)?.instrument.noteOff(pitch)
}

/** Nota breve di prova, es. quando si disegna una nota nel piano roll. */
export function previewNote(trackId: string, pitch: number, seconds = 0.25): void {
  previewNoteOn(trackId, pitch)
  setTimeout(() => previewNoteOff(trackId, pitch), seconds * 1000)
}

/** Fa sentire un suono della batteria (es. cliccando il suo nome nella griglia). */
export function previewDrum(trackId: string, voice: DrumVoiceId): void {
  const event = { kind: 'drum', trackId, voice, velocity: DEFAULT_DRUM_VELOCITY } as const
  liveGraph()?.track(trackId)?.instrument.play(event, Tone.now(), 0)
}

function meterDb(meter: { getValue: () => number | number[] } | undefined): number {
  const value = meter?.getValue()
  const db = Array.isArray(value) ? Math.max(...value) : (value ?? -Infinity)
  return Number.isFinite(db) ? db : -Infinity
}

/** Livello attuale della traccia in dB (per l'indicatore del mixer). */
export function trackLevelDb(trackId: string): number {
  return meterDb(liveGraph()?.track(trackId)?.meter)
}

export function masterLevelDb(): number {
  return meterDb(liveGraph()?.master.meter)
}

/** Di quanti dB sta abbassando ora un compressore della traccia (0 se non suona o non esiste). */
export function compressorReductionDb(trackId: string, effectId: string): number {
  const node = liveGraph()?.track(trackId)
  if (!node) return 0
  const index = node.track.effects.filter((e) => e.enabled).findIndex((e) => e.id === effectId)
  const reduction = node.effects[index]?.reductionDb?.() ?? 0
  return Number.isFinite(reduction) ? Math.min(0, reduction) : 0
}

/** Di quanti dB la "pompa" della traccia sta abbassando il volume adesso (0 = volume pieno). */
export function pumpReductionDb(trackId: string): number {
  // Il valore di adesso: `.value` direbbe quello di tra 0,1 s (l'anticipo di programmazione).
  const gain = liveGraph()?.track(trackId)?.pump.node.gain.getValueAtTime(Tone.immediate()) ?? 1
  const db = 20 * Math.log10(gain)
  return Number.isFinite(db) ? Math.min(0, db) : 0
}
