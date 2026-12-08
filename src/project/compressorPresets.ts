import type { EffectSettings } from './types'

type CompressorValues = Omit<Extract<EffectSettings, { type: 'compressor' }>, 'id' | 'type' | 'enabled'>

/**
 * Punti di partenza per il compressore (valori proposti in docs/research/13, da ritoccare a orecchio).
 * Il primo è quello con cui l'effetto viene aggiunto. Il guadagno ("makeup") di ognuno è tarato con
 * `npm run audio:check` perché, acceso, suoni forte quanto spento: il confronto resta onesto.
 */
export const COMPRESSOR_PRESETS: { name: string; description: string; settings: CompressorValues }[] = [
  {
    name: 'Compatta',
    description: 'Uso generale (basso, accordi, melodia): volume più regolare e presente',
    settings: { threshold: -18, ratio: 3, attack: 0.01, release: 0.12, knee: 6, makeup: 4 },
  },
  {
    name: 'Colla',
    description: 'Leggerissima (2:1): tiene insieme il suono senza che si senta il compressore',
    settings: { threshold: -12, ratio: 2, attack: 0.03, release: 0.2, knee: 10, makeup: 2 },
  },
  {
    name: 'Botta',
    description: 'Per batteria e percussioni: attacco lento, così il colpo iniziale passa e risalta',
    settings: { threshold: -20, ratio: 4, attack: 0.03, release: 0.1, knee: 4, makeup: 5 },
  },
  {
    name: 'Basso lento',
    description: 'Per bassi: attacco di 25 ms che lascia passare l’inizio della nota',
    settings: { threshold: -20, ratio: 4, attack: 0.025, release: 0.15, knee: 6, makeup: 5.5 },
  },
  {
    name: 'Schiaccia',
    description: 'Molto forte (8:1): suono piatto e aggressivo, da usare con attenzione',
    settings: { threshold: -28, ratio: 8, attack: 0.003, release: 0.08, knee: 2, makeup: 14 },
  },
]
