import { useState } from 'react'
import { noFocus } from '../../keepFocusOnMouseDown'
import { ChordStrip } from './ChordStrip'
import { ProgressionPicker } from './ProgressionPicker'

type View = 'chords' | 'progressions'

/** Il riquadro "Accordi": un accordo alla volta (striscia) oppure un giro intero già pronto. */
export function ChordPanel({ trackId, patternId }: { trackId: string; patternId: string }) {
  const [view, setView] = useState<View>('chords')

  return (
    <section className="chord-panel" aria-label="Accordi">
      <div className="chord-panel__header">
        <h4>Accordi</h4>
        <div className="chord-panel__tabs" role="group" aria-label="Come aggiungere gli accordi">
          <button className="toggle button-small" aria-pressed={view === 'chords'} onClick={() => setView('chords')} {...noFocus}>
            Un accordo alla volta
          </button>
          <button className="toggle button-small" aria-pressed={view === 'progressions'} onClick={() => setView('progressions')} {...noFocus}>
            🎼 Giri pronti
          </button>
        </div>
      </div>
      {view === 'chords' ? <ChordStrip trackId={trackId} /> : <ProgressionPicker trackId={trackId} patternId={patternId} />}
    </section>
  )
}
