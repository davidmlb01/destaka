'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import type { WhatsAppConnection } from '@/lib/wa-reviews/db'

interface Props {
  connection: WhatsAppConnection | null
  orgId: string
}

function formatDate(iso: string | null): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// Icone WhatsApp (SVG inline, sem dependencia externa)
function WhatsAppIcon({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="16" fill="#25D366" />
      <path
        d="M22.5 9.5C21.0 8.0 19.1 7.1 17.0 7.0C12.6 6.8 8.9 10.4 8.7 14.8C8.6 16.3 9.0 17.7 9.7 18.9L8.5 23.5L13.3 22.3C14.5 23.0 15.7 23.4 17.0 23.4C21.4 23.4 25.0 19.8 25.0 15.4C25.0 13.3 24.0 11.0 22.5 9.5ZM17.0 21.9C15.8 21.9 14.6 21.6 13.6 21.0L13.3 20.8L10.5 21.5L11.2 18.8L10.9 18.5C10.2 17.4 9.8 16.1 9.8 14.8C9.9 11.2 12.9 8.3 16.5 8.4C18.3 8.5 19.9 9.2 21.1 10.5C22.3 11.7 23.0 13.3 22.9 15.0C23.0 18.6 20.0 21.9 17.0 21.9ZM20.0 16.6C19.8 16.5 18.8 16.0 18.6 15.9C18.4 15.9 18.3 15.8 18.1 16.0C18.0 16.2 17.5 16.7 17.4 16.9C17.3 17.0 17.2 17.0 17.0 17.0C16.8 16.9 16.2 16.7 15.5 16.0C14.9 15.5 14.5 14.8 14.4 14.6C14.3 14.5 14.4 14.3 14.5 14.2C14.6 14.1 14.7 14.0 14.8 13.8C14.9 13.7 14.9 13.6 15.0 13.5C15.0 13.4 15.0 13.3 14.9 13.2C14.9 13.1 14.4 12.1 14.2 11.7C14.0 11.3 13.9 11.3 13.7 11.3H13.4C13.2 11.3 13.0 11.4 12.8 11.6C12.6 11.8 12.1 12.3 12.1 13.3C12.1 14.3 12.9 15.3 13.0 15.4C13.1 15.6 14.4 17.5 16.3 18.4C16.8 18.6 17.1 18.7 17.4 18.8C17.9 19.0 18.3 19.0 18.7 18.9C19.1 18.8 19.9 18.4 20.1 17.9C20.3 17.5 20.3 17.1 20.2 17.0C20.2 16.8 20.1 16.7 20.0 16.6Z"
        fill="white"
      />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#4ADE80"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0, marginTop: 2 }}
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

// Estado A: nao conectado (pending ou sem conexao)
function NotConnectedState() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleConnect() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/wa-reviews/setup-link', { method: 'POST' })
      const data = await res.json()
      if (res.ok && data.url) {
        const popup = window.open(data.url, '_blank', 'noopener,noreferrer')
        if (!popup) {
          setError(
            'O navegador bloqueou a janela de conexão. Permita popups para destaka.com.br e tente novamente.'
          )
        }
      } else {
        setError(data.error ?? 'Erro ao gerar link de conexão.')
      }
    } catch {
      setError('Falha de conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }
  const benefits = [
    'Solicitações enviadas automaticamente após consultas',
    'Respostas de avaliação rastreadas em tempo real',
    'Respeito à LGPD com opt-out automático',
  ]

  return (
    <div
      className="rounded-xl p-6 md:p-8"
      style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div className="flex flex-col items-start gap-6">
        {/* Header do card */}
        <div className="flex items-center gap-4">
          <div
            className="rounded-xl flex items-center justify-center shrink-0"
            style={{
              width: 56,
              height: 56,
              background: 'rgba(37,211,102,0.12)',
            }}
          >
            <WhatsAppIcon size={28} />
          </div>
          <div>
            <h2
              className="font-semibold text-white"
              style={{ fontSize: 18, lineHeight: 1.3 }}
            >
              Conecte seu WhatsApp Business
            </h2>
            <p
              className="mt-1"
              style={{ color: 'var(--text-tertiary)', fontSize: 14, lineHeight: 1.5 }}
            >
              Número comercial para solicitações automáticas de avaliação
            </p>
          </div>
        </div>

        {/* Descricao */}
        <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 15, lineHeight: 1.6 }}>
          Conecte seu número comercial para enviar solicitações de avaliação automaticamente
          para seus pacientes após cada consulta.
        </p>

        {/* Beneficios */}
        <ul className="flex flex-col gap-3 w-full">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-3">
              <CheckIcon />
              <span style={{ color: 'rgba(255,255,255,0.75)', fontSize: 15, lineHeight: 1.5 }}>
                {benefit}
              </span>
            </li>
          ))}
        </ul>

        {/* CTA */}
        <div className="flex flex-col gap-3 w-full md:w-auto">
          {error && (
            <div
              className="rounded-xl px-4 py-3 text-sm"
              style={{
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.25)',
                color: '#FCA5A5',
                lineHeight: 1.5,
              }}
            >
              {error}
            </div>
          )}
          <button
            onClick={handleConnect}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all"
            style={{
              background: loading ? 'rgba(20,184,166,0.4)' : 'var(--accent)',
              color: '#ffffff',
              fontSize: 15,
              padding: '12px 24px',
              minHeight: 48,
              border: 'none',
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            <WhatsAppIcon size={18} />
            {loading ? 'Gerando link...' : 'Conectar WhatsApp Business'}
          </button>
          <p
            style={{ color: 'var(--text-tertiary)', fontSize: 13, lineHeight: 1.5 }}
          >
            Você será redirecionado para conectar seu número. O processo leva menos de 2 minutos.
          </p>
        </div>
      </div>
    </div>
  )
}

// Estado B: conectado (active)
function ConnectedState({
  connection,
  orgId,
}: {
  connection: WhatsAppConnection
  orgId: string
}) {
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!phone.trim()) return
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/wa-reviews/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), name: name.trim() || undefined }),
      })
      const data = await res.json()
      if (res.ok) {
        setResult({ success: true, message: data.message ?? 'Solicitação enviada com sucesso.' })
        setPhone('')
        setName('')
      } else {
        setResult({ success: false, message: data.error ?? 'Erro ao enviar solicitação.' })
      }
    } catch {
      setResult({ success: false, message: 'Falha de conexão. Tente novamente.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Card de status ativo */}
      <div
        className="rounded-xl p-6"
        style={{
          background: 'rgba(74,222,128,0.06)',
          border: '1px solid rgba(74,222,128,0.2)',
        }}
      >
        <div className="flex items-start gap-4">
          <div
            className="rounded-xl flex items-center justify-center shrink-0"
            style={{
              width: 48,
              height: 48,
              background: 'rgba(37,211,102,0.15)',
            }}
          >
            <WhatsAppIcon size={24} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                className="font-semibold text-white"
                style={{ fontSize: 17, lineHeight: 1.3 }}
              >
                WhatsApp conectado
              </h2>
              <span
                className="inline-flex items-center gap-1.5 rounded-full text-xs font-semibold px-2.5 py-0.5"
                style={{ background: 'rgba(74,222,128,0.15)', color: '#4ADE80' }}
              >
                <span
                  className="rounded-full"
                  style={{ width: 6, height: 6, background: '#4ADE80', display: 'inline-block' }}
                />
                Ativo
              </span>
            </div>
            {connection.display_phone && (
              <p
                className="mt-1 font-mono"
                style={{ color: 'rgba(255,255,255,0.65)', fontSize: 14 }}
              >
                {connection.display_phone}
              </p>
            )}
            {connection.connected_at && (
              <p
                className="mt-0.5"
                style={{ color: 'var(--text-tertiary)', fontSize: 13 }}
              >
                Conectado em {formatDate(connection.connected_at)}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Estatisticas (placeholder visual, sem dados mock) */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Enviadas', key: 'sent' },
          { label: 'Entregues', key: 'delivered' },
          { label: 'Lidas', key: 'read' },
        ].map((stat) => (
          <div
            key={stat.key}
            className="rounded-xl p-4 flex flex-col gap-1"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            <span
              style={{ color: 'var(--text-tertiary)', fontSize: 12, fontWeight: 500 }}
            >
              {stat.label}
            </span>
            <span
              className="font-semibold text-white"
              style={{ fontSize: 24, lineHeight: 1 }}
            >
              --
            </span>
          </div>
        ))}
      </div>

      {/* Envio manual */}
      <div
        className="rounded-xl p-6"
        style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <h3
          className="font-semibold text-white mb-1"
          style={{ fontSize: 16 }}
        >
          Enviar solicitação manual
        </h3>
        <p
          className="mb-5"
          style={{ color: 'var(--text-tertiary)', fontSize: 14, lineHeight: 1.5 }}
        >
          Envie uma solicitação de avaliação diretamente para um paciente.
        </p>

        <form onSubmit={handleSend} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="wa-phone"
              style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, fontWeight: 500 }}
            >
              Telefone do paciente
            </label>
            <input
              id="wa-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(21) 99999-9999"
              required
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10,
                color: '#ffffff',
                fontSize: 15,
                padding: '10px 14px',
                outline: 'none',
                width: '100%',
                minHeight: 44,
              }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="wa-name"
              style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, fontWeight: 500 }}
            >
              Nome do paciente{' '}
              <span style={{ color: 'var(--text-tertiary)' }}>(opcional)</span>
            </label>
            <input
              id="wa-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Maria Silva"
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10,
                color: '#ffffff',
                fontSize: 15,
                padding: '10px 14px',
                outline: 'none',
                width: '100%',
                minHeight: 44,
              }}
            />
          </div>

          {result && (
            <div
              className="rounded-xl px-4 py-3 text-sm"
              style={{
                background: result.success ? 'rgba(74,222,128,0.1)' : 'rgba(239,68,68,0.1)',
                border: `1px solid ${result.success ? 'rgba(74,222,128,0.25)' : 'rgba(239,68,68,0.25)'}`,
                color: result.success ? '#4ADE80' : '#FCA5A5',
                lineHeight: 1.5,
              }}
            >
              {result.message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !phone.trim()}
            style={{
              background: loading || !phone.trim() ? 'rgba(20,184,166,0.4)' : 'var(--accent)',
              color: '#ffffff',
              border: 'none',
              borderRadius: 10,
              fontSize: 15,
              fontWeight: 600,
              padding: '12px 24px',
              minHeight: 48,
              cursor: loading || !phone.trim() ? 'not-allowed' : 'pointer',
              transition: 'background 0.15s',
            }}
          >
            {loading ? 'Enviando...' : 'Enviar solicitação'}
          </button>
        </form>
      </div>
    </div>
  )
}

// Estado C: shadow mode
function ShadowState() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleConnect() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/wa-reviews/setup-link', { method: 'POST' })
      const data = await res.json()
      if (res.ok && data.url) {
        const popup = window.open(data.url, '_blank', 'noopener,noreferrer')
        if (!popup) {
          setError('O navegador bloqueou a janela. Permita popups para destaka.com.br e tente novamente.')
        }
      } else {
        setError(data.error ?? 'Erro ao gerar link de migração.')
      }
    } catch {
      setError('Falha de conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="rounded-xl p-6 md:p-8"
      style={{
        background: 'rgba(251,191,36,0.06)',
        border: '1px solid rgba(251,191,36,0.2)',
      }}
    >
      <div className="flex items-start gap-4 mb-5">
        <div
          className="rounded-xl flex items-center justify-center shrink-0"
          style={{
            width: 48,
            height: 48,
            background: 'rgba(251,191,36,0.15)',
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>
        <div>
          <h2
            className="font-semibold text-white"
            style={{ fontSize: 17, lineHeight: 1.3 }}
          >
            Modo de coexistência ativo
          </h2>
          <p
            className="mt-1"
            style={{ color: 'rgba(255,255,255,0.65)', fontSize: 14, lineHeight: 1.5 }}
          >
            Seu número está em período de migração. As solicitações ainda não são enviadas automaticamente.
          </p>
        </div>
      </div>
      <p
        className="mb-5"
        style={{ color: 'rgba(255,255,255,0.65)', fontSize: 15, lineHeight: 1.6 }}
      >
        Para ativar o envio automático, complete a migração do seu número.
        O processo não interrompe o uso atual do WhatsApp.
      </p>
      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm mb-4"
          style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.25)',
            color: '#FCA5A5',
            lineHeight: 1.5,
          }}
        >
          {error}
        </div>
      )}
      <button
        onClick={handleConnect}
        disabled={loading}
        className="inline-flex items-center justify-center rounded-xl font-semibold transition-all"
        style={{
          background: '#FBBF24',
          color: '#0a2220',
          fontSize: 15,
          padding: '12px 24px',
          minHeight: 48,
          border: 'none',
          cursor: loading ? 'wait' : 'pointer',
        }}
      >
        {loading ? 'Gerando link...' : 'Concluir migração'}
      </button>
    </div>
  )
}

// Estado D: desconectado
function DisconnectedState() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleReconnect() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/wa-reviews/setup-link', { method: 'POST' })
      const data = await res.json()
      if (res.ok && data.url) {
        const popup = window.open(data.url, '_blank', 'noopener,noreferrer')
        if (!popup) {
          setError('O navegador bloqueou a janela. Permita popups para destaka.com.br e tente novamente.')
        }
      } else {
        setError(data.error ?? 'Erro ao gerar link de reconexão.')
      }
    } catch {
      setError('Falha de conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="rounded-xl p-6 md:p-8"
      style={{
        background: 'rgba(239,68,68,0.06)',
        border: '1px solid rgba(239,68,68,0.2)',
      }}
    >
      <div className="flex items-start gap-4 mb-5">
        <div
          className="rounded-xl flex items-center justify-center shrink-0"
          style={{
            width: 48,
            height: 48,
            background: 'rgba(239,68,68,0.15)',
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#EF4444"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <div>
          <h2
            className="font-semibold text-white"
            style={{ fontSize: 17, lineHeight: 1.3 }}
          >
            Conexão interrompida
          </h2>
          <p
            className="mt-1"
            style={{ color: 'rgba(255,255,255,0.65)', fontSize: 14, lineHeight: 1.5 }}
          >
            Seu WhatsApp Business foi desconectado. As solicitações automáticas estão pausadas.
          </p>
        </div>
      </div>
      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm mb-4"
          style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.25)',
            color: '#FCA5A5',
            lineHeight: 1.5,
          }}
        >
          {error}
        </div>
      )}
      <button
        onClick={handleReconnect}
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all"
        style={{
          background: loading ? 'rgba(20,184,166,0.4)' : 'var(--accent)',
          color: '#ffffff',
          fontSize: 15,
          padding: '12px 24px',
          minHeight: 48,
          border: 'none',
          cursor: loading ? 'wait' : 'pointer',
        }}
      >
        {loading ? 'Gerando link...' : 'Reconectar WhatsApp'}
      </button>
    </div>
  )
}

// Estado E: conexao em andamento (redirect da Kapso com ?connected=true)
function ConnectingState() {
  const [dots, setDots] = useState('')

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.')
    }, 500)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    // Polling: recarrega a pagina a cada 3s para checar se o webhook ja atualizou o status
    const timer = setTimeout(() => {
      window.location.href = '/dashboard/whatsapp'
    }, 3000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div
      className="rounded-xl p-6 md:p-8"
      style={{
        background: 'rgba(20,184,166,0.06)',
        border: '1px solid rgba(20,184,166,0.2)',
      }}
    >
      <div className="flex items-start gap-4">
        <div
          className="rounded-xl flex items-center justify-center shrink-0"
          style={{
            width: 48,
            height: 48,
            background: 'rgba(37,211,102,0.15)',
          }}
        >
          <WhatsAppIcon size={24} />
        </div>
        <div>
          <h2
            className="font-semibold text-white"
            style={{ fontSize: 17, lineHeight: 1.3 }}
          >
            Conectando seu WhatsApp{dots}
          </h2>
          <p
            className="mt-2"
            style={{ color: 'rgba(255,255,255,0.65)', fontSize: 15, lineHeight: 1.6 }}
          >
            Estamos finalizando a conexão com o seu número. Isso pode levar alguns segundos.
          </p>
          <p
            className="mt-3"
            style={{ color: 'var(--text-tertiary)', fontSize: 13, lineHeight: 1.5 }}
          >
            A página será atualizada automaticamente.
          </p>
        </div>
      </div>
    </div>
  )
}

// Estado F: falha na conexao (redirect da Kapso com ?connected=false)
function ConnectionFailedState() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleRetry() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/wa-reviews/setup-link', { method: 'POST' })
      const data = await res.json()
      if (res.ok && data.url) {
        const popup = window.open(data.url, '_blank', 'noopener,noreferrer')
        if (!popup) {
          setError('O navegador bloqueou a janela. Permita popups para destaka.com.br e tente novamente.')
        }
      } else {
        setError(data.error ?? 'Erro ao gerar link de conexão.')
      }
    } catch {
      setError('Falha de conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="rounded-xl p-6 md:p-8"
      style={{
        background: 'rgba(239,68,68,0.06)',
        border: '1px solid rgba(239,68,68,0.2)',
      }}
    >
      <div className="flex items-start gap-4 mb-5">
        <div
          className="rounded-xl flex items-center justify-center shrink-0"
          style={{
            width: 48,
            height: 48,
            background: 'rgba(239,68,68,0.15)',
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#EF4444"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        </div>
        <div>
          <h2
            className="font-semibold text-white"
            style={{ fontSize: 17, lineHeight: 1.3 }}
          >
            Conexão não foi concluída
          </h2>
          <p
            className="mt-1"
            style={{ color: 'rgba(255,255,255,0.65)', fontSize: 14, lineHeight: 1.5 }}
          >
            O processo de conexão do WhatsApp Business foi interrompido. Você pode tentar novamente.
          </p>
        </div>
      </div>
      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm mb-4"
          style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.25)',
            color: '#FCA5A5',
            lineHeight: 1.5,
          }}
        >
          {error}
        </div>
      )}
      <button
        onClick={handleRetry}
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all"
        style={{
          background: loading ? 'rgba(20,184,166,0.4)' : 'var(--accent)',
          color: '#ffffff',
          fontSize: 15,
          padding: '12px 24px',
          minHeight: 48,
          border: 'none',
          cursor: loading ? 'wait' : 'pointer',
        }}
      >
        <WhatsAppIcon size={18} />
        {loading ? 'Gerando link...' : 'Tentar novamente'}
      </button>
    </div>
  )
}

export function WhatsAppContent({ connection, orgId }: Props) {
  const searchParams = useSearchParams()
  const connectedParam = searchParams.get('connected')
  const status = connection?.status ?? null

  // Redirect da Kapso: ?connected=true mas webhook ainda nao atualizou o status
  if (connectedParam === 'true' && status !== 'active') {
    return <ConnectingState />
  }

  // Redirect da Kapso: ?connected=false
  if (connectedParam === 'false' && status !== 'active') {
    return <ConnectionFailedState />
  }

  if (status === 'active') {
    return <ConnectedState connection={connection!} orgId={orgId} />
  }

  if (status === 'shadow') {
    return <ShadowState />
  }

  if (status === 'disconnected') {
    return <DisconnectedState />
  }

  // null, 'pending', ou qualquer outro valor
  return <NotConnectedState />
}
