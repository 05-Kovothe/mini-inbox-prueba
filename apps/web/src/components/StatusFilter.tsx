import type { ConversationFilter } from '@mini-inbox/types'

const OPTIONS: { value: ConversationFilter; label: string }[] = [
  { value: 'open', label: 'Abiertas' },
  { value: 'resolved', label: 'Resueltas' },
  { value: 'all', label: 'Todas' }
]

type Props = { value: ConversationFilter; onChange: (value: ConversationFilter) => void }

export const StatusFilter = ({ value, onChange }: Props) => (
  <div
    className="status-filter"
    role="group"
    aria-label="Filtrar por estado"
  >
    {OPTIONS.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={value === option.value}
        className={value === option.value ? 'filter-button active' : 'filter-button'}
        onClick={() => onChange(option.value)}
      >
        {option.label}
      </button>
    ))}
  </div>
)
