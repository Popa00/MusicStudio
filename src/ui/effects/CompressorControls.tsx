import { useCallback } from 'react'
import { compressorReductionDb } from '../../audio/live'
import { COMPRESSOR_PRESETS } from '../../project/compressorPresets'
import type { EffectSettings } from '../../project/types'
import { DECIBELS, RATIO, SECONDS } from '../controls/valueUnits'
import { Slider } from '../controls/Slider'
import { ReductionMeter } from './ReductionMeter'

type Compressor = Extract<EffectSettings, { type: 'compressor' }>

interface Props {
  trackId: string
  effect: Compressor
  onChange: (changes: Partial<EffectSettings>) => void
}

/** Le manopole del compressore, con i nomi tecnici e una spiegazione semplice passando il mouse. */
export function CompressorControls({ trackId, effect, onChange }: Props) {
  const read = useCallback(() => compressorReductionDb(trackId, effect.id), [trackId, effect.id])
  return (
    <>
      <label className="slider" title="Valori di partenza già pronti: poi si ritoccano le manopole">
        <span className="slider__label">Preset</span>
        <select
          className="compressor__preset"
          value=""
          onChange={(e) => {
            const preset = COMPRESSOR_PRESETS.find((p) => p.name === e.target.value)
            if (preset) onChange(preset.settings)
          }}
        >
          <option value="" disabled>
            Scegli un punto di partenza…
          </option>
          {COMPRESSOR_PRESETS.map((p) => (
            <option key={p.name} value={p.name} title={p.description}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <Slider label="Soglia" hint="Threshold: il compressore interviene solo quando il suono supera questo livello. Più bassa = interviene più spesso" value={effect.threshold} min={-60} max={0} step={0.5} unit={DECIBELS} onChange={(threshold) => onChange({ threshold })} />
      <Slider label="Rapporto" hint="Ratio: quanto abbassa ciò che supera la soglia. 2:1 delicato, 4:1 deciso, 10:1 e oltre quasi un limitatore" value={effect.ratio} min={1} max={20} scale="log" unit={RATIO} onChange={(ratio) => onChange({ ratio })} />
      <Slider label="Attacco" hint="Attack: quanto ci mette a intervenire. Corto = schiaccia anche l'inizio dei colpi; più lungo (20-30 ms) lascia passare la 'botta'" value={effect.attack} min={0.001} max={1} scale="log" unit={SECONDS} onChange={(attack) => onChange({ attack })} />
      <Slider label="Rilascio" hint="Release: quanto ci mette a lasciare andare dopo che il suono scende. Troppo lungo = il volume resta basso" value={effect.release} min={0.01} max={1} scale="log" unit={SECONDS} onChange={(release) => onChange({ release })} />
      <Slider label="Knee" hint="Ginocchio: quanto è morbido il passaggio intorno alla soglia. 0 = netto, valori alti = graduale e meno udibile" value={effect.knee} min={0} max={40} step={0.5} unit={DECIBELS} onChange={(knee) => onChange({ knee })} />
      <Slider label="Guadagno" hint="Makeup: alza il volume dopo la compressione, per recuperare quello che il compressore ha tolto" value={effect.makeup} min={0} max={24} step={0.5} unit={DECIBELS} onChange={(makeup) => onChange({ makeup })} />
      <ReductionMeter read={read} />
    </>
  )
}
