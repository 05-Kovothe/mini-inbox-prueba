import { describe, expect, it } from 'vitest'

import type { Conversation, Message } from '@mini-inbox/types'

import { buildApp } from '../app.ts'

describe('GET /api/conversations', () => {
  it('devuelve las conversaciones de la más reciente a la más antigua', async () => {
    const app = buildApp()

    const response = await app.inject({ method: 'GET', url: '/api/conversations' })

    expect(response.statusCode).toBe(200)
    expect(response.json<Conversation[]>().map((c) => c.id)).toEqual([
      'c2', // 18/11/2026 16:40
      'c4', // 18/11/2026 09:10
      'c6', // 05/11/2026 08:30
      'c1', // 03/11/2026 09:15
      'c3', // 28/10/2026 11:00
      'c5' //  15/12/2025 14:20
    ])
  })
})

describe('POST /api/conversations/:id/messages', () => {
  it('agrega el mensaje y actualiza el resumen de la conversación', async () => {
    const app = buildApp()

    const response = await app.inject({
      method: 'POST',
      url: '/api/conversations/c3/messages',
      payload: { text: 'Hola María, ya te lo enviamos' }
    })

    expect(response.statusCode).toBe(201)
    expect(response.json<Message>().author).toBe('agent')

    const conversation = await app.inject({ method: 'GET', url: '/api/conversations/c3' })
    expect(conversation.json<Conversation>().lastMessagePreview).toBe(
      'Hola María, ya te lo enviamos'
    )
  })

  it('rechaza mensajes vacíos', async () => {
    const app = buildApp()

    const response = await app.inject({
      method: 'POST',
      url: '/api/conversations/c1/messages',
      payload: { text: '   ' }
    })

    expect(response.statusCode).toBe(400)
  })

  it('responde 404 si la conversación no existe', async () => {
    const app = buildApp()

    const response = await app.inject({
      method: 'POST',
      url: '/api/conversations/no-existe/messages',
      payload: { text: 'Hola' }
    })

    expect(response.statusCode).toBe(404)
  })
})

describe('POST /api/conversations', () => {
  it.each(['+57 300 123 4567', '573001234567', '300-123-4567', '(300) 123 4567', '3001234567'])(
    'acepta el celular "%s" y lo guarda como +573001234567',
    async (contactPhone) => {
      const app = buildApp()

      const response = await app.inject({
        method: 'POST',
        url: '/api/conversations',
        payload: { contactName: 'Ana Martínez', contactPhone }
      })

      expect(response.statusCode).toBe(201)
      expect(response.json<Conversation>().contactPhone).toBe('+573001234567')
    }
  )

  it.each(['123', '+57 200 123 4567', '+1 300 123 4567', '300 123 456'])(
    'rechaza el celular "%s"',
    async (contactPhone) => {
      const app = buildApp()

      const response = await app.inject({
        method: 'POST',
        url: '/api/conversations',
        payload: { contactName: 'Ana Martínez', contactPhone }
      })

      expect(response.statusCode).toBe(400)
    }
  )
})

describe('Estado de las conversaciones (abiertas / resueltas)', () => {
  const idsOf = (response: { json: <T>() => T }) => response.json<Conversation[]>().map((c) => c.id)

  it('las conversaciones nuevas empiezan abiertas', async () => {
    const app = buildApp()

    const response = await app.inject({
      method: 'POST',
      url: '/api/conversations',
      payload: { contactName: 'Ana Martínez', contactPhone: '3001234567' }
    })

    expect(response.statusCode).toBe(201)
    expect(response.json<Conversation>().status).toBe('open')
  })

  it('filtra la bandeja por estado y mantiene el orden por fecha', async () => {
    const app = buildApp()

    const open = await app.inject({ method: 'GET', url: '/api/conversations?status=open' })
    const resolved = await app.inject({ method: 'GET', url: '/api/conversations?status=resolved' })
    const all = await app.inject({ method: 'GET', url: '/api/conversations?status=all' })

    expect(idsOf(open)).toEqual(['c2', 'c4', 'c6', 'c1', 'c3'])
    expect(idsOf(resolved)).toEqual(['c5'])
    expect(idsOf(all)).toHaveLength(6)
  })

  it('marca una conversación como resuelta y la vuelve a abrir', async () => {
    const app = buildApp()

    const resolve = await app.inject({
      method: 'PATCH',
      url: '/api/conversations/c1',
      payload: { status: 'resolved' }
    })
    expect(resolve.statusCode).toBe(200)
    expect(resolve.json<Conversation>().status).toBe('resolved')

    const open = await app.inject({ method: 'GET', url: '/api/conversations?status=open' })
    expect(idsOf(open)).not.toContain('c1')
    const resolved = await app.inject({ method: 'GET', url: '/api/conversations?status=resolved' })
    expect(idsOf(resolved)).toContain('c1')

    const reopen = await app.inject({
      method: 'PATCH',
      url: '/api/conversations/c1',
      payload: { status: 'open' }
    })
    expect(reopen.json<Conversation>().status).toBe('open')
  })

  it('rechaza un estado inválido', async () => {
    const app = buildApp()

    const response = await app.inject({
      method: 'PATCH',
      url: '/api/conversations/c1',
      payload: { status: 'cerrada' }
    })

    expect(response.statusCode).toBe(400)
  })

  it('rechaza un filtro inválido', async () => {
    const app = buildApp()

    const response = await app.inject({ method: 'GET', url: '/api/conversations?status=otra' })

    expect(response.statusCode).toBe(400)
  })

  it('responde 404 al cambiar el estado de una conversación que no existe', async () => {
    const app = buildApp()

    const response = await app.inject({
      method: 'PATCH',
      url: '/api/conversations/no-existe',
      payload: { status: 'resolved' }
    })

    expect(response.statusCode).toBe(404)
  })
})
