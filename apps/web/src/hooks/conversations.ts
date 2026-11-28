import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type {
  ConversationFilter,
  CreateConversationInput,
  UpdateConversationStatusInput
} from '@mini-inbox/types'

import { api } from '../api/client.ts'

export const useConversations = (status: ConversationFilter) =>
  useQuery({
    // El filtro va en la llave: cada estado tiene su propia caché,
    // y todas cuelgan de ['conversations'] para invalidarlas juntas.
    queryKey: ['conversations', { status }],
    queryFn: () => api.getConversations(status)
  })

export const useConversation = (id: string) =>
  useQuery({ queryKey: ['conversations', id], queryFn: () => api.getConversation(id) })

export const useCreateConversation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateConversationInput) => api.createConversation(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['conversations'] })
    }
  })
}

export const useUpdateConversationStatus = (id: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateConversationStatusInput) => api.updateConversationStatus(id, input),
    onSuccess: async () => {
      // Refresca el detalle y todas las bandejas filtradas
      await queryClient.invalidateQueries({ queryKey: ['conversations'] })
    }
  })
}
