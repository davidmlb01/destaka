'use client'

import { useState } from 'react'

interface Props {
  orgId: string
}

export function ZernioConnectBanner({ orgId }: Props) {
  const [connecting, setConnecting] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [error, setError] = useState('')

  if (dismissed) return null

  async function handleConnect() {
    setConnecting(true)
    setError('')
    try {
      const res = await fetch('/api/zernio/connect')
      const data = await res.json() as { connected?: boolean; connectUrl?: string; accountId?: string; error?: string }

      if (!res.ok || data.error) {
        setError(data.error ?? 'Erro ao conectar. Tente novamente.')
        return
      }

      if (data.connected) {
        window.location.reload()
      } else if (data.connectUrl) {
        window.location.href = data.connectUrl
      } else {
        setError('Resposta inesperada. Tente novamente.')
      }
    } catch {
      setError('Erro de conexão. Verifique sua internet e tente novamente.')
    } finally {
      setConnecting(false)
    }
  }

  return (
    <div className="space-y-2">
      <div
        className="rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4"
        style={{
          background: 'linear-gradient(135deg, rgba(20,184,166,0.08), rgba(14,165,233,0.08))',
          border: '1px solid rgba(20,184,166,0.2)',
        }}
      >
        <div className="flex-1">
          <h3 className="font-display font-bold text-white text-[15px] mb-1">
            Conecte seu Google Meu Negócio
          </h3>
          <p className="text-[13px]" style={{ color: 'var(--text-tertiary)', lineHeight: 1.6 }}>
            Para que o Destaka publique posts e responda avaliações, conecte sua conta do Google abaixo.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleConnect}
            disabled={connecting}
            className="px-5 py-2.5 rounded-xl text-sm font-bold transition-all"
            style={{
              background: connecting ? 'rgba(255,255,255,0.06)' : 'var(--accent)',
              color: connecting ? 'var(--text-muted)' : '#fff',
              cursor: connecting ? 'not-allowed' : 'pointer',
            }}
          >
            {connecting ? 'Conectando...' : 'Conectar ao Google'}
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="text-xs"
            style={{ color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            Depois
          </button>
        </div>
      </div>
      {error && (
        <p
          className="text-sm px-4 py-2.5 rounded-xl"
          style={{ background: 'rgba(239,68,68,0.12)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.25)' }}
        >
          {error}
        </p>
      )}
    </div>
  )
}
