'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { createBrowserClient } from '@supabase/ssr'
import { toast } from 'sonner'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export function TokenInvalidBanner() {
  const { data } = useSWR<{ gmb_token_invalid: boolean }>('/api/users/status', fetcher, {
    revalidateOnFocus: false,
    refreshInterval: 5 * 60 * 1000,
  })
  const [reconnecting, setReconnecting] = useState(false)

  if (!data?.gmb_token_invalid) return null

  async function handleReconnect() {
    setReconnecting(true)
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/api/auth/callback?next=/dashboard`,
          scopes: 'email profile https://www.googleapis.com/auth/business.manage',
          queryParams: { access_type: 'offline', prompt: 'consent' },
        },
      })
      if (error) {
        toast.error('Erro ao reconectar: ' + error.message)
        setReconnecting(false)
      }
    } catch {
      toast.error('Erro ao reconectar. Tente novamente.')
      setReconnecting(false)
    }
  }

  return (
    <div
      className="rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      style={{
        background: 'rgba(239,68,68,0.08)',
        border: '1px solid rgba(239,68,68,0.3)',
      }}
    >
      <div className="flex items-start gap-3">
        <span style={{ fontSize: 18, lineHeight: 1 }}>⚠️</span>
        <div>
          <p className="font-display font-semibold text-white text-sm">
            Conexão com o Google expirou
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
            As automações estão pausadas até você reconectar sua conta Google.
          </p>
        </div>
      </div>
      <button
        onClick={handleReconnect}
        disabled={reconnecting}
        className="shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-all"
        style={{
          background: reconnecting ? 'rgba(255,255,255,0.06)' : 'rgba(239,68,68,0.15)',
          border: '1px solid rgba(239,68,68,0.35)',
          color: reconnecting ? 'var(--text-muted)' : '#FCA5A5',
          cursor: reconnecting ? 'not-allowed' : 'pointer',
        }}
      >
        {reconnecting ? 'Reconectando...' : 'Reconectar agora'}
      </button>
    </div>
  )
}
