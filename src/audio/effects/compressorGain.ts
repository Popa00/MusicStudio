/**
 * Il compressore del browser (DynamicsCompressorNode) alza da solo il volume dopo aver compresso:
 * la specifica Web Audio applica un guadagno automatico pari a circa 0,6 × la riduzione che
 * subirebbe un suono a 0 dBFS. Con -18 dB e 3:1 sono circa +7 dB, che si sommavano al nostro
 * "Guadagno" (misurato: +3 dB dichiarati diventavano circa +10).
 * Qui lo si stima per toglierlo, così il Guadagno della scheda vale esattamente quello che dice.
 */
export function autoMakeupDb(threshold: number, ratio: number): number {
  const reductionAtFullScale = -threshold * (1 - 1 / ratio)
  return 0.6 * reductionAtFullScale
}

/** Il guadagno da dare dopo il compressore: quello scelto meno quello che il browser aggiunge da sé. */
export function outputGainDb(makeup: number, threshold: number, ratio: number): number {
  return makeup - autoMakeupDb(threshold, ratio)
}
