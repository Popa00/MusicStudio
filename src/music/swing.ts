/**
 * Swing: i colpi "in mezzo" arrivano un po' più tardi, così il ritmo diventa "lungo-corto, lungo-corto"
 * invece di "uguale-uguale". I colpi sui battiti restano dove sono.
 *
 * - `grid: 8`: ondeggiano gli ottavi (il colpo a metà di ogni battito, step 2 di 4); i sedicesimi
 *   in mezzo si spostano di metà, così l'ordine dei colpi resta lo stesso.
 * - `grid: 16`: ondeggiano i sedicesimi (uno step sì e uno no).
 *
 * `amount` va da 0 (regolare) a 1 (molto ondeggiante: il colpo in mezzo arriva ai 3/4 della coppia,
 * come il 75% di una drum machine MPC). Il 2/3 "da terzina", tipico del jazz, è a circa 0,67.
 */
export type SwingGrid = 8 | 16

export interface Swing {
  amount: number
  grid: SwingGrid
}

export const NO_SWING: Swing = { amount: 0, grid: 8 }

/** Ritardo dello step, in frazioni di step (0 = nessun ritardo). */
export function swingDelaySteps(step: number, swing: Swing): number {
  const amount = Math.min(1, Math.max(0, Number.isFinite(swing.amount) ? swing.amount : 0))
  if (amount === 0) return 0
  const unit = swing.grid === 8 ? 2 : 1
  const pair = 2 * unit
  const position = ((step % pair) + pair) % pair
  const maxDelay = (amount * unit) / 2
  // Spostamento "a triangolo": 0 sul battito, massimo sul colpo in mezzo, di nuovo 0 al battito dopo.
  const distance = position <= unit ? position : pair - position
  return (distance / unit) * maxDelay
}
