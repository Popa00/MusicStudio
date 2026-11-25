import { noFocus } from '../keepFocusOnMouseDown'

interface Option<T> {
  value: T
  label: string
  hint?: string
}

interface Props<T> {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

/** Una riga di pulsanti a scelta singola, con un'etichetta davanti. */
export function ChoiceRow<T extends string | number>({ label, options, value, onChange }: Props<T>) {
  return (
    <div className="choice-row" role="group" aria-label={label}>
      <span className="choice-row__label">{label}</span>
      <span className="choice-row__options">
        {options.map((option) => (
          <button key={option.value} className="toggle button-small" aria-pressed={option.value === value} title={option.hint} onClick={() => onChange(option.value)} {...noFocus}>
            {option.label}
          </button>
        ))}
      </span>
    </div>
  )
}
