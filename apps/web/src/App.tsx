import { useState } from 'react'

import { ConversationDetail } from './components/ConversationDetail.tsx'
import { ConversationList } from './components/ConversationList.tsx'
import { NewConversationForm } from './components/NewConversationForm.tsx'
import { StatusFilter } from './components/StatusFilter.tsx'
import { useStatusFilter } from './hooks/statusFilter.ts'

export const App = () => {
  const [selectedId, setSelectedId] = useState<string>()
  const [isCreating, setIsCreating] = useState(false)
  const [statusFilter, setStatusFilter] = useStatusFilter()

  return (
    <div className="layout">
      <aside className="sidebar">
        <header className="sidebar-header">
          <h1>Bandeja</h1>
          <button
            type="button"
            onClick={() => setIsCreating((value) => !value)}
          >
            {isCreating ? 'Cancelar' : 'Nueva conversación'}
          </button>
        </header>

        {isCreating && (
          <NewConversationForm
            onCreated={(id) => {
              setIsCreating(false)
              setSelectedId(id)
            }}
          />
        )}

        <StatusFilter
          value={statusFilter}
          onChange={setStatusFilter}
        />

        <ConversationList
          selectedId={selectedId}
          onSelect={setSelectedId}
          status={statusFilter}
        />
      </aside>

      <main className="content">
        {selectedId ? (
          <ConversationDetail conversationId={selectedId} />
        ) : (
          <p className="empty">Selecciona una conversación</p>
        )}
      </main>
    </div>
  )
}
