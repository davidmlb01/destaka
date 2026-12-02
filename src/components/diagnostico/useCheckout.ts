'use client'

import { useState, useCallback } from 'react'
import { trackBeginCheckout } from '@/lib/tracking/events'

interface UseCheckoutOptions {
  isSubscriber?: boolean
}

export function useCheckout({ isSubscriber }: UseCheckoutOptions = {}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const startCheckout = useCallback(async () => {
    if (loading) return // previne double-click

    if (isSubscriber) {
      window.location.href = '/onboarding?checkout=success'
      return
    }

    setLoading(true)
    setError(null)

    try {
      trackBeginCheckout()
      const r = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })

      if (!r.ok) {
        const body = await r.json().catch(() => ({}))
        throw new Error(body.error ?? `Erro ${r.status}`)
      }

      const d = await r.json()
      if (d.url) {
        window.location.href = d.url
      } else {
        throw new Error('URL de pagamento não recebida')
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erro de conexão. Verifique sua internet e tente novamente.'
      setError(msg)
      setLoading(false)
    }
  }, [loading, isSubscriber])

  const clearError = useCallback(() => setError(null), [])

  return { startCheckout, loading, error, clearError }
}
