import * as Tone from 'tone'
import { outputGainDb } from './compressorGain'
import type { EffectNode, SettingsOf } from './types'

/**
 * Compressore del browser (DynamicsCompressorNode) seguito dal guadagno d'uscita ("makeup").
 * Dice anche quanto sta abbassando, per mostrarlo nella scheda dell'effetto.
 */
export function createCompressor(settings: SettingsOf<'compressor'>): EffectNode {
  const compressor = new Tone.Compressor({
    threshold: settings.threshold,
    ratio: settings.ratio,
    attack: settings.attack,
    release: settings.release,
    knee: settings.knee,
  })
  const makeup = new Tone.Gain(outputGainDb(settings.makeup, settings.threshold, settings.ratio), 'decibels')
  compressor.connect(makeup)

  return {
    input: compressor,
    output: makeup,
    ready: Promise.resolve(),
    reductionDb: () => compressor.reduction,
    update: (s) => {
      if (s.type !== 'compressor') return
      compressor.threshold.rampTo(s.threshold, 0.05)
      compressor.ratio.rampTo(s.ratio, 0.05)
      compressor.attack.rampTo(s.attack, 0.05)
      compressor.release.rampTo(s.release, 0.05)
      compressor.knee.rampTo(s.knee, 0.05)
      makeup.gain.rampTo(outputGainDb(s.makeup, s.threshold, s.ratio), 0.05)
    },
    dispose: () => {
      compressor.dispose()
      makeup.dispose()
    },
  }
}
