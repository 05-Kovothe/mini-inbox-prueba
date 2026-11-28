import { z } from 'zod'

/**
 * Celular colombiano. Acepta el número como lo dicta una persona
 * ("+57 300 123 4567", "300-123-4567", "(300) 123 4567", "3001234567"...)
 * y lo normaliza al formato del proveedor de WhatsApp: "+573001234567".
 */
export const phoneSchema = z
  .string()
  // 1. Limpiar: quitar espacios, guiones, paréntesis y el indicativo +57 / 57
  .transform((value) => value.replace(/[\s\-()]/g, '').replace(/^\+?57(?=\d{10}$)/, ''))
  // 2. Validar: 10 dígitos que empiezan por 3
  .pipe(z.string().regex(/^3\d{9}$/, 'Número de celular inválido'))
  // 3. Normalizar: guardar siempre con indicativo, igual que los datos existentes
  .transform((digits) => `+57${digits}`)

export const ConversationRawSchema = {
  id: z.string(),
  contactName: z.string(),
  contactPhone: z.string(),
  /** Formato del proveedor de WhatsApp: "dd/mm/yyyy HH:mm" */
  lastMessageAt: z.string(),
  lastMessagePreview: z.string()
}

export const conversationSchema = z.object(ConversationRawSchema)
export type Conversation = z.output<typeof conversationSchema>

export const conversationListSchema = z.array(conversationSchema)

export const createConversationInputSchema = z.object({
  contactName: z.string().trim().min(2, 'El nombre es muy corto'),
  contactPhone: phoneSchema
})
export type CreateConversationInput = z.output<typeof createConversationInputSchema>
