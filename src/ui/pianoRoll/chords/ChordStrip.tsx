import { chordKey, chordName, diatonicChord, romanNumeral } from '../../../music/chordBuilder'
import { toggleChordSeventh, toggleChordStamp } from '../../../state/actions/chordActions'
import { useProjectStore } from '../../../state/projectStore'
import { useUiStore, type ChordLength } from '../../../state/uiStore'
import { noFocus } from '../../keepFocusOnMouseDown'

const LENGTHS: { value: ChordLength; label: string }[] = [
  { value: 'bar', label: '1 battuta' },
  { value: 'half', label: '½ battuta' },
  { value: 'beat', label: '1 battito' },
]

const DEGREES = [0, 1, 2, 3, 4, 5, 6]

/**
 * Gli accordi "di casa" della scala del brano: si sceglie un accordo (lo si sente) e poi, cliccando
 * nella griglia, lo si mette intero dove si clicca. Nome grande, sigla con i numeri romani piccola.
 */
export function ChordStrip({ trackId }: { trackId: string }) {
  const scale = useProjectStore((s) => s.project.scale)
  const stamp = useUiStore((s) => s.chordStamp)
  const seventh = useUiStore((s) => s.chordSeventh)
  const length = useUiStore((s) => s.chordLength)
  const set = useUiStore((s) => s.set)
  const { tonic, mode } = chordKey(scale)

  return (
    <div className="chord-strip">
      <div className="chord-strip__chords" role="group" aria-label="Accordi della scala">
        {DEGREES.map((degree) => {
          const spec = diatonicChord(tonic, mode, degree, seventh)
          const name = chordName(spec)
          return (
            <button
              key={degree}
              className="toggle chord-strip__chord"
              aria-pressed={stamp === degree}
              onClick={() => toggleChordStamp(trackId, degree)}
              title={stamp === degree ? 'Clicca di nuovo (o premi Esc) per tornare a disegnare note singole' : `Scegli ${name}, poi clicca nella griglia dove vuoi metterlo`}
              {...noFocus}
            >
              <span className="chord-strip__name">{name}</span>
              <span className="chord-strip__roman">{romanNumeral(degree, spec)}</span>
            </button>
          )
        })}
      </div>
      <div className="chord-strip__options">
        <button
          className="toggle button-small"
          aria-pressed={seventh}
          onClick={() => toggleChordSeventh(trackId)}
          title="Aggiunge una quarta nota (la settima) agli accordi che metti da ora in poi: suono più morbido e sognante, da lo-fi e jazz"
          {...noFocus}
        >
          ✨ Più colore
        </button>
        <span className="chord-strip__lengths" role="group" aria-label="Durata dell'accordo">
          <span className="chord-strip__label">Durata</span>
          {LENGTHS.map(({ value, label }) => (
            <button key={value} className="toggle button-small" aria-pressed={length === value} onClick={() => set({ chordLength: value })} {...noFocus}>
              {label}
            </button>
          ))}
        </span>
      </div>
      <p className="hint">
        {stamp === null
          ? 'Gli accordi che stanno bene con la scala del brano: scegline uno per sentirlo, poi clicca nella griglia per metterlo.'
          : "Clicca nella griglia: l'accordo intero appare dove clicchi (la nota più bassa sulla riga scelta). Clicca di nuovo il suo pulsante (o premi Esc) per tornare alle note singole."}
      </p>
    </div>
  )
}
