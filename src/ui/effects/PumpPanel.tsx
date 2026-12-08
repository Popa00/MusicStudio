import { useCallback } from 'react'
import { pumpReductionDb } from '../../audio/live'
import { DEFAULT_PUMP, pumpSources, releaseTooLong, type PumpSettings } from '../../music/pump'
import type { Track } from '../../project/types'
import { setPump } from '../../state/actions/trackActions'
import { useProjectStore } from '../../state/projectStore'
import { noFocus } from '../keepFocusOnMouseDown'
import { PumpPresets, PumpSliders, PumpSourceSelect } from './PumpControls'
import { ReductionMeter } from './ReductionMeter'

const METER_HINT = 'Di quanto la pompa sta abbassando il volume in questo momento: con la musica in Play la barra deve saltare a ogni cassa'

/**
 * La "Pompa" (sidechain) della traccia: a ogni colpo di cassa il volume scende e risale.
 * Tipica di house ed EDM; in piccole dosi fa solo spazio alla cassa.
 */
export function PumpPanel({ track }: { track: Track }) {
  const project = useProjectStore((s) => s.project)
  const pump: PumpSettings = track.pump ?? DEFAULT_PUMP
  const change = (changes: Partial<PumpSettings>) => setPump(track.id, changes)
  const read = useCallback(() => pumpReductionDb(track.id), [track.id])

  return (
    <section className="effect-card pump-panel" aria-label="Pompa (sidechain)">
      <header className="effect-card__header">
        <button className="toggle button-small" aria-pressed={pump.on} onClick={() => change({ on: !pump.on })} {...noFocus}>
          {pump.on ? 'Acceso' : 'Spento'}
        </button>
        <strong>Pompa (sidechain)</strong>
      </header>
      <p className="hint">
        A ogni colpo di cassa il volume di questa traccia scende e poi risale: il suono “respira” a tempo (house, EDM) e la
        cassa si sente meglio. Si usa su basso, pad e accordi, non sulla batteria.
      </p>
      {pump.on && (
        <>
          <PumpSourceSelect pump={pump} sources={pumpSources(project, track.id)} onChange={change} />
          <PumpPresets onChange={change} />
          <PumpSliders pump={pump} onChange={change} />
          <ReductionMeter read={read} label="Adesso" hint={METER_HINT} />
          <p className="hint">
            Non la senti? Su un suono di sottofondo basso è difficile: prova la traccia in assolo (S nel mixer), alza la Profondità a
            -15 dB o mettila sul basso.
          </p>
          {releaseTooLong(pump.release, project.bpm) && (
            <p className="hint pump-panel__warning">
              Con {project.bpm} BPM il rilascio è più lungo dello spazio tra due battiti: se la cassa suona a ogni battito il
              volume non torna mai pieno. Accorcialo un po’.
            </p>
          )}
        </>
      )}
    </section>
  )
}
