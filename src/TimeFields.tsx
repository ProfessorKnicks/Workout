type TimeParts = { hour: number; minute: number; period: 'AM' | 'PM' }

export function currentTimeLabel() {
  const now = new Date()
  return `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')} ${now.getHours() < 12 ? 'AM' : 'PM'}`
}

function parseTime(value: string): TimeParts {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i)
  if (!match) {
    const now = new Date()
    return { hour: now.getHours() % 12 || 12, minute: now.getMinutes(), period: now.getHours() < 12 ? 'AM' : 'PM' }
  }
  const rawHour = Number(match[1])
  const minute = Math.min(59, Math.max(0, Number(match[2])))
  const explicitPeriod = match[3]?.toUpperCase() as TimeParts['period'] | undefined
  if (explicitPeriod) return { hour: Math.min(12, Math.max(1, rawHour)), minute, period: explicitPeriod }
  const hour24 = Math.min(23, Math.max(0, rawHour))
  return { hour: hour24 % 12 || 12, minute, period: hour24 < 12 ? 'AM' : 'PM' }
}

export function to24HourTime(value: string) {
  const { hour, minute, period } = parseTime(value)
  const hour24 = hour % 12 + (period === 'PM' ? 12 : 0)
  return `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export function TimeFields({ label, value, onChange, className = 'form-field' }: { label: string; value: string; onChange: (value: string) => void; className?: string }) {
  const parts = parseTime(value)
  const update = (next: Partial<TimeParts>) => {
    const result = { ...parts, ...next }
    onChange(`${result.hour}:${String(result.minute).padStart(2, '0')} ${result.period}`)
  }
  return <div className={`${className} time-fields`}>
    <span>{label}</span>
    <div className="time-field-controls">
      <select aria-label={`${label} hour`} value={parts.hour} onChange={event => update({ hour: Number(event.target.value) })}>
        {Array.from({ length: 12 }, (_, index) => index + 1).map(hour => <option key={hour} value={hour}>{hour}</option>)}
      </select>
      <span className="time-field-colon">:</span>
      <select aria-label={`${label} minutes`} value={parts.minute} onChange={event => update({ minute: Number(event.target.value) })}>
        {Array.from({ length: 60 }, (_, minute) => <option key={minute} value={minute}>{String(minute).padStart(2, '0')}</option>)}
      </select>
      <select aria-label={`${label} AM or PM`} value={parts.period} onChange={event => update({ period: event.target.value as TimeParts['period'] })}>
        <option value="AM">AM</option><option value="PM">PM</option>
      </select>
    </div>
  </div>
}
