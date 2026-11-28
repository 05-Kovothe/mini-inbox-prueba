const colombiaFormatter = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
})

/**
 * El proveedor de WhatsApp maneja las fechas como "dd/mm/yyyy HH:mm" en hora de Colombia.
 * Usamos el mismo formato para que todo sea consistente.
 *
 * Se formatea explícitamente en America/Bogota para no depender de la zona horaria
 * del servidor (en la nube suele ser UTC, lo que dejaría los mensajes nuevos 5 horas adelantados).
 */
export const formatProviderDate = (date: Date): string => {
  const parts = Object.fromEntries(
    colombiaFormatter.formatToParts(date).map((part) => [part.type, part.value])
  )
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`
}

const PROVIDER_DATE_REGEX = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/

/**
 * Convierte una fecha del proveedor ("dd/mm/yyyy HH:mm", hora de Colombia) en un Date.
 * Colombia está siempre en UTC-5 (no tiene horario de verano).
 */
export const parseProviderDate = (value: string): Date => {
  const match = PROVIDER_DATE_REGEX.exec(value)
  if (!match) throw new Error(`Fecha con formato inválido: "${value}"`)
  const [, day, month, year, hours, minutes] = match
  return new Date(`${year}-${month}-${day}T${hours}:${minutes}:00-05:00`)
}
