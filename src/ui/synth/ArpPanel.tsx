import { ARP_MAX_ATTACK, ARP_MAX_RELEASE } from '../../audio/instruments/synthOptions'
import { DEFAULT_ARP, type ArpMode, type ArpRate, type ArpSettings } from '../../music/arpeggio'
import type { SynthTrack } from '../../project/types'
import { setArp } from '../../state/actions/trackActions'
import { Slider } from '../controls/Slider'
import { PERCENT } from '../controls/valueUnits'
import { noFocus } from '../keepFocusOnMouseDown'
import { ChoiceRow } from './ChoiceRow'

const MODES: { value: ArpMode; label: string; hint: string }[] = [
  { value: 'up', label: '↑ Su', hint: 'Dalla nota più grave alla più acuta, poi riparte' },
  { value: 'down', label: '↓ Giù', hint: 'Dalla nota più acuta alla più grave, poi riparte' },
  { value: 'upDown', label: '↕ Su e giù', hint: 'Sale e poi scende, come un’onda' },
  { value: 'random', label: '🎲 A caso', hint: 'Ordine casuale, ma sempre lo stesso: si sente come si esporta' },
]

const RATES: { value: ArpRate; label: string; hint: string }[] = [
  { value: 1, label: 'Veloce', hint: 'Una nota per casella (sedicesimi): scintillante, da musica elettronica' },
  { value: 2, label: 'Media', hint: 'Una nota ogni due caselle (ottavi)' },
  { value: 4, label: 'Lenta', hint: 'Una nota per battito (quarti): calma' },
]

const OCTAVES = [
  { value: 1, label: '1', hint: 'Solo le note dell’accordo' },
  { value: 2, label: '2', hint: 'Ripete le note un’ottava più in alto: più ampio e pieno' },
  { value: 3, label: '3', hint: 'Ripete le note una e due ottave più in alto: ancora più ampio' },
]

/** L'arpeggio dello strumento: accende e regola il suonare gli accordi una nota alla volta. */
export function ArpPanel({ track }: { track: SynthTrack }) {
  const arp: ArpSettings = track.arp ?? DEFAULT_ARP
  const change = (changes: Partial<ArpSettings>) => setArp(track.id, changes)

  return (
    <section className="arp-panel" aria-label="Arpeggio">
      <div className="arp-panel__header">
        <h4>Arpeggio</h4>
        <button className="toggle button-small" aria-pressed={arp.on} onClick={() => change({ on: !arp.on })} {...noFocus}>
          {arp.on ? 'Acceso' : 'Spento'}
        </button>
      </div>
      <p className="hint">
        Suona le note degli accordi una alla volta, in fila, invece che tutte insieme. Le note nel piano roll non cambiano:
        spegnendolo torni all’accordo.
      </p>
      {arp.on && (
        <>
          <ChoiceRow label="Direzione" options={MODES} value={arp.mode} onChange={(mode) => change({ mode })} />
          <ChoiceRow label="Velocità" options={RATES} value={arp.rate} onChange={(rate) => change({ rate })} />
          <ChoiceRow label="Ottave" options={OCTAVES} value={arp.octaves} onChange={(octaves) => change({ octaves })} />
          <Slider
            label="Note lunghe"
            hint="Basso = note corte e staccate (pizzicate), alto = note legate una all'altra"
            value={arp.gate}
            min={0.1}
            max={1}
            step={0.05}
            unit={PERCENT}
            onChange={(gate) => change({ gate })}
          />
          {(track.synth.attack > ARP_MAX_ATTACK || track.synth.release > ARP_MAX_RELEASE) && (
            <p className="hint arp-panel__warning">
              Questo suono entra o sfuma lentamente: con l’arpeggio acceso l’app lo rende più corto, così ogni nota si sente e
              le note non si accavallano. Spegnendo l’arpeggio torna com’era.
            </p>
          )}
        </>
      )}
    </section>
  )
}
