import { PUMP_PRESETS, type PumpSettings } from '../../music/pump'
import type { Track } from '../../project/types'
import { DECIBELS, SECONDS } from '../controls/valueUnits'
import { Slider } from '../controls/Slider'
import { noFocus } from '../keepFocusOnMouseDown'

type Change = (changes: Partial<PumpSettings>) => void

/** Quale traccia fa scattare la pompa (sidechain input). */
export function PumpSourceSelect({ pump, sources, onChange }: { pump: PumpSettings; sources: Track[]; onChange: Change }) {
  return (
    <label className="slider" title="Sidechain input: quale traccia fa scattare la pompa. Da una batteria contano solo le casse">
      <span className="slider__label">Comandata da</span>
      <select value={pump.source ?? ''} onChange={(e) => onChange({ source: e.target.value || null })}>
        <option value="">Tutte le casse del brano</option>
        {sources.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
            {s.kind === 'drums' ? ' (solo le casse)' : ' (ogni nota)'}
          </option>
        ))}
      </select>
    </label>
  )
}

/** Valori pronti per genere. */
export function PumpPresets({ onChange }: { onChange: Change }) {
  return (
    <div className="pump-panel__presets" role="group" aria-label="Valori pronti per genere">
      <span className="slider__label">Pronti</span>
      {PUMP_PRESETS.map((p) => (
        <button key={p.name} className="button-small button-secondary" title={p.description} onClick={() => onChange(p.settings)} {...noFocus}>
          {p.name}
        </button>
      ))}
    </div>
  )
}

/** Profondità, attacco e rilascio. */
export function PumpSliders({ pump, onChange }: { pump: PumpSettings; onChange: Change }) {
  return (
    <>
      <Slider
        label="Profondità"
        hint="Depth: di quanto scende il volume a ogni cassa. -2/-4 dB appena percettibile, -10 dB e oltre pompa evidente"
        value={-pump.depth}
        min={-30}
        max={0}
        step={0.5}
        unit={DECIBELS}
        onChange={(v) => onChange({ depth: -v })}
      />
      <Slider label="Attacco" hint="Attack: quanto ci mette a scendere. Pochi millisecondi: a zero si sentirebbe un clic" value={pump.attack} min={0.001} max={0.05} scale="log" unit={SECONDS} onChange={(attack) => onChange({ attack })} />
      <Slider label="Rilascio" hint="Release: quanto ci mette a tornare al volume pieno. Corto = pompa secca, lungo = respiro lento" value={pump.release} min={0.02} max={1} scale="log" unit={SECONDS} onChange={(release) => onChange({ release })} />
    </>
  )
}
