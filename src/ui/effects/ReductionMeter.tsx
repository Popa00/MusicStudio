import { useEffect, useRef } from 'react'

const HINT = 'Gain reduction: di quanto il compressore sta abbassando il volume adesso. Tra -2 e -6 dB è un uso normale; sempre oltre -10 dB schiaccia molto'

/** Fino a quanti dB di riduzione arriva la barra. */
const FULL_SCALE_DB = 20

/**
 * Quanto sta abbassando in questo momento un compressore o la pompa (gain reduction). Si aggiorna a ogni
 * fotogramma scrivendo direttamente sugli elementi, senza far ridisegnare React.
 */
interface Props {
  /** Riduzione attuale in dB (0 o negativa). */
  read: () => number
  label?: string
  hint?: string
}

export function ReductionMeter({ read, label = 'Riduzione', hint = HINT }: Props) {
  const bar = useRef<HTMLDivElement>(null)
  const value = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let frame = 0
    const update = () => {
      const db = read()
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, -db / FULL_SCALE_DB)})`
      if (value.current) value.current.textContent = db < -0.05 ? `${db.toFixed(1)} dB` : '0 dB'
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [read])

  return (
    <div className="reduction" title={hint}>
      <span className="reduction__label">{label}</span>
      <div className="reduction__track">
        <div className="reduction__bar" ref={bar} />
      </div>
      <span className="reduction__value" ref={value}>
        0 dB
      </span>
    </div>
  )
}
