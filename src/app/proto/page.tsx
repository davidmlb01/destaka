import Link from 'next/link'
import type { Metadata } from 'next'
import { Logo } from '@/components/ui/Logo'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { FadeIn } from '@/components/proto/FadeIn'
import { CountUp } from '@/components/proto/CountUp'

export const metadata: Metadata = {
  title: 'Destaka Proto: Design Engineering',
  robots: { index: false, follow: false },
}

// ─── ICONS (distintos por feature, substituem PinIcon universal) ───

function IconSearch({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
    </svg>
  )
}

function IconPen({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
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

function IconCamera({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>
    </svg>
  )
}

function IconList({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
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

function IconQR({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <rect x="2" y="2" width="8" height="8" rx="1"/><rect x="14" y="2" width="8" height="8" rx="1"/><rect x="2" y="14" width="8" height="8" rx="1"/><path d="M14 14h2v2h-2z"/><path d="M20 14h2v2h-2z"/><path d="M14 20h2v2h-2z"/><path d="M20 20h2v2h-2z"/><path d="M17 17h2v2h-2z"/>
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

function IconMail({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,7 12,13 2,7"/>
    </svg>
  )
}

function IconBarChart({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>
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

// ─── HERO STAGGER STYLES (CSS keyframes, zero JS) ───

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
      @keyframes scaleIn {
        from { opacity: 0; transform: scale(0.85); }
        to { opacity: 1; transform: scale(1); }
      }

      .hero-stagger > * {
        opacity: 0;
        animation-fill-mode: forwards;
        animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1);
      }
      .hero-stagger .hero-badge     { --hero-rise: 6px; animation: heroFadeUp 500ms 0ms forwards cubic-bezier(0.23,1,0.32,1); }
      .hero-stagger .hero-title     { --hero-rise: 14px; animation: heroFadeUp 650ms 80ms forwards cubic-bezier(0.23,1,0.32,1); }
      .hero-stagger .hero-body      { --hero-rise: 10px; animation: heroFadeUp 550ms 180ms forwards cubic-bezier(0.23,1,0.32,1); }
      .hero-stagger .hero-sub       { --hero-rise: 6px; animation: heroFadeUp 500ms 240ms forwards cubic-bezier(0.23,1,0.32,1); }
      .hero-stagger .hero-cta       { --hero-rise: 8px; animation: heroFadeUp 500ms 300ms forwards cubic-bezier(0.23,1,0.32,1); }
      .hero-stagger .hero-cta-sub   { animation: heroFade 400ms 350ms forwards cubic-bezier(0.23,1,0.32,1); }
      .hero-stagger .hero-stats     { animation: heroFade 600ms 450ms forwards cubic-bezier(0.23,1,0.32,1); }

      .primeiro-num {
        opacity: 0;
        animation: scaleIn 700ms 200ms forwards cubic-bezier(0.23, 1, 0.32, 1);
      }

      @media (prefers-reduced-motion: reduce) {
        .hero-stagger > * { animation: none !important; opacity: 1 !important; }
        .primeiro-num { animation: none !important; opacity: 1 !important; }
      }
    `}} />
  )
}

// ─── SCORE MOCKUP (visual do produto) ───

function ScoreMockup() {
  return (
    <div
      className="rounded-2xl p-6 w-full max-w-[280px] mx-auto"
      style={{ background: 'rgba(20,184,166,0.06)', border: '1px solid rgba(20,184,166,0.18)' }}
    >
      <p className="text-[11px] font-bold tracking-[2px] uppercase mb-4" style={{ color: 'var(--accent)' }}>
        Score Destaka
      </p>
      <div className="flex items-end gap-3 mb-5">
        <span className="font-display font-bold text-white tracking-[-2px]" style={{ fontSize: 48, lineHeight: 1 }}>73</span>
        <span className="text-[14px] mb-1" style={{ color: 'var(--text-tertiary)' }}>/100</span>
      </div>
      <div className="space-y-3">
        {[
          { label: 'Completude', value: 85, color: '#14B8A6' },
          { label: 'Reputação', value: 72, color: '#14B8A6' },
          { label: 'Visibilidade', value: 58, color: '#C4622D' },
          { label: 'Retenção', value: 65, color: '#C8922A' },
        ].map((item) => (
          <div key={item.label}>
            <div className="flex justify-between text-[12px] mb-1">
              <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
              <span className="font-display font-bold" style={{ color: item.color }}>{item.value}</span>
            </div>
            <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${item.value}%`, background: item.color, transition: 'width 1s cubic-bezier(0.23,1,0.32,1)' }}
              />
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
        aria-label="Navegacao principal"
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
          <a href="#recursos" className="hover:text-white transition-colors">Recursos</a>
        </div>
        <Button variant="primary" size="sm" href="/login">
          Entrar
        </Button>
      </nav>
    </div>
  )
}

// ─── HERO (com stagger CSS) ───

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

          {/* Left: text with stagger */}
          <div className="hero-stagger">
            <div className="hero-badge">
              <Badge className="mb-6">
                Para quem merece ser encontrado primeiro
              </Badge>
            </div>

            <h1
              id="hero-heading"
              className="hero-title font-display font-bold text-white leading-[1.08] tracking-[-1.5px] mb-6"
              style={{ fontSize: 'clamp(34px, 4.5vw, 56px)' }}
            >
              Seu cliente está no Google agora, procurando o que você faz.<br />
              <em className="not-italic" style={{ color: 'var(--accent)' }}>Ele vai te encontrar?</em>
            </h1>

            <p
              className="hero-body leading-relaxed mb-4"
              style={{ color: 'var(--text-secondary)', fontSize: 'clamp(16px, 1.8vw, 18px)', lineHeight: 1.7 }}
            >
              O Google Meu Negócio decide quem aparece primeiro quando alguém busca perto de você. Para aparecer primeiro, seu perfil precisa ser o mais completo e o mais ativo da região.
            </p>

            <p
              className="hero-sub mb-10"
              style={{ color: 'var(--text-tertiary)', fontSize: 'clamp(14px, 1.5vw, 16px)', lineHeight: 1.7 }}
            >
              Faça o diagnóstico gratuito e veja onde você está perdendo clientes.
            </p>

            <div className="hero-cta">
              <Button variant="primary" size="lg" href="/login">
                <PinIcon size={16} color="#fff" bg="var(--accent)" />
                Fazer diagnóstico gratuito
                <span className="w-7 h-7 rounded-full bg-black/20 flex items-center justify-center flex-shrink-0 text-[13px]">→</span>
              </Button>
            </div>

            <p className="hero-cta-sub mt-4 text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
              Grátis. Sem cartão de crédito. Resultado em 30 segundos.
            </p>
          </div>

          {/* Right: stats card with stagger */}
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
                  { end: 46, suffix: '%', label: 'das buscas no Google são locais', desc: 'Se você não aparece, o concorrente do lado aparece.' },
                  { end: 76, suffix: '%', label: 'visitam o negócio no mesmo dia', desc: 'Quem busca um serviço perto tem urgência. Visibilidade é conversão.' },
                  { end: 88, suffix: '%', label: 'confiam em avaliações online', desc: 'Perfis sem resposta perdem credibilidade imediatamente.' },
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

// ─── CUSTO DA INVISIBILIDADE ───

function CustoDaInvisibilidade() {
  const impactos = [
    {
      icon: <IconSearch size={28} />,
      titulo: 'Perfil fraco, negócio invisível',
      desc: 'Cada campo vazio e cada semana sem atividade empurram você para baixo. O Google mostra quem está otimizado.',
    },
    {
      icon: <IconPen size={28} />,
      titulo: 'Sem posts, sem relevância',
      desc: 'O Google prioriza perfis ativos. Sem posts recentes, o algoritmo entende que o negócio parou.',
    },
    {
      icon: <IconStar size={28} />,
      titulo: 'Avaliações ignoradas afastam',
      desc: 'Uma avaliação negativa sem resposta pesa mais do que dez positivas. O Google percebe, o cliente também.',
    },
  ]

  return (
    <section aria-label="O custo da invisibilidade" style={{ background: 'rgba(20,184,166,0.04)', borderTop: '1px solid rgba(20,184,166,0.15)', borderBottom: '1px solid rgba(20,184,166,0.15)' }}>
      <div className="max-w-4xl mx-auto px-6 py-20">
        <FadeIn className="text-center mb-16">
          <p className="text-[11px] font-bold tracking-[2px] uppercase mb-5" style={{ color: 'var(--accent)' }}>
            O custo da invisibilidade
          </p>
          <h2
            className="font-display font-bold text-white leading-[1.15] tracking-[-1px] mb-5"
            style={{ fontSize: 'clamp(24px, 3.5vw, 36px)' }}
          >
            Seu perfil está parado.<br className="hidden md:block" />
            O concorrente do lado, não.
          </h2>
          <p className="text-[16px] max-w-xl mx-auto" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            O Google Meu Negócio não é uma vitrine opcional. É onde o seu cliente decide entre você e o concorrente, antes de ligar, antes de visitar, antes de qualquer outra coisa.
          </p>
        </FadeIn>

        <div className="grid md:grid-cols-3 gap-6 mb-14">
          {impactos.map((item, i) => (
            <FadeIn key={item.titulo} delay={i * 60} rise={10}>
              <div
                className="p-[2px] rounded-2xl h-full"
                style={{ background: 'rgba(20,184,166,0.10)', boxShadow: '0 0 0 1px rgba(20,184,166,0.22)' }}
              >
                <div
                  className="rounded-[14px] p-8 h-full flex flex-col"
                  style={{ background: '#071a19', boxShadow: 'inset 0 1px 1px rgba(20,184,166,0.10)' }}
                >
                  {item.icon}
                  <h3 className="font-display font-bold text-[16px] text-white mb-3 mt-5">{item.titulo}</h3>
                  <p className="text-[15px]" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{item.desc}</p>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>

        <FadeIn className="max-w-2xl mx-auto mb-14">
          <div
            className="p-[2px] rounded-2xl"
            style={{ background: 'rgba(20,184,166,0.10)', boxShadow: '0 0 0 1px rgba(20,184,166,0.22)' }}
          >
            <div
              className="rounded-[14px] p-8 text-center"
              style={{ background: '#071a19', boxShadow: 'inset 0 1px 1px rgba(20,184,166,0.10)' }}
            >
              <p className="text-[16px] leading-relaxed mb-2" style={{ color: 'var(--text-secondary)' }}>
                Perfis com Destaka recebem até
              </p>
              <p className="font-display font-bold text-white tracking-[-1px] mb-2" style={{ fontSize: 'clamp(28px, 4vw, 40px)' }}>
                <span style={{ color: '#14B8A6' }}>7x mais cliques</span> no Google
              </p>
              <p className="text-[15px]" style={{ color: 'var(--text-tertiary)' }}>
                Mais cliques, mais ligações, mais clientes na sua porta.
              </p>
            </div>
          </div>
        </FadeIn>

        <FadeIn className="max-w-2xl mx-auto mb-14">
          <div
            className="p-[2px] rounded-2xl"
            style={{ background: 'rgba(255,255,255,0.06)', boxShadow: '0 0 0 1px rgba(255,255,255,0.10)' }}
          >
            <div
              className="rounded-[14px] px-8 py-7 flex flex-col sm:flex-row items-center gap-5"
              style={{ background: '#071a19', boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.08)' }}
            >
              <div className="flex-shrink-0">
                <IconShield size={32} />
              </div>
              <p className="text-[15px] text-center sm:text-left" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                <span className="font-display font-bold text-white">Garantia Destaka:</span> seu score sobe no mínimo 15 pontos em 30 dias. Se não subir, devolvemos 100% do valor. Sem perguntas.
              </p>
            </div>
          </div>
        </FadeIn>

        <FadeIn className="text-center">
          <Button variant="primary" size="lg" href="/login">
            <PinIcon size={16} color="#fff" bg="var(--accent)" />
            Fazer diagnóstico gratuito
            <span className="w-7 h-7 rounded-full bg-black/20 flex items-center justify-center flex-shrink-0 text-[13px]">→</span>
          </Button>
          <p className="mt-4 text-[14px]" style={{ color: 'var(--text-tertiary)' }}>
            Descubra quanto seu perfil pode melhorar.
          </p>
        </FadeIn>
      </div>
    </section>
  )
}

// ─── APARECER PRIMEIRO (com scale-in do "1o") ───

function AparecerPrimeiro() {
  return (
    <section aria-label="Aparecer primeiro" style={{ background: 'rgba(20,184,166,0.04)', borderTop: '1px solid rgba(20,184,166,0.15)', borderBottom: '1px solid rgba(20,184,166,0.15)' }}>
      <div className="max-w-4xl mx-auto px-6 py-28">
        <div className="grid md:grid-cols-[auto_1fr] gap-12 items-center">
          <FadeIn rise={0}>
            <div
              className="primeiro-num font-display font-bold leading-none tracking-[-4px] text-center md:text-left"
              style={{ fontSize: 'clamp(72px, 10vw, 120px)', color: '#14B8A6' }}
            >
              1º
            </div>
          </FadeIn>
          <FadeIn delay={100}>
            <div>
              <h2
                className="font-display font-bold text-white leading-[1.15] tracking-[-1px] mb-5"
                style={{ fontSize: 'clamp(24px, 3vw, 34px)' }}
              >
                Você é o melhor no que faz.<br className="hidden md:block" />
                O Google só precisa saber disso.
              </h2>
              <p className="text-[16px] mb-8" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                O primeiro lugar no Google vai para quem tem o perfil mais completo, mais ativo, com mais avaliações. O Destaka cuida de tudo isso no piloto automático, para que o primeiro lugar seja seu.
              </p>
              <Button variant="primary" size="md" href="/login">
                Ver a nota do meu perfil →
              </Button>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  )
}

// ─── MANIFESTO (com tipografia mais editorial) ───

function Manifesto() {
  return (
    <section
      aria-labelledby="manifesto-heading"
      className="px-6 py-32 relative overflow-hidden"
      style={{ background: 'var(--bg-gradient)' }}
    >
      <div className="absolute pointer-events-none" style={{ inset: 0, background: 'radial-gradient(ellipse 50% 40% at 90% 0%, rgba(20,184,166,0.08) 0%, transparent 70%)' }} />

      <div className="max-w-5xl mx-auto relative z-10">
        <div className="grid md:grid-cols-[1fr_340px] gap-16 items-start">

          <div>
            <FadeIn>
              <div className="mb-8">
                <PinIcon size={48} />
              </div>
            </FadeIn>

            <FadeIn delay={60}>
              <h2
                id="manifesto-heading"
                className="font-display font-bold text-white leading-[1.2] tracking-[-1px] mb-10 max-w-[520px]"
                style={{ fontSize: 'clamp(24px, 3vw, 34px)' }}
              >
                Você construiu o seu negócio na raça. Cada cliente conquistado, cada ano de reputação.
              </h2>
            </FadeIn>

            <div className="space-y-6">
              <FadeIn delay={120}>
                <p className="text-[16px]" style={{ color: 'rgba(255,255,255,0.55)', lineHeight: 1.7 }}>
                  E hoje, quando alguém procura no Google, quem aparece é o concorrente do lado. O que faz menos. O que cobra mais. O que tem metade da sua experiência.
                </p>
              </FadeIn>
              <FadeIn delay={160}>
                {/* Frase-chave com destaque editorial */}
                <p
                  className="font-display font-bold leading-[1.3]"
                  style={{ color: 'rgba(255,255,255,0.90)', fontSize: 'clamp(18px, 2.2vw, 22px)' }}
                >
                  Não é injusto. É técnico.<br />
                  O Google Meu Negócio não conhece você. Ainda.
                </p>
              </FadeIn>
              <FadeIn delay={200}>
                <p className="text-[16px]" style={{ color: 'rgba(255,255,255,0.55)', lineHeight: 1.7 }}>
                  O Destaka existe para isso. Para traduzir a qualidade do seu trabalho em linguagem que o Google entende. Para fazer o invisível aparecer.
                </p>
              </FadeIn>
              <FadeIn delay={240}>
                <p className="text-[16px]" style={{ color: 'rgba(255,255,255,0.55)', lineHeight: 1.7 }}>
                  Para garantir que, quando o cliente certo estiver buscando, ele vai te encontrar primeiro.

                </p>
              </FadeIn>
            </div>
          </div>

          <FadeIn delay={200} className="md:sticky md:top-32 flex flex-col items-start">
            <div className="p-[2px] rounded-2xl mb-8 w-full" style={{ background: 'rgba(20,184,166,0.10)', boxShadow: '0 0 0 1px rgba(20,184,166,0.22)' }}>
              <div
                className="p-8 rounded-[14px]"
                style={{ background: '#071a19', boxShadow: 'inset 0 1px 1px rgba(20,184,166,0.10)' }}
              >
                <p
                  className="font-display font-bold text-[18px] leading-[1.4]"
                  style={{ color: 'var(--accent-bright)' }}
                >
                  Quem faz bem feito não deveria perder clientes por causa de algoritmo.
                </p>
              </div>
            </div>

            <p className="text-[14px] font-medium mb-6" style={{ color: 'var(--text-tertiary)' }}>
              Se você sabe que merece aparecer, comece aqui.
            </p>

            <Button variant="primary" size="lg" href="/login" className="whitespace-nowrap">
              <PinIcon size={16} color="#fff" bg="var(--accent)" />
              Fazer diagnóstico gratuito
              <span className="w-7 h-7 rounded-full bg-black/20 flex items-center justify-center flex-shrink-0 text-[13px]">→</span>
            </Button>

            <p className="mt-5 text-[13px]" style={{ color: 'var(--text-muted)' }}>
              Grátis. Sem cartão. Resultado em 30 segundos.
            </p>
          </FadeIn>

        </div>
      </div>
    </section>
  )
}

// ─── COMO FUNCIONA (steps limpos + score mockup ao lado) ───

function ComoFunciona() {
  const steps = [
    {
      title: 'Veja a nota do seu perfil',
      desc: 'Em 30 segundos, o Destaka analisa seu Google Meu Negócio e gera uma nota de 0 a 100. Você vê exatamente o que está te prejudicando.',
      cta: 'Fazer diagnóstico gratuito',
      href: '/login',
    },
    {
      title: 'Conecte seu Google',
      desc: 'Um clique para autorizar. O Destaka acessa seu perfil e começa a trabalhar. Sem formulários, sem configuração técnica.',
      cta: null,
      href: null,
    },
    {
      title: 'O Destaka cuida de tudo',
      desc: 'Posts semanais, respostas para avaliações, sugestões de fotos, serviços otimizados. Você cuida do seu negócio. O Destaka cuida do seu Google.',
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
          {/* Steps */}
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

          {/* Score Mockup ao lado */}
          <FadeIn delay={200} rise={12} className="hidden md:block md:sticky md:top-32">
            <ScoreMockup />
          </FadeIn>
        </div>
      </div>
    </section>
  )
}

// ─── RECURSOS (icones distintos por feature) ───

function Recursos() {
  const features: {
    title: string
    desc: string
    span: string
    large?: boolean
    wide?: boolean
    icon: React.ReactNode
  }[] = [
    { icon: <IconSearch size={28} />, title: 'Descubra por que você não aparece', desc: 'Em 30 segundos, veja o que está errado no seu Google Meu Negócio. Diagnóstico claro, sem achismo.', span: 'lg:col-span-7', large: true },
    { icon: <IconPen size={22} />, title: 'Clientes te encontram sem você fazer nada', desc: 'Toda semana, conteúdo novo no seu perfil, escrito para o seu tipo de negócio e a sua cidade.', span: 'lg:col-span-5' },
    { icon: <IconStar size={22} />, title: 'Avaliação negativa? Já está respondida.', desc: 'Cada avaliação recebe resposta personalizada e profissional. Inclusive as de uma estrela.', span: 'lg:col-span-4' },
    { icon: <IconCamera size={22} />, title: '42% mais clientes pedem rota até você', desc: 'Perfis com fotos atualizadas recebem 42% mais pedidos de rota no Google Meu Negócio.', span: 'lg:col-span-4' },
    { icon: <IconList size={22} />, title: 'Seu negócio aparece para quem busca o que você faz', desc: 'Serviços cadastrados com os termos que os clientes realmente digitam no Google.', span: 'lg:col-span-4' },
    { icon: <IconTrending size={22} />, title: 'Saiba o que seus clientes digitam para te encontrar', desc: 'As buscas reais que trazem gente ao seu perfil, com sugestões para atrair mais clientes da sua região.', span: 'sm:col-span-2 lg:col-span-12', wide: true },
    { icon: <IconQR size={22} />, title: 'Mais avaliações 5 estrelas, no automático', desc: 'Um código QR no balcão. O cliente escaneia e avalia na hora. Mais avaliações, mais confiança, mais movimento.', span: 'lg:col-span-5' },
    { icon: <IconShield size={22} />, title: 'Ninguém mexe no seu perfil sem você saber', desc: 'Alerta imediato se alguém alterar informações do seu Google Meu Negócio sem autorização.', span: 'lg:col-span-7' },
    { icon: <IconMail size={22} />, title: 'Toda segunda você sabe o que foi feito', desc: 'Resumo no email com tudo que o Destaka fez na semana. Sem precisar abrir painel.', span: 'lg:col-span-6' },
    { icon: <IconBarChart size={22} />, title: 'Veja o impacto real no seu negócio', desc: 'Relatório mensal com o que melhorou, quantas pessoas te encontraram e o que mudou nas buscas.', span: 'lg:col-span-6' },
  ]

  return (
    <section id="recursos" aria-labelledby="recursos-heading" className="px-6 py-24" style={{ background: 'var(--bg-gradient)' }}>
      <div className="max-w-5xl mx-auto">
        <FadeIn className="text-center mb-16">
          <h2
            id="recursos-heading"
            className="font-display font-bold leading-[1.1] tracking-[-1px] mb-5"
            style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', color: '#fff' }}
          >
            Tudo no piloto automático.<br />
            <span style={{ color: 'var(--text-secondary)' }}>Sem depender de você.</span>
          </h2>
          <p className="text-[16px] max-w-xl mx-auto" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            O Destaka cuida da sua visibilidade no Google enquanto você cuida do seu negócio.
          </p>
        </FadeIn>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5">
          {features.map((f, i) => (
            <FadeIn
              key={f.title}
              delay={Math.min(i * 50, 250)}
              rise={10}
              className={f.span}
            >
              <div
                className="p-[2px] rounded-2xl h-full transition-transform duration-200 hover:-translate-y-1"
                style={{
                  background: 'rgba(20,184,166,0.10)',
                  boxShadow: '0 0 0 1px rgba(20,184,166,0.22)',
                  transitionTimingFunction: 'cubic-bezier(0.23,1,0.32,1)',
                }}
              >
                <div
                  className={`rounded-[14px] h-full ${f.wide ? 'flex flex-col sm:flex-row gap-6 p-7' : f.large ? 'flex gap-5 p-8' : 'flex gap-4 p-7'}`}
                  style={{ background: '#071a19', boxShadow: 'inset 0 1px 1px rgba(20,184,166,0.10)' }}
                >
                  {f.icon}
                  <div>
                    <h3 className={`font-display font-bold mb-2 text-white ${f.large ? 'text-[17px]' : 'text-[15px]'}`}>
                      {f.title}
                    </h3>
                    <p className="text-[14px]" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{f.desc}</p>
                  </div>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>

        <FadeIn className="text-center mt-16">
          <Button variant="primary" size="lg" href="/login">
            <PinIcon size={16} color="#fff" bg="var(--accent)" />
            Fazer diagnóstico gratuito
            <span className="w-7 h-7 rounded-full bg-black/20 flex items-center justify-center flex-shrink-0 text-[13px]">→</span>
          </Button>
          <p className="mt-4 text-[14px]" style={{ color: 'var(--text-tertiary)' }}>
            Descubra quanto seu perfil pode melhorar.
          </p>
        </FadeIn>
      </div>
    </section>
  )
}

// ─── FAQ ───

const FAQ_ITEMS = [
  { q: 'Preciso dar acesso ao meu Google?', a: 'Sim, conexão segura via OAuth oficial do Google. Não armazenamos sua senha.' },
  { q: 'Tem contrato ou fidelidade?', a: 'Não. Cancele quando quiser, sem multa. E se seu score não subir pelo menos 15 pontos em 30 dias, devolvemos 100% do valor.' },
  { q: 'Funciona na minha cidade?', a: 'Sim, funciona em qualquer cidade do Brasil.' },
  { q: 'Quanto tempo para ver resultado?', a: 'Seu perfil começa a ser otimizado em minutos. Resultados visíveis nas buscas em 2 a 4 semanas.' },
  { q: 'Já uso outras plataformas. Preciso do Destaka?', a: 'São complementares. Plataformas são marketplaces. O Google Meu Negócio é onde 46% das buscas locais acontecem. O Destaka otimiza seu perfil lá.' },
  { q: 'É seguro?', a: '100%. Conexão via API oficial do Google. Dados protegidos. Conformidade LGPD.' },
]

function FAQ() {
  return (
    <section aria-labelledby="faq-heading" className="px-6 py-20" style={{ background: '#071a19', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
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

        <div className="space-y-0 divide-y" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          {FAQ_ITEMS.map((item, i) => (
            <FadeIn key={item.q} delay={i * 40} rise={6}>
              <div className="py-6" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <h3 className="font-display font-bold text-[15px] text-white mb-2">{item.q}</h3>
                <p className="text-[14px]" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{item.a}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── FOOTER ───

function Footer() {
  return (
    <footer className="px-6 py-12" style={{ background: '#071825', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-5">
        <Logo size="sm" />
        <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
          Google Meu Negócio no piloto automático. Para quem merece ser encontrado primeiro.
        </p>
        <div className="flex flex-col items-center md:items-end gap-3">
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
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Destaka é uma plataforma desenvolvida e operada por{' '}
            <a href="https://unlmtd.etc.br" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" style={{ color: 'var(--text-muted)' }}>
              UNLMTD
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}

// ─── PAGE ───

export default function ProtoPage() {
  return (
    <>
      <HeroStyles />
      <Nav />
      <main>
        <Hero />
        <CustoDaInvisibilidade />
        <AparecerPrimeiro />
        <Manifesto />
        <ComoFunciona />
        <Recursos />
        <FAQ />
      </main>
      <Footer />
    </>
  )
}
