import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { SendMessageInput } from '@mini-inbox/types'

import { api } from '../api/client.ts'

export const useMessages = (conversationId: string) =>
  useQuery({
    queryKey: ['conversations', conversationId, 'messages'],
    queryFn: () => api.getMessages(conversationId)
  })

export const useSendMessage = (conversationId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: SendMessageInput) => api.sendMessage(conversationId, input),
    onSuccess: async () => {
      // Las llaves de TanStack Query se comparan por prefijo: invalidar ['conversations']
      // refresca la bandeja, el detalle y los mensajes de esta conversación.
      // (Antes se invalidaba ['conversation'], en singular, que no coincide con ninguna query).
      await queryClient.invalidateQueries({ queryKey: ['conversations'] })
    }
  })
}
