import { describe, expect, it } from 'vitest'

import { formatProviderDate, parseProviderDate } from './dates.ts'

describe('parseProviderDate', () => {
  it('interpreta "dd/mm/yyyy HH:mm" como hora de Colombia (UTC-5)', () => {
    expect(parseProviderDate('18/11/2026 16:40').toISOString()).toBe('2026-11-18T21:40:00.000Z')
  })

  it('ordena bien fechas que como texto quedarían al revés', () => {
    const october = parseProviderDate('28/10/2026 11:00').getTime()
    const november = parseProviderDate('18/11/2026 09:10').getTime()
    expect(november).toBeGreaterThan(october)
  })

  it('lanza un error si el formato no es el del proveedor', () => {
    expect(() => parseProviderDate('2026-11-18 16:40')).toThrow('Fecha con formato inválido')
  })
})

describe('formatProviderDate', () => {
  it('formatea en hora de Colombia sin importar la zona horaria del servidor', () => {
    expect(formatProviderDate(new Date('2026-11-18T21:40:00Z'))).toBe('18/11/2026 16:40')
    expect(formatProviderDate(new Date('2026-01-05T03:07:00Z'))).toBe('04/01/2026 22:07')
  })

  it('produce un texto que parseProviderDate puede leer de vuelta', () => {
    const formatted = formatProviderDate(new Date())
    expect(() => parseProviderDate(formatted)).not.toThrow()
  })
})
