import * as Tone from 'tone'
import type { PumpSettings } from '../../music/pump'

/** Il volume della "pompa" di una traccia: un guadagno che a ogni cassa scende e poi risale. */
export interface Pump {
  readonly node: Tone.Gain
  /** Abbassa il volume al momento `time` (tempo dell'audio) e lo fa risalire. */
  trigger: (time: number, settings: PumpSettings) => void
  /** Volume pieno subito, senza discese in programma (pompa spenta). */
  reset: () => void
  dispose: () => void
}

export function createPump(): Pump {
  const node = new Tone.Gain(1)
  const gain = node.gain

  return {
    node,
    trigger: (time, { depth, attack, release }) => {
      const floor = Tone.dbToGain(-depth)
      // Si parte dal volume di quel momento (anche se stava ancora risalendo): niente salti, niente clic.
      gain.cancelAndHoldAtTime(time)
      gain.linearRampToValueAtTime(floor, time + attack)
      // Risalita esponenziale: suona più naturale di una retta.
      gain.exponentialRampToValueAtTime(1, time + attack + release)
    },
    reset: () => {
      // Da adesso (non da now(), che è già 0,1 s avanti): si ferma dove è e risale in 10 ms, senza scatti.
      const t = Tone.immediate()
      gain.cancelAndHoldAtTime(t)
      gain.linearRampToValueAtTime(1, t + 0.01)
    },
    dispose: () => node.dispose(),
  }
}
