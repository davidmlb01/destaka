'use client'

import { useEffect, useState } from 'react'
import { useCheckout } from './useCheckout'

interface StickyCTAProps {
  score: number
  isSubscriber?: boolean
}

function getCtaText(score: number): string {
  if (score < 30) return 'Corrigir perfil'
  if (score < 50) return 'Começar agora'
  if (score <= 70) return 'Liderar região'
  return 'Manter liderança'
}

export default function StickyCTA({ score, isSubscriber }: StickyCTAProps) {
  const [visible, setVisible] = useState(false)
  const { startCheckout, loading } = useCheckout({ isSubscriber })

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <div className="h-20 md:hidden" />
      <div
        className="fixed bottom-0 left-0 right-0 md:hidden"
        style={{
          zIndex: 50,
          background: 'rgba(7,26,25,0.95)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid var(--accent-border)',
          padding: '12px 20px',
          transform: visible ? 'translateY(0)' : 'translateY(100%)',
          transition: 'transform 200ms ease-out',
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <span style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 500 }}>
            {isSubscriber ? 'Falta pouco!' : 'Menos de R$7/dia'}
          </span>
          <button
            onClick={startCheckout}
            disabled={loading}
            className="font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              padding: '12px 24px',
              borderRadius: 10,
              background: 'var(--accent)',
              color: '#fff',
              fontSize: 14,
              border: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {loading ? 'Aguarde...' : isSubscriber ? 'Completar cadastro' : getCtaText(score)}
          </button>
        </div>
      </div>
    </>
  )
}
