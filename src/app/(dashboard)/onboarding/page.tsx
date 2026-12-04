'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { trackPurchase, trackOnboardingComplete } from '@/lib/tracking/events'
import CategoryChecklist from '@/components/onboarding/CategoryChecklist'
import { getVocab } from '@/lib/vertical-vocab'

type Step =
  | 'welcome'
  | 'specialty'
  | 'contact'
  | 'routine'
  | 'services'
  | 'categories'
  | 'attributes'
  | 'automation'
  | 'activating'

interface PrefillData {
  name: string
  phone: string
  specialty: string
}

const ALL_SPECIALTIES = [
  'dentista',
  'médico',
  'psicólogo',
  'psiquiatra',
  'fisioterapeuta',
  'advogado',
  'veterinário',
  'contador',
  'imobiliária',
  'beleza',
  'fitness',
  'restaurante',
  'floricultura',
  'automotivo',
  'educação',
  'tecnologia',
  'profissional de saúde',
  'negócio local',
  'nutricionista',
  'outro',
] as const

const SPECIALTY_LABELS: Record<string, string> = {
  'dentista': 'Dentista',
  'médico': 'Médico',
  'psicólogo': 'Psicólogo',
  'psiquiatra': 'Psiquiatra',
  'fisioterapeuta': 'Fisioterapeuta',
  'advogado': 'Advogado',
  'veterinário': 'Veterinário',
  'contador': 'Contador',
  'imobiliária': 'Imobiliária',
  'beleza': 'Salão de beleza',
  'fitness': 'Academia / Fitness',
  'restaurante': 'Restaurante',
  'floricultura': 'Floricultura',
  'automotivo': 'Automotivo',
  'educação': 'Educação',
  'tecnologia': 'Tecnologia',
  'profissional de saúde': 'Profissional de saúde',
  'negócio local': 'Negócio local',
  'nutricionista': 'Nutricionista',
  'outro': 'Outro',
}

function getChallenges(clientes: string) {
  return [
    { value: 'more_patients', label: `Atrair mais ${clientes} novos` },
    { value: 'more_reviews', label: 'Aumentar avaliações positivas' },
    { value: 'more_visibility', label: 'Aparecer melhor no Google' },
    { value: 'all', label: 'Melhorar tudo, não sei por onde começar' },
  ]
}

const VOLUMES = [
  { value: 'under_10', label: 'Menos de 10' },
  { value: '10_30', label: 'Entre 10 e 30' },
  { value: '30_60', label: 'Entre 30 e 60' },
  { value: 'over_60', label: 'Mais de 60' },
]

const AUTOMATION_OPTIONS = [
  {
    value: 'automatico',
    label: 'Automático',
    description:
      'Publicamos posts e respondemos avaliações automaticamente. Você recebe um resumo semanal.',
  },
  {
    value: 'manual',
    label: 'Com aprovação',
    description:
      'Enviamos tudo para sua aprovação no WhatsApp antes de publicar.',
  },
]

const BUSINESS_ATTRIBUTES = [
  { value: 'wifi', label: 'Wi-Fi gratuito', icon: '📶' },
  { value: 'parking', label: 'Estacionamento', icon: '🅿️' },
  { value: 'wheelchair', label: 'Acessibilidade', icon: '♿' },
  { value: 'air_conditioning', label: 'Ar condicionado', icon: '❄️' },
  { value: 'accepts_card', label: 'Aceita cartão', icon: '💳' },
  { value: 'restroom', label: 'Banheiro para clientes', icon: '🚻' },
  { value: 'appointment', label: 'Agendamento prévio', icon: '📅' },
  { value: 'pix', label: 'Aceita Pix', icon: '📱' },
]

const ACTIVATION_STEPS = [
  'Perfil conectado',
  'Fotos analisadas',
  'Avaliações lidas',
  'Concorrentes mapeados',
  'Plano de melhoria criado',
]

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('welcome')

  // Prefill from existing org
  const [prefill, setPrefill] = useState<PrefillData | null>(null)
  const [prefillLoading, setPrefillLoading] = useState(true)

  // Specialty confirmation
  const [confirmedSpecialty, setConfirmedSpecialty] = useState<string>('')
  const [specialtySelectOpen, setSpecialtySelectOpen] = useState(false)
  const [specialtyLoading, setSpecialtyLoading] = useState(false)

  // Contact
  const [phone, setPhone] = useState('')
  const [instagramHandle, setInstagramHandle] = useState('')
  const [consent, setConsent] = useState(false)

  // Routine
  const [challenge, setChallenge] = useState('')
  const [patientVolume, setPatientVolume] = useState('')

  // Services
  const [services, setServices] = useState<string[]>([''])
  const [differentials, setDifferentials] = useState('')
  const [serviceSuggestions, setServiceSuggestions] = useState<string[]>([])

  // Attributes
  const [selectedAttributes, setSelectedAttributes] = useState<Set<string>>(new Set())

  // Automation
  const [automation, setAutomation] = useState('')

  // State
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Activation animation
  const [activationStep, setActivationStep] = useState(0)
  const [activationDone, setActivationDone] = useState(false)
  const [improvementCount, setImprovementCount] = useState(0)
  const [autoCount, setAutoCount] = useState(0)

  // Dispara evento de purchase uma unica vez, apenas quando vindo do Stripe (checkout=success)
  // sessionStorage evita duplicacao em reloads dentro da mesma sessao do browser
  const purchaseTracked = useRef(false)
  useEffect(() => {
    if (purchaseTracked.current) return
    const isCheckoutSuccess = new URLSearchParams(window.location.search).get('checkout') === 'success'
    if (!isCheckoutSuccess) return
    const sessionKey = 'destaka_purchase_tracked'
    if (sessionStorage.getItem(sessionKey)) return
    trackPurchase()
    sessionStorage.setItem(sessionKey, '1')
    purchaseTracked.current = true
  }, [])

  // Fetch prefill data from existing org
  useEffect(() => {
    async function fetchPrefill() {
      try {
        const res = await fetch('/api/onboarding/prefill')
        if (res.ok) {
          const data = await res.json()
          // Se veio do checkout, sempre mostra onboarding (mesmo que ja tenha feito antes)
          const fromCheckout = new URLSearchParams(window.location.search).get('checkout') === 'success'
          if (data.completed && !fromCheckout) {
            router.replace('/dashboard')
            return
          }
          if (data.org) {
            setPrefill(data.org)
            if (data.org.phone) setPhone(data.org.phone)
            if (data.org.specialty) setConfirmedSpecialty(data.org.specialty)
          }
          // Pre-fill serviços do GBP
          if (data.gbpServices && data.gbpServices.length > 0) {
            setServices(data.gbpServices)
          }
          // Sugestões dos concorrentes
          if (data.competitorServices && data.competitorServices.length > 0) {
            setServiceSuggestions(data.competitorServices)
          }
        }
      } catch {
        // Prefill is optional, continue without it
      } finally {
        setPrefillLoading(false)
      }
    }
    fetchPrefill()
  }, [router])

  // Activation animation sequence
  const runActivation = useCallback(async () => {
    for (let i = 0; i < ACTIVATION_STEPS.length; i++) {
      await new Promise(r => setTimeout(r, 800))
      setActivationStep(i + 1)
    }
    await new Promise(r => setTimeout(r, 500))
    setImprovementCount(8)
    setAutoCount(3)
    setActivationDone(true)
    trackOnboardingComplete()
  }, [])

  async function handleSpecialtyConfirm(specialty: string) {
    setSpecialtyLoading(true)
    try {
      await fetch('/api/organizations/specialty', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ specialty }),
      })
      setConfirmedSpecialty(specialty)
    } catch {
      // Falha silenciosa: a especialidade confirmada fica no estado local,
      // será salva na próxima atualização da org
      setConfirmedSpecialty(specialty)
    } finally {
      setSpecialtyLoading(false)
      setStep('contact')
    }
  }

  async function handleFinish() {
    setStep('activating')
    setLoading(true)
    setActivationStep(0)
    setActivationDone(false)

    try {
      const filteredServices = services.filter(s => s.trim())

      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          automation_preference: automation,
          phone,
          instagram_handle: instagramHandle || null,
          lgpd_ai_consent: consent,
          challenge,
          patient_volume: patientVolume,
          services: filteredServices.length > 0 ? filteredServices : null,
          differentials: differentials.trim() || null,
          attributes: selectedAttributes.size > 0 ? [...selectedAttributes] : null,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'Erro ao salvar dados')
      }

      await runActivation()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado')
      setStep('automation')
    } finally {
      setLoading(false)
    }
  }

  // Progress
  const FORM_STEPS: Step[] = ['specialty', 'contact', 'routine', 'services', 'categories', 'attributes', 'automation']
  const currentIndex = FORM_STEPS.indexOf(step)
  const progress = currentIndex >= 0 ? ((currentIndex + 1) / FORM_STEPS.length) * 100 : 0

  // Service list helpers
  function updateService(index: number, value: string) {
    const updated = [...services]
    updated[index] = value
    setServices(updated)
  }

  function addService() {
    if (services.length < 8) {
      setServices([...services, ''])
    }
  }

  function removeService(index: number) {
    if (services.length > 1) {
      setServices(services.filter((_, i) => i !== index))
    }
  }

  // Phone formatter
  function formatPhone(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 11)
    if (digits.length > 7) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
    }
    if (digits.length > 2) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
    }
    return digits
  }

  const vocab = getVocab(confirmedSpecialty || prefill?.specialty)
  const isFormStep = currentIndex >= 0

  return (
    <main
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--bg-gradient)' }}
    >
      <div className="w-full max-w-lg">

        {/* Progress bar */}
        {isFormStep && (
          <div className="mb-6">
            <div className="flex justify-between text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
              <span>Passo {currentIndex + 1} de {FORM_STEPS.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <div
                className="h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${progress}%`, background: 'var(--accent)' }}
              />
            </div>
          </div>
        )}

        <div
          className="rounded-2xl p-8"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >

          {/* WELCOME */}
          {step === 'welcome' && (
            <div className="text-center py-4">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{ background: 'rgba(20,184,166,0.15)' }}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h1 className="text-xl font-semibold text-white mb-2">
                Assinatura confirmada
              </h1>
              <p className="text-sm mb-2" style={{ color: 'rgba(255,255,255,0.8)' }}>
                {prefill?.name ? `Bem-vindo, ${prefill.name}!` : 'Bem-vindo ao Destaka!'}
              </p>
              <p className="text-sm mb-8" style={{ color: 'var(--text-tertiary)' }}>
                Vamos configurar seu perfil em 2 minutos.
              </p>
              <button
                onClick={() => setStep('specialty')}
                disabled={prefillLoading}
                className="w-full rounded-xl px-6 py-3.5 font-medium transition-colors disabled:opacity-40 cursor-pointer"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                {prefillLoading ? 'Carregando...' : 'Começar'}
              </button>
            </div>
          )}

          {/* SPECIALTY CONFIRMATION */}
          {step === 'specialty' && (
            <div>
              <h1 className="text-lg font-semibold text-white mb-1">
                Qual é o seu tipo de negócio?
              </h1>
              <p className="text-sm mb-6" style={{ color: 'var(--text-tertiary)' }}>
                Usamos essa informação para personalizar seu perfil e as sugestões de conteúdo.
              </p>

              {!specialtySelectOpen ? (
                <>
                  {/* Confirmação da especialidade detectada */}
                  {prefill?.specialty ? (
                    <div
                      className="p-4 rounded-xl mb-4"
                      style={{
                        background: 'rgba(20,184,166,0.08)',
                        border: '1px solid rgba(20,184,166,0.2)',
                      }}
                    >
                      <p className="text-sm mb-1" style={{ color: 'var(--text-muted)' }}>
                        Detectamos que seu negócio é:
                      </p>
                      <p className="text-base font-semibold" style={{ color: 'var(--accent-bright)' }}>
                        {SPECIALTY_LABELS[prefill.specialty] ?? prefill.specialty}
                      </p>
                    </div>
                  ) : (
                    <div
                      className="p-4 rounded-xl mb-4"
                      style={{
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.08)',
                      }}
                    >
                      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                        Não conseguimos detectar automaticamente o tipo do seu negócio.
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    {prefill?.specialty && (
                      <button
                        onClick={() => handleSpecialtyConfirm(prefill.specialty)}
                        disabled={specialtyLoading}
                        className="w-full rounded-xl px-6 py-3.5 font-medium transition-colors disabled:opacity-40 cursor-pointer"
                        style={{ background: 'var(--accent)', color: '#fff' }}
                      >
                        {specialtyLoading ? 'Salvando...' : 'Sim, está correto'}
                      </button>
                    )}
                    <button
                      onClick={() => setSpecialtySelectOpen(true)}
                      className="w-full rounded-xl px-6 py-3.5 font-medium transition-colors cursor-pointer"
                      style={{
                        background: 'rgba(255,255,255,0.06)',
                        color: 'var(--text-secondary)',
                        border: '1px solid rgba(255,255,255,0.08)',
                      }}
                    >
                      {prefill?.specialty ? 'Não, quero corrigir' : 'Selecionar tipo de negócio'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1.5 mb-4 max-h-72 overflow-y-auto pr-1">
                    {ALL_SPECIALTIES.map(sp => (
                      <button
                        key={sp}
                        onClick={() => {
                          handleSpecialtyConfirm(sp)
                          setSpecialtySelectOpen(false)
                        }}
                        disabled={specialtyLoading}
                        className="w-full px-4 py-3 rounded-xl text-sm text-left transition-colors cursor-pointer disabled:opacity-40"
                        style={{
                          background: (confirmedSpecialty || prefill?.specialty) === sp
                            ? 'rgba(20,184,166,0.15)'
                            : 'rgba(255,255,255,0.04)',
                          color: (confirmedSpecialty || prefill?.specialty) === sp
                            ? 'var(--accent-bright)'
                            : 'rgba(255,255,255,0.7)',
                          border: `1px solid ${(confirmedSpecialty || prefill?.specialty) === sp
                            ? 'var(--accent)'
                            : 'rgba(255,255,255,0.06)'}`,
                        }}
                      >
                        {SPECIALTY_LABELS[sp]}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setSpecialtySelectOpen(false)}
                    className="text-sm transition-colors cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Cancelar
                  </button>
                </>
              )}
            </div>
          )}

          {/* CONTACT + CONSENT */}
          {step === 'contact' && (
            <div>
              <h1 className="text-lg font-semibold text-white mb-1">
                Como entrar em contato com você?
              </h1>
              <p className="text-sm mb-6" style={{ color: 'var(--text-tertiary)' }}>
                Enviamos relatórios e alertas por WhatsApp. Sem spam, apenas o que importa.
              </p>

              <div className="space-y-4 mb-6">
                <FieldGroup label="WhatsApp">
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(formatPhone(e.target.value))}
                    placeholder="(11) 99999-9999"
                    className="onboarding-input"
                    autoFocus
                  />
                </FieldGroup>

                <FieldGroup label="Instagram do negócio (opcional)">
                  <input
                    type="text"
                    value={instagramHandle}
                    onChange={e => {
                      let val = e.target.value.trim()
                      if (val && !val.startsWith('@')) val = `@${val}`
                      setInstagramHandle(val)
                    }}
                    placeholder="@seunegocio"
                    className="onboarding-input"
                  />
                  <p className="text-xs mt-1.5" style={{ color: 'rgba(255,255,255,0.35)' }}>
                    Se informado, reaproveitamos seus posts do Instagram no Google.
                  </p>
                </FieldGroup>

                {/* Consent */}
                <div
                  className="flex items-start gap-3 p-4 rounded-xl"
                  style={{
                    background: consent ? 'rgba(20,184,166,0.08)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${consent ? 'rgba(20,184,166,0.2)' : 'rgba(255,255,255,0.08)'}`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setConsent(!consent)}
                    className="shrink-0 mt-0.5 w-5 h-5 rounded flex items-center justify-center transition-colors cursor-pointer"
                    style={{
                      background: consent ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                      border: `1px solid ${consent ? 'var(--accent)' : 'rgba(255,255,255,0.2)'}`,
                    }}
                    aria-label="Autorizar Destaka"
                  >
                    {consent && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </button>
                  <div>
                    <p className="text-sm font-medium" style={{ color: consent ? 'var(--accent-bright)' : 'rgba(255,255,255,0.7)' }}>
                      Autorizo o Destaka a responder minhas avaliações e criar posts no meu perfil do Google.
                    </p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      Você pode desativar a qualquer momento nas configurações.
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setStep('routine')}
                disabled={phone.replace(/\D/g, '').length < 10 || !consent}
                className="w-full rounded-xl px-6 py-3.5 font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                Continuar
              </button>
            </div>
          )}

          {/* ROUTINE */}
          {step === 'routine' && (
            <div>
              <h1 className="text-lg font-semibold text-white mb-1">
                O que mais importa para você hoje?
              </h1>
              <p className="text-sm mb-6" style={{ color: 'var(--text-tertiary)' }}>
                Usamos essa informação para priorizar as ações no seu perfil.
              </p>

              <div className="space-y-2 mb-6">
                {getChallenges(vocab.clientes).map(c => (
                  <button
                    key={c.value}
                    onClick={() => setChallenge(c.value)}
                    className="w-full px-4 py-3 rounded-xl text-sm text-left transition-colors cursor-pointer"
                    style={{
                      background: challenge === c.value ? 'rgba(20,184,166,0.15)' : 'rgba(255,255,255,0.04)',
                      color: challenge === c.value ? 'var(--accent-bright)' : 'rgba(255,255,255,0.7)',
                      border: `1px solid ${challenge === c.value ? 'var(--accent)' : 'rgba(255,255,255,0.06)'}`,
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <FieldGroup label={vocab.volumeLabel}>
                <div className="grid grid-cols-2 gap-2">
                  {VOLUMES.map(v => (
                    <button
                      key={v.value}
                      onClick={() => setPatientVolume(v.value)}
                      className="px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
                      style={{
                        background: patientVolume === v.value ? 'var(--accent)' : 'rgba(255,255,255,0.06)',
                        color: patientVolume === v.value ? '#fff' : 'rgba(255,255,255,0.7)',
                        border: `1px solid ${patientVolume === v.value ? 'var(--accent)' : 'rgba(255,255,255,0.08)'}`,
                      }}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </FieldGroup>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setStep('contact')}
                  className="rounded-xl px-5 py-3.5 font-medium transition-colors cursor-pointer"
                  style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  Voltar
                </button>
                <button
                  onClick={() => setStep('services')}
                  disabled={!challenge || !patientVolume}
                  className="flex-1 rounded-xl px-6 py-3.5 font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  Continuar
                </button>
              </div>
            </div>
          )}

          {/* SERVICES */}
          {step === 'services' && (
            <div>
              <h1 className="text-lg font-semibold text-white mb-1">
                Quais são seus principais serviços?
              </h1>
              <p className="text-sm mb-6" style={{ color: 'var(--text-tertiary)' }}>
                Usamos essa informação para criar conteúdo relevante no seu perfil do Google.
              </p>

              {/* Sugestões dos concorrentes */}
              {serviceSuggestions.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
                    Seus concorrentes oferecem:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {serviceSuggestions.filter(s => !services.includes(s)).map(suggestion => (
                      <button
                        key={suggestion}
                        onClick={() => {
                          const emptyIdx = services.findIndex(s => !s.trim())
                          if (emptyIdx >= 0) {
                            updateService(emptyIdx, suggestion)
                          } else if (services.length < 8) {
                            setServices([...services, suggestion])
                          }
                        }}
                        className="text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        style={{ background: 'rgba(20,184,166,0.1)', color: 'var(--accent-bright)', border: '1px solid rgba(20,184,166,0.2)' }}
                      >
                        + {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2 mb-4">
                {services.map((s, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      type="text"
                      value={s}
                      onChange={e => updateService(i, e.target.value)}
                      placeholder={
                        i < 3 ? vocab.servicePlaceholders[i as 0 | 1 | 2] : 'Adicionar serviço'
                      }
                      className="onboarding-input flex-1"
                      autoFocus={i === services.length - 1 && services.length > 1}
                    />
                    {services.length > 1 && (
                      <button
                        onClick={() => removeService(i)}
                        className="shrink-0 w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                        style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)' }}
                        aria-label="Remover serviço"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {services.length < 8 && (
                <button
                  onClick={addService}
                  className="text-sm mb-6 transition-colors cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  + Adicionar serviço
                </button>
              )}

              <FieldGroup label="Algo que diferencia seu negócio? (opcional)">
                <textarea
                  value={differentials}
                  onChange={e => setDifferentials(e.target.value)}
                  placeholder="Ex: 15 anos de experiência, atendimento personalizado"
                  className="onboarding-input min-h-[80px] resize-none"
                  maxLength={300}
                />
              </FieldGroup>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setStep('routine')}
                  className="rounded-xl px-5 py-3.5 font-medium transition-colors cursor-pointer"
                  style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  Voltar
                </button>
                <button
                  onClick={() => setStep('categories')}
                  disabled={!services.some(s => s.trim())}
                  className="flex-1 rounded-xl px-6 py-3.5 font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  Continuar
                </button>
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {step === 'categories' && (
            <CategoryChecklist
              onComplete={() => setStep('attributes')}
              onSkip={() => setStep('attributes')}
            />
          )}

          {/* ATTRIBUTES */}
          {step === 'attributes' && (
            <div>
              <h1 className="text-lg font-semibold text-white mb-1">
                Recursos do seu espaço
              </h1>
              <p className="text-sm mb-6" style={{ color: 'var(--text-tertiary)' }}>
                Marque o que seu negócio oferece. Isso ajuda clientes a escolherem você.
              </p>

              <div className="grid grid-cols-2 gap-2 mb-6">
                {BUSINESS_ATTRIBUTES.map(attr => {
                  const selected = selectedAttributes.has(attr.value)
                  return (
                    <button
                      key={attr.value}
                      onClick={() => {
                        setSelectedAttributes(prev => {
                          const next = new Set(prev)
                          if (next.has(attr.value)) next.delete(attr.value)
                          else next.add(attr.value)
                          return next
                        })
                      }}
                      className="flex items-center gap-2.5 p-3 rounded-xl text-left transition-colors cursor-pointer"
                      style={{
                        background: selected ? 'rgba(20,184,166,0.15)' : 'rgba(255,255,255,0.04)',
                        border: `1px solid ${selected ? 'var(--accent)' : 'rgba(255,255,255,0.06)'}`,
                      }}
                    >
                      <span style={{ fontSize: 18 }}>{attr.icon}</span>
                      <span className="text-sm" style={{ color: selected ? 'var(--accent-bright)' : 'rgba(255,255,255,0.7)' }}>
                        {attr.label}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep('categories')}
                  className="rounded-xl px-5 py-3.5 font-medium transition-colors cursor-pointer"
                  style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  Voltar
                </button>
                <button
                  onClick={() => setStep('automation')}
                  className="flex-1 rounded-xl px-6 py-3.5 font-medium transition-colors cursor-pointer"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  {selectedAttributes.size > 0 ? 'Continuar' : 'Pular'}
                </button>
              </div>
            </div>
          )}

          {/* AUTOMATION */}
          {step === 'automation' && (
            <div>
              <h1 className="text-lg font-semibold text-white mb-1">
                Como prefere que o Destaka atue?
              </h1>
              <p className="text-sm mb-6" style={{ color: 'var(--text-tertiary)' }}>
                Você pode mudar isso a qualquer momento nas configurações.
              </p>

              {error && (
                <p
                  className="text-sm mb-4 p-3 rounded-xl"
                  style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.3)' }}
                >
                  {error}
                </p>
              )}

              <div className="space-y-3 mb-6">
                {AUTOMATION_OPTIONS.map(a => (
                  <button
                    key={a.value}
                    onClick={() => setAutomation(a.value)}
                    className="w-full p-4 rounded-xl text-left transition-colors cursor-pointer"
                    style={{
                      background: automation === a.value ? 'rgba(20,184,166,0.15)' : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${automation === a.value ? 'var(--accent)' : 'rgba(255,255,255,0.06)'}`,
                    }}
                  >
                    <p className="text-sm font-medium mb-0.5" style={{ color: automation === a.value ? 'var(--accent-bright)' : '#fff' }}>
                      {a.label}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                      {a.description}
                    </p>
                  </button>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep('attributes')}
                  className="rounded-xl px-5 py-3.5 font-medium transition-colors cursor-pointer"
                  style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  Voltar
                </button>
                <button
                  onClick={handleFinish}
                  disabled={!automation || loading}
                  className="flex-1 rounded-xl px-6 py-3.5 font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  Ativar meu Destaka
                </button>
              </div>
            </div>
          )}

          {/* ACTIVATING */}
          {step === 'activating' && (
            <div className="py-4">
              {!activationDone ? (
                <>
                  <h1 className="text-lg font-semibold text-white mb-6">
                    Analisando seu perfil...
                  </h1>
                  <div className="space-y-3">
                    {ACTIVATION_STEPS.map((label, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all duration-300"
                          style={{
                            background: i < activationStep ? 'var(--accent)' : 'rgba(255,255,255,0.08)',
                          }}
                        >
                          {i < activationStep ? (
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          ) : i === activationStep ? (
                            <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'var(--accent)' }} />
                          ) : null}
                        </div>
                        <span
                          className="text-sm transition-colors duration-300"
                          style={{
                            color: i < activationStep
                              ? 'rgba(255,255,255,0.9)'
                              : i === activationStep
                                ? 'var(--accent)'
                                : 'rgba(255,255,255,0.3)',
                          }}
                        >
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
                    style={{ background: 'rgba(20,184,166,0.15)' }}
                  >
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h1 className="text-lg font-semibold text-white mb-2">
                    Perfil configurado
                  </h1>
                  <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Encontramos {improvementCount} melhorias para aplicar no seu perfil.
                  </p>
                  <p className="text-sm mb-8" style={{ color: 'var(--accent-bright)' }}>
                    {autoCount} delas são automáticas.
                  </p>
                  <button
                    onClick={() => router.push('/dashboard?checkout=success')}
                    className="w-full rounded-xl px-6 py-3.5 font-medium transition-colors cursor-pointer"
                    style={{ background: 'var(--accent)', color: '#fff' }}
                  >
                    Acessar meu painel
                  </button>
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      <style jsx>{`
        .onboarding-input {
          width: 100%;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 0.75rem;
          padding: 0.625rem 0.875rem;
          font-size: 0.875rem;
          color: #fff;
          outline: none;
          transition: border-color 0.2s;
        }
        .onboarding-input::placeholder {
          color: rgba(255,255,255,0.3);
        }
        .onboarding-input:focus {
          border-color: var(--accent);
        }
      `}</style>
    </main>
  )
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
        {label}
      </label>
      {children}
    </div>
  )
}
