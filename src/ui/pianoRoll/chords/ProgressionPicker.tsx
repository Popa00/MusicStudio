import { PROGRESSIONS, resolveProgression } from '../../../music/progressions'
import { applyProgression } from '../../../state/actions/chordActions'
import { useProjectStore } from '../../../state/projectStore'
import { noFocus } from '../../keepFocusOnMouseDown'

/**
 * Giri di accordi pronti: nome che dice l'emozione in grande, sigla e accordi (nella scala del brano)
 * in piccolo. Un clic scrive il giro nel pattern, un accordo per battuta.
 */
export function ProgressionPicker({ trackId, patternId }: { trackId: string; patternId: string }) {
  const scale = useProjectStore((s) => s.project.scale)

  return (
    <div className="progressions">
      <p className="hint">
        Un clic scrive il giro nel pattern al posto delle note che c'erano (Ctrl+Z per tornare indietro): un accordo per battuta, con
        le note già sistemate perché passino morbide da un accordo all'altro.
      </p>
      <div className="progressions__grid">
        {PROGRESSIONS.map((progression) => {
          const chords = resolveProgression(progression, scale)
          return (
            <button
              key={progression.id}
              className="progressions__card button-secondary"
              onClick={() => applyProgression(trackId, patternId, progression.id)}
              title={`Generi: ${progression.genres}`}
              {...noFocus}
            >
              <span className="progressions__name">{progression.name}</span>
              <span className="progressions__roman">{chords.map((c) => c.roman).join(' – ')}</span>
              <span className="progressions__chords">{chords.map((c) => c.name).join(' – ')}</span>
              <span className="progressions__mood">{progression.mood}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
