const pad = (value: number) => String(value).padStart(2, '0')

/**
 * El proveedor de WhatsApp maneja las fechas como "dd/mm/yyyy HH:mm".
 * Usamos el mismo formato para que todo sea consistente.
 */
export const formatProviderDate = (date: Date): string => {
  const day = pad(date.getDate())
  const month = pad(date.getMonth() + 1)
  const hours = pad(date.getHours())
  const minutes = pad(date.getMinutes())
  return `${day}/${month}/${date.getFullYear()} ${hours}:${minutes}`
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
