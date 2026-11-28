import { useState } from 'react'

import { conversationFilterSchema, type ConversationFilter } from '@mini-inbox/types'

const URL_PARAM = 'estado'
const DEFAULT_FILTER: ConversationFilter = 'open'

const readFilterFromUrl = (): ConversationFilter => {
  const value = new URLSearchParams(window.location.search).get(URL_PARAM)
  const parsed = conversationFilterSchema.safeParse(value)
  return parsed.success ? parsed.data : DEFAULT_FILTER
}

/**
 * Filtro de la bandeja guardado en la URL (?estado=open|resolved|all),
 * para que se mantenga al recargar la página y se pueda compartir el enlace.
 */
export const useStatusFilter = () => {
  const [filter, setFilterState] = useState<ConversationFilter>(readFilterFromUrl)

  const setFilter = (next: ConversationFilter) => {
    const url = new URL(window.location.href)
    url.searchParams.set(URL_PARAM, next)
    window.history.replaceState(null, '', url)
    setFilterState(next)
  }

  return [filter, setFilter] as const
}
