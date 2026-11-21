import type { SwingGrid } from '../../music/swing'
import { changeSwing } from '../../state/actions/projectActions'
import { useProjectStore } from '../../state/projectStore'
import { EditableValue } from '../controls/EditableValue'
import { PERCENT } from '../controls/valueUnits'
import { noFocus } from '../keepFocusOnMouseDown'

const GRIDS: { grid: SwingGrid; label: string; title: string }[] = [
  { grid: 8, label: '1/8', title: 'Ondeggiano i colpi a metà di ogni battito (charleston "una casella sì e una no"): il più comune' },
  { grid: 16, label: '1/16', title: 'Ondeggiano i colpi più fitti, una casella sì e una no (charleston veloci, house)' },
]

/** Swing: 0% = regolare come un metronomo; alzandolo i colpi "in mezzo" arrivano più tardi ("lungo-corto"). */
export function SwingControl() {
  const swing = useProjectStore((s) => s.project.swing)

  return (
    <div className="transport__swing">
      <label title='Swing: ritarda un po&apos; i colpi "in mezzo" e il ritmo "ondeggia" (lungo-corto). 0% = regolare. Tipico di hip-hop, lo-fi, jazz'>
        <span>Swing</span>
        <input type="range" min={0} max={100} value={Math.round(swing.amount * 100)} onChange={(e) => changeSwing({ amount: Number(e.target.value) / 100 })} />
      </label>
      <EditableValue className="transport__swing-value" value={swing.amount} min={0} max={1} unit={PERCENT} label="Swing" onChange={(amount) => changeSwing({ amount })} />
      <div className="transport__mode" role="group" aria-label="Su quali colpi agisce lo swing">
        {GRIDS.map(({ grid, label, title }) => (
          <button key={grid} className="toggle button-small" aria-pressed={swing.grid === grid} onClick={() => changeSwing({ grid })} title={title} {...noFocus}>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
