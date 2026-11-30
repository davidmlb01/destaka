import Link from 'next/link'
import type { Metadata } from 'next'
import { Logo } from '@/components/ui/Logo'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { FadeIn } from '@/components/proto/FadeIn'
import { CountUp } from '@/components/proto/CountUp'

export const metadata: Metadata = {
  title: 'Destaka Proto v2: Nova Estrutura',
  robots: { index: false, follow: false },
}

// ─── ICONS ───

function IconSearch({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
    </svg>
  )
}

function IconStar({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  )
}

function IconShield({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  )
}

function IconCheck({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  )
}

function IconTrending({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  )
}

function IconQuote({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V21z"/>
      <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 .001 0 .001 0 0z"/>
    </svg>
  )
}

function PinIcon({ size = 24, color = 'var(--accent)', bg = 'var(--bg-base)' }: { size?: number; color?: string; bg?: string }) {
  const h = Math.round(size * (160 / 120))
  return (
    <svg width={size} height={h} viewBox="0 0 120 160" fill="none" className="flex-shrink-0">
      <path d="M60 6C32.4 6 10 28.4 10 56C10 76 20 90 32 102C42 112 52 122 60 132C68 122 78 112 88 102C100 90 110 76 110 56C110 28.4 87.6 6 60 6Z" fill={color}/>
      <path d="M26 56C36 43 47 38 60 38C73 38 84 43 94 56C84 69 73 74 60 74C47 74 36 69 26 56Z" fill={bg}/>
      <circle cx="60" cy="56" r="7" fill={color}/>
    </svg>
  )
}

// ─── HERO STYLES ───

function HeroStyles() {
  return (
    <style dangerouslySetInnerHTML={{ __html: `
      @keyframes heroFadeUp {
        from { opacity: 0; transform: translateY(var(--hero-rise, 12px)); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes heroFade {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      .hero-stagger > * {
        opacity: 0;
        animation-fill-mode: forwards;
        animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1);
      }
      .hero-stagger .hero-badge     { --hero-rise: 6px; animation: heroFadeUp 500ms 0ms forwards cubic-bezier(0.23,1,0.32,1); }
      .hero-stagger .hero-title     { --hero-rise: 14px; animation: heroFadeUp 650ms 80ms forwards cubic-bezier(0.23,1,0.32,1); }
      .hero-stagger .hero-body      { --hero-rise: 10px; animation: heroFadeUp 550ms 180ms forwards cubic-bezier(0.23,1,0.32,1); }
      .hero-stagger .hero-ctas      { --hero-rise: 8px; animation: heroFadeUp 500ms 280ms forwards cubic-bezier(0.23,1,0.32,1); }
      .hero-stagger .hero-stats     { animation: heroFade 600ms 400ms forwards cubic-bezier(0.23,1,0.32,1); }

      /* Smooth scroll for anchor links */
      html { scroll-behavior: smooth; }

      /* Score bars animate width when parent is visible */
      .score-bar-animated {
        width: 0 !important;
        transition: width 800ms cubic-bezier(0.23,1,0.32,1) 200ms;
      }
      .score-bar-animated.visible {
        width: var(--bar-width) !important;
      }

      @media (prefers-reduced-motion: reduce) {
        .hero-stagger > * { animation: none !important; opacity: 1 !important; }
        html { scroll-behavior: auto; }
        .score-bar-animated { transition: none !important; width: var(--bar-width) !important; }
      }
    `}} />
  )
}

// ─── SCORE MOCKUP ───

function ScoreMockup({ before, after }: { before?: boolean; after?: boolean }) {
  const score = before ? 29 : after ? 85 : 73
  const label = before ? 'Antes do Destaka' : after ? 'Depois do Destaka' : 'Score Destaka'
  const labelColor = before ? '#C4622D' : after ? '#14B8A6' : 'var(--accent)'

  const bars = before
    ? [
        { label: 'Completude', value: 32, color: '#C4622D' },
        { label: 'Reputação', value: 25, color: '#C4622D' },
        { label: 'Visibilidade', value: 18, color: '#C4622D' },
        { label: 'Retenção', value: 40, color: '#C8922A' },
      ]
    : after
    ? [
        { label: 'Completude', value: 95, color: '#14B8A6' },
        { label: 'Reputação', value: 88, color: '#14B8A6' },
        { label: 'Visibilidade', value: 76, color: '#14B8A6' },
        { label: 'Retenção', value: 82, color: '#14B8A6' },
      ]
    : [
        { label: 'Completude', value: 85, color: '#14B8A6' },
        { label: 'Reputação', value: 72, color: '#14B8A6' },
        { label: 'Visibilidade', value: 58, color: '#C4622D' },
        { label: 'Retenção', value: 65, color: '#C8922A' },
      ]

  return (
    <div
      className="rounded-2xl p-6 w-full"
      style={{ background: 'rgba(20,184,166,0.06)', border: '1px solid rgba(20,184,166,0.18)' }}
    >
      <p className="text-[11px] font-bold tracking-[2px] uppercase mb-4" style={{ color: labelColor }}>
        {label}
      </p>
      <div className="flex items-end gap-3 mb-5">
        <span className="font-display font-bold text-white tracking-[-2px]" style={{ fontSize: 48, lineHeight: 1 }}>{score}</span>
        <span className="text-[14px] mb-1" style={{ color: 'var(--text-tertiary)' }}>/100</span>
      </div>
      <div className="space-y-3">
        {bars.map((item) => (
          <div key={item.label}>
            <div className="flex justify-between text-[12px] mb-1">
              <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
              <span className="font-display font-bold" style={{ color: item.color }}>{item.value}</span>
            </div>
            <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div className="h-full rounded-full" style={{ width: `${item.value}%`, background: item.color }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── NAV ───

function Nav() {
  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex justify-center pt-5 px-6 pointer-events-none">
      <nav
        aria-label="Navegação principal"
        className="pointer-events-auto flex items-center gap-6 rounded-full px-4 py-2.5"
        style={{
          background: 'rgba(255,255,255,0.04)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <Logo size="md" href="/proto" />
        <div className="hidden md:flex items-center gap-6 text-[13px] font-medium" style={{ color: 'var(--text-secondary)' }}>
          <a href="#como-funciona" className="hover:text-white transition-colors">Como funciona</a>
          <a href="#planos" className="hover:text-white transition-colors">Preços</a>
        </div>
        <Button variant="primary" size="sm" href="/login">
          Entrar
        </Button>
      </nav>
    </div>
  )
}

// ─── 1. HERO ───

function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative flex items-center px-6 pt-28 pb-24 overflow-hidden"
      style={{ background: 'var(--bg-gradient)', minHeight: 'clamp(600px, 100dvh, 900px)' }}
    >
      <div className="absolute pointer-events-none" style={{ inset: 0, background: 'radial-gradient(ellipse 60% 50% at 80% -10%, rgba(20,184,166,0.10) 0%, transparent 70%)' }} />
      <div className="absolute pointer-events-none" style={{ inset: 0, background: 'radial-gradient(ellipse 40% 40% at -5% 110%, rgba(20,184,166,0.06) 0%, transparent 70%)' }} />

      <div className="max-w-5xl mx-auto w-full relative z-10">
        <div className="grid md:grid-cols-2 gap-14 md:gap-16 items-center">

          <div className="hero-stagger">
            <div className="hero-badge">
              <Badge className="mb-6">Sem anúncio. Sem agência. Sem complicação.</Badge>
            </div>

            <h1
              id="hero-heading"
              className="hero-title font-display font-bold text-white leading-[1.08] tracking-[-1.5px] mb-6"
              style={{ fontSize: 'clamp(34px, 4.5vw, 56px)' }}
            >
              Mais clientes toda semana,<br />
              <em className="not-italic" style={{ color: 'var(--accent)' }}>no piloto automático.</em>
            </h1>

            <p
              className="hero-body leading-relaxed mb-10"
              style={{ color: 'var(--text-secondary)', fontSize: 'clamp(16px, 1.8vw, 18px)', lineHeight: 1.7 }}
            >
              Enquanto você trabalha, o Destaka coloca seu negócio na frente de quem está procurando o que você faz no Google. Sem tráfego pago, sem depender de indicação.
            </p>

            <div className="hero-ctas flex flex-col sm:flex-row gap-3">
              <Button variant="primary" size="lg" href="/diagnostico">
                <PinIcon size={16} color="#fff" bg="var(--accent)" />
                Descobrir por que estou perdendo clientes
                <span className="w-7 h-7 rounded-full bg-black/20 flex items-center justify-center flex-shrink-0 text-[13px]">→</span>
              </Button>
              <Button variant="ghost" size="lg" href="#planos">
                Preços
              </Button>
            </div>

            <p className="hero-ctas mt-4 text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
              Grátis. Sem cartão. Resultado em 30 segundos.
            </p>
          </div>

          <div className="hero-stagger">
            <div
              className="hero-stats p-[2px] rounded-2xl"
              style={{ background: 'rgba(20,184,166,0.12)', boxShadow: '0 0 0 1px rgba(20,184,166,0.20)' }}
            >
              <div
                className="rounded-[14px] divide-y"
                style={{ background: '#071a19', boxShadow: 'inset 0 1px 1px rgba(20,184,166,0.08)' }}
              >
                {[
                  { end: 46, suffix: '%', label: 'das buscas no Google são por serviços na região', desc: 'Se você não aparece, o concorrente do lado aparece.' },
                  { end: 76, suffix: '%', label: 'ligam ou visitam no mesmo dia', desc: 'Quem busca um serviço perto tem urgência. Visibilidade vira cliente.' },
                  { end: 88, suffix: '%', label: 'escolhem o profissional pelas avaliações', desc: 'Perfis sem resposta perdem credibilidade imediatamente.' },
                ].map((stat, i) => (
                  <div
                    key={stat.end}
                    className="flex gap-5 px-7 py-7"
                    style={{ borderColor: 'rgba(255,255,255,0.06)', borderTopWidth: i > 0 ? 1 : 0 }}
                  >
                    <CountUp
                      end={stat.end}
                      suffix={stat.suffix}
                      duration={800 + i * 150}
                      className="font-display font-bold leading-none tracking-[-3px] flex-shrink-0 w-24 text-right"
                      style={{ fontSize: 52, color: '#14B8A6' }}
                    />
                    <div className="pt-1">
                      <p className="font-display font-bold text-[15px] text-white mb-1.5 leading-snug">{stat.label}</p>
                      <p className="text-[14px] leading-relaxed" style={{ color: 'var(--text-tertiary)' }}>{stat.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}

// ─── 2. COMO FUNCIONA ───

function ComoFunciona() {
  const steps = [
    {
      title: 'Descubra por que você está perdendo clientes',
      desc: 'Em 30 segundos, o Destaka analisa seu perfil no Google e mostra exatamente o que está afastando clientes de você.',
      cta: 'Fazer diagnóstico gratuito',
      href: '/diagnostico',
    },
    {
      title: 'Conecte em um clique',
      desc: 'Autorize o acesso ao seu Google Meu Negócio e o Destaka começa a trabalhar. Sem formulários, sem configuração técnica.',
      cta: null,
      href: null,
    },
    {
      title: 'Clientes novos começam a chegar',
      desc: 'Posts semanais, respostas a avaliações, serviços otimizados. Tudo no automático. Você cuida do seu negócio, o Destaka traz os clientes.',
      cta: null,
      href: null,
    },
  ]

  return (
    <section id="como-funciona" aria-labelledby="como-funciona-heading" className="px-6 py-24" style={{ background: 'var(--bg-gradient)' }}>
      <div className="max-w-5xl mx-auto">
        <FadeIn className="text-center mb-16">
          <h2
            id="como-funciona-heading"
            className="font-display font-bold text-white leading-[1.1] tracking-[-1px]"
            style={{ fontSize: 'clamp(28px, 3.5vw, 40px)' }}
          >
            Em 5 minutos, seu perfil<br />já está sendo otimizado.
          </h2>
        </FadeIn>

        <div className="grid md:grid-cols-[1fr_auto] gap-12 items-start">
          <div className="flex flex-col gap-6">
            {steps.map((step, i) => (
              <FadeIn key={step.title} delay={i * 80} rise={10}>
                <div
                  className="p-[2px] rounded-2xl"
                  style={{ background: 'rgba(255,255,255,0.06)', boxShadow: '0 0 0 1px rgba(255,255,255,0.10)' }}
                >
                  <div
                    className="rounded-[14px] p-7 flex gap-5"
                    style={{ background: '#071a19', boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.08)' }}
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-[15px] flex-shrink-0"
                      style={{ background: 'rgba(20,184,166,0.15)', border: '1px solid rgba(20,184,166,0.35)', color: '#14B8A6' }}
                    >
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-display font-bold text-[17px] text-white mb-2">{step.title}</h3>
                      <p className="text-[15px] mb-4" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{step.desc}</p>
                      {step.cta && step.href && (
                        <Button variant="primary" size="md" href={step.href}>
                          {step.cta} →
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>

          <FadeIn delay={200} rise={12} className="hidden md:block md:sticky md:top-32 w-[280px]">
            <ScoreMockup />
          </FadeIn>
        </div>
      </div>
    </section>
  )
}

// ─── 3. PROVA SOCIAL ───

function ProvaSocial() {
  return (
    <section aria-label="Resultados reais" style={{ background: 'rgba(20,184,166,0.04)', borderTop: '1px solid rgba(20,184,166,0.15)', borderBottom: '1px solid rgba(20,184,166,0.15)' }}>
      <div className="max-w-5xl mx-auto px-6 py-24">
        <FadeIn className="text-center mb-16">
          <p className="text-[11px] font-bold tracking-[2px] uppercase mb-5" style={{ color: 'var(--accent)' }}>
            Resultados reais
          </p>
          <h2
            className="font-display font-bold text-white leading-[1.15] tracking-[-1px]"
            style={{ fontSize: 'clamp(24px, 3.5vw, 36px)' }}
          >
            De invisível a primeiro resultado.<br className="hidden md:block" />
            Em 30 dias.
          </h2>
        </FadeIn>

        {/* Before / After */}
        <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto mb-16">
          <FadeIn delay={0} rise={10}>
            <ScoreMockup before />
          </FadeIn>
          <FadeIn delay={120} rise={10}>
            <ScoreMockup after />
          </FadeIn>
        </div>

        {/* Arrow between — scale entrance */}
        <FadeIn className="text-center mb-16" delay={250}>
          <div className="inline-flex items-center gap-4 px-6 py-3 rounded-full" style={{ background: 'rgba(20,184,166,0.08)', border: '1px solid rgba(20,184,166,0.20)' }}>
            <span className="font-display font-bold text-[15px]" style={{ color: '#C4622D' }}>Score 29</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
            </svg>
            <span className="font-display font-bold text-[15px]" style={{ color: '#14B8A6' }}>Score 85</span>
            <span className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>em 30 dias</span>
          </div>
        </FadeIn>

        {/* Depoimento */}
        <FadeIn>
          <div
            className="p-[2px] rounded-2xl max-w-2xl mx-auto"
            style={{ background: 'rgba(20,184,166,0.10)', boxShadow: '0 0 0 1px rgba(20,184,166,0.22)' }}
          >
            <div
              className="rounded-[14px] p-8"
              style={{ background: '#071a19', boxShadow: 'inset 0 1px 1px rgba(20,184,166,0.10)' }}
            >
              <IconQuote size={28} />
              <p className="text-[16px] mt-5 mb-6 italic" style={{ color: 'rgba(255,255,255,0.75)', lineHeight: 1.7 }}>
                {/* [DEPOIMENTO PENDENTE] — Substituir pelo depoimento real da Paula quando disponível */}
                &ldquo;Depoimento da primeira cliente do Destaka. Texto será adicionado quando disponível.&rdquo;
              </p>
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-[14px]"
                  style={{ background: 'rgba(20,184,166,0.15)', color: '#14B8A6' }}
                >
                  PB
                </div>
                <div>
                  <p className="font-display font-bold text-[14px] text-white">Paula Bacellar</p>
                  <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>Quiropraxia · 169 avaliações no Google</p>
                </div>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  )
}

// ─── 4. VALOR + PRICING ───

function ValorPricing() {
  const valueStack = [
    { item: 'Conteúdo semanal para o perfil', market: 'R$ 1.500' },
    { item: 'Gestão de avaliações e reputação', market: 'R$ 800' },
    { item: 'Consultoria de fotos e imagem', market: 'R$ 500' },
    { item: 'Relatórios e análise de performance', market: 'R$ 2.000' },
  ]

  const included = [
    'Posts semanais automáticos',
    'Respostas personalizadas a avaliações',
    'Diagnóstico completo do perfil',
    'Monitoramento de alterações',
    'Relatório semanal por email',
    'Relatório mensal de performance',
    'QR Code para coleta de avaliações',
    'Garantia de 15 pontos em 30 dias',
  ]

  return (
    <section id="planos" aria-labelledby="pricing-heading" className="px-6 py-28" style={{ background: 'var(--bg-gradient)' }}>
      <div className="max-w-4xl mx-auto">
        <FadeIn className="text-center mb-16">
          <p className="text-[11px] font-bold tracking-[2px] uppercase mb-5" style={{ color: 'var(--accent)' }}>
            Investimento
          </p>
          <h2
            id="pricing-heading"
            className="font-display font-bold text-white leading-[1.15] tracking-[-1px] mb-5"
            style={{ fontSize: 'clamp(24px, 3.5vw, 36px)' }}
          >
            Preços contratar tudo isso<br className="hidden md:block" />
            separadamente?
          </h2>
        </FadeIn>

        {/* Value Stack com stagger */}
        <div className="max-w-xl mx-auto mb-10 space-y-0 divide-y" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          {valueStack.map((row, i) => (
            <FadeIn key={row.item} delay={i * 60} rise={6}>
              <div className="flex justify-between items-center py-4" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <span className="text-[15px]" style={{ color: 'var(--text-secondary)' }}>{row.item}</span>
                <span className="text-[15px] font-display font-bold line-through" style={{ color: 'rgba(255,255,255,0.35)' }}>{row.market}</span>
              </div>
            </FadeIn>
          ))}
          <FadeIn delay={300} rise={6}>
            <div className="flex justify-between items-center py-4" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <span className="text-[15px] font-display font-bold text-white">Total no mercado</span>
              <span className="text-[17px] font-display font-bold line-through" style={{ color: 'rgba(255,255,255,0.40)' }}>R$ 4.800/mês</span>
            </div>
          </FadeIn>
        </div>

        {/* Pricing Card */}
        <FadeIn delay={100}>
          <div
            className="p-[2px] rounded-2xl max-w-xl mx-auto"
            style={{ background: 'rgba(20,184,166,0.15)', boxShadow: '0 0 0 1px rgba(20,184,166,0.30)' }}
          >
            <div
              className="rounded-[14px] p-10 text-center"
              style={{ background: '#071a19', boxShadow: 'inset 0 1px 1px rgba(20,184,166,0.15)' }}
            >
              <p className="text-[11px] font-bold tracking-[2px] uppercase mb-2" style={{ color: 'var(--accent)' }}>
                Plano Visibilidade
              </p>
              <div className="flex items-baseline justify-center gap-2 mb-2">
                <span className="font-display font-bold text-white tracking-[-2px]" style={{ fontSize: 56 }}>
                  R$ <CountUp end={197} duration={1000} />
                </span>
                <span className="text-[16px]" style={{ color: 'var(--text-tertiary)' }}>/mês</span>
              </div>
              <p className="text-[14px] mb-2" style={{ color: 'var(--text-tertiary)' }}>
                Cancele quando quiser. Sem fidelidade.
              </p>
              <p className="text-[13px] mb-8" style={{ color: 'var(--accent)', lineHeight: 1.5 }}>
                Um cliente novo já paga o mês inteiro do Destaka.
              </p>

              {/* Included list */}
              <div className="text-left space-y-3 mb-10">
                {included.map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <IconCheck size={18} />
                    <span className="text-[14px]" style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>{item}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3">
                <Button variant="primary" size="lg" href="/login?plan=visibilidade" fullWidth>
                  Assinar agora
                  <span className="w-7 h-7 rounded-full bg-black/20 flex items-center justify-center flex-shrink-0 text-[13px]">→</span>
                </Button>
                <Button variant="ghost" size="md" href="/diagnostico" fullWidth>
                  Ou faça o diagnóstico gratuito antes
                </Button>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  )
}

// ─── 5. MANIFESTO + GARANTIA ───

function ManifestoGarantia() {
  return (
    <section
      aria-labelledby="manifesto-heading"
      className="px-6 py-28 relative overflow-hidden"
      style={{ background: 'rgba(20,184,166,0.04)', borderTop: '1px solid rgba(20,184,166,0.15)', borderBottom: '1px solid rgba(20,184,166,0.15)' }}
    >
      <div className="absolute pointer-events-none" style={{ inset: 0, background: 'radial-gradient(ellipse 50% 40% at 90% 0%, rgba(20,184,166,0.08) 0%, transparent 70%)' }} />

      <div className="max-w-4xl mx-auto relative z-10">
        <div className="grid md:grid-cols-2 gap-16 items-stretch">

          {/* Manifesto */}
          <FadeIn className="flex">
            <div className="flex flex-col justify-between">
              <div>
                <PinIcon size={40} />
                <h2
                  id="manifesto-heading"
                  className="font-display font-bold text-white leading-[1.2] tracking-[-1px] mt-6 mb-8"
                  style={{ fontSize: 'clamp(22px, 3vw, 30px)' }}
                >
                  Você não perde clientes por falta de qualidade. Perde porque o Google não sabe que você existe.
                </h2>
                <p className="text-[16px] mb-5" style={{ color: 'rgba(255,255,255,0.55)', lineHeight: 1.7 }}>
                  O Destaka transforma seu Google num vendedor que trabalha 24h por dia, 7 dias por semana. Enquanto você atende um cliente, ele já está trazendo o próximo.
                </p>
              </div>
              <p
                className="font-display font-bold leading-[1.3]"
                style={{ color: 'rgba(255,255,255,0.90)', fontSize: 'clamp(17px, 2vw, 20px)' }}
              >
                Não é injusto. É técnico.<br />
                E técnico a gente resolve.
              </p>
            </div>
          </FadeIn>

          {/* Garantia */}
          <FadeIn delay={120} className="flex">
            <div
              className="p-[2px] rounded-2xl flex-1"
              style={{ background: 'rgba(20,184,166,0.12)', boxShadow: '0 0 0 1px rgba(20,184,166,0.25)' }}
            >
              <div
                className="rounded-[14px] p-8 h-full flex flex-col"
                style={{ background: '#071a19', boxShadow: 'inset 0 1px 1px rgba(20,184,166,0.12)' }}
              >
                <IconShield size={36} />
                <h3 className="font-display font-bold text-[20px] text-white mt-5 mb-4">
                  Garantia de resultado
                </h3>
                <p className="text-[15px] mb-4" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                  Seu score sobe no mínimo <span className="font-bold text-white">15 pontos em 30 dias</span>. Se não subir, devolvemos 100% do valor.
                </p>
                <p className="text-[15px] mb-6" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                  E você <span className="font-bold text-white">mantém todas as otimizações</span> que fizemos no seu perfil. Sem perguntas.
                </p>
                <div
                  className="px-5 py-3 rounded-xl text-center mt-auto"
                  style={{ background: 'rgba(20,184,166,0.08)', border: '1px solid rgba(20,184,166,0.20)' }}
                >
                  <p className="text-[13px] font-display font-bold" style={{ color: 'var(--accent)' }}>
                    Risco zero. Mesmo no pior cenário, você sai no lucro.
                  </p>
                </div>
              </div>
            </div>
          </FadeIn>

        </div>
      </div>
    </section>
  )
}

// ─── 6. FAQ ───

const FAQ_ITEMS = [
  {
    q: 'Preços?',
    a: 'R$ 197 por mês. Menos que um post patrocinado no Instagram que ninguém vê. E inclui tudo: posts, avaliações, fotos, relatórios, otimização contínua.',
  },
  {
    q: 'Funciona para a minha especialidade?',
    a: 'Funciona para qualquer profissional com Google Meu Negócio. Dentistas, médicos, fisioterapeutas, psicólogos, nutricionistas, veterinários, advogados, e mais.',
  },
  {
    q: 'Já tentei gerenciar meu Google sozinho e desisti.',
    a: 'É exatamente para isso que o Destaka existe. Você não precisa aprender SEO local, criar posts, nem responder avaliações. O Destaka faz tudo no piloto automático.',
  },
  {
    q: 'Como sei que está funcionando?',
    a: 'Toda segunda você recebe um resumo no email com tudo que foi feito. Todo mês, um relatório completo mostra quantas pessoas te encontraram e o que mudou nas buscas.',
  },
  {
    q: 'E se eu cancelar?',
    a: 'Sem multa, sem fidelidade. Cancele quando quiser. Seu perfil fica com todas as otimizações que fizemos.',
  },
  {
    q: 'Preciso dar acesso ao meu Google?',
    a: 'Sim, conexão segura via OAuth oficial do Google. Não armazenamos sua senha. É o mesmo processo que apps como iFood e Uber usam.',
  },
  {
    q: 'Tem contrato ou fidelidade?',
    a: 'Não. E se seu score não subir pelo menos 15 pontos em 30 dias, devolvemos 100% do valor. Sem perguntas.',
  },
  {
    q: 'É seguro?',
    a: 'Conexão via API oficial do Google. Dados protegidos. Conformidade LGPD. Nenhuma informação pessoal é compartilhada com terceiros.',
  },
]

function FAQ() {
  return (
    <section aria-labelledby="faq-heading" className="px-6 py-20" style={{ background: 'var(--bg-gradient)' }}>
      <div className="max-w-2xl mx-auto">
        <FadeIn className="text-center mb-12">
          <h2
            id="faq-heading"
            className="font-display font-bold text-white leading-[1.1] tracking-[-1px]"
            style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}
          >
            Perguntas frequentes
          </h2>
        </FadeIn>

        <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          {FAQ_ITEMS.map((item, i) => (
            <FadeIn key={item.q} delay={i * 40} rise={6}>
              <div className="py-6" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <h3 className="font-display font-bold text-[15px] text-white mb-2">{item.q}</h3>
                <p className="text-[14px]" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{item.a}</p>
              </div>
            </FadeIn>
          ))}
        </div>

        <FadeIn className="text-center mt-12">
          <Button variant="primary" size="lg" href="/diagnostico">
            <PinIcon size={16} color="#fff" bg="var(--accent)" />
            Descobrir por que estou perdendo clientes
            <span className="w-7 h-7 rounded-full bg-black/20 flex items-center justify-center flex-shrink-0 text-[13px]">→</span>
          </Button>
          <p className="mt-3 text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
            Grátis. Sem cartão. Resultado em 30 segundos.
          </p>
        </FadeIn>
      </div>
    </section>
  )
}

// ─── 7. FOOTER ───

function Footer() {
  return (
    <footer className="px-6 py-12" style={{ background: '#071825', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-5">
        <Logo size="sm" />
        <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
          Google Meu Negócio no piloto automático.
        </p>
        <div className="flex items-center gap-5">
          <Link href="/privacy" className="text-[12px] hover:text-white transition-colors" style={{ color: 'var(--text-tertiary)' }}>
            Privacidade
          </Link>
          <Link href="/termos" className="text-[12px] hover:text-white transition-colors" style={{ color: 'var(--text-tertiary)' }}>
            Termos
          </Link>
          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            © 2026 Destaka
          </p>
        </div>
      </div>
    </footer>
  )
}

// ─── SCHEMA ───

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://destaka.com.br'

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_ITEMS.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
}

const softwareAppSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Destaka',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  description: 'Google Meu Negócio no piloto automático para negócios locais.',
  url: SITE_URL,
  offers: {
    '@type': 'Offer',
    price: '197',
    priceCurrency: 'BRL',
    priceValidUntil: '2027-12-31',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'Destaka', url: SITE_URL },
}

// ─── PAGE ───

export default function ProtoPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <HeroStyles />
      <Nav />
      <main>
        <Hero />
        <ComoFunciona />
        <ProvaSocial />
        <ValorPricing />
        <ManifestoGarantia />
        <FAQ />
      </main>
      <Footer />
    </>
  )
}
