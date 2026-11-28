import type { Conversation } from '@mini-inbox/types'

import { parseProviderDate } from '../lib/dates.ts'

const toTime = (providerDate: string) => parseProviderDate(providerDate).getTime()

/**
 * Ordena las conversaciones de la más reciente a la más antigua.
 *
 * Las fechas vienen como texto "dd/mm/yyyy HH:mm", así que no se pueden comparar
 * como strings (el día quedaría por encima del mes y del año): se convierten a fecha real.
 */
export const sortByLastMessage = (conversations: Conversation[]): Conversation[] =>
  [...conversations].sort((a, b) => toTime(b.lastMessageAt) - toTime(a.lastMessageAt))
