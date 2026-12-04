export const dynamic = 'force-dynamic'

// Cria sessao de checkout no Stripe
// Inclui logica de indicacao (referral): aplica cupom e armazena codigo no metadata
import { NextRequest, NextResponse } from 'next/server'
import { getAuthOrg } from '@/lib/api/with-auth'
import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { getStripe, PLAN } from '@/lib/stripe'
import { REFERRAL_COOKIE_NAME } from '@/lib/referral/constants'
import { isActiveSubscriber } from '@/lib/subscription'

function createServiceClient() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function POST(request: NextRequest) {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { user, orgId } = auth

  // Subscriber ativo nao deve criar nova sessao de checkout
  const alreadySubscribed = await isActiveSubscriber(orgId)
  if (alreadySubscribed) {
    const origin = process.env.NEXT_PUBLIC_APP_URL ?? 'https://destaka.com.br'
    return NextResponse.json({ url: `${origin}/onboarding?checkout=success` })
  }

  if (!user.email) {
    return NextResponse.json({ error: 'Email não encontrado na conta' }, { status: 400 })
  }

  const admin = createServiceClient()
  const stripe = getStripe()

  // Buscar nome da org
  const { data: org } = await admin
    .from('organizations')
    .select('name')
    .eq('id', orgId)
    .maybeSingle()

  // Buscar customer existente no Stripe por email, ou criar novo
  let customerId: string | null = null
  try {
    const existingCustomers = await stripe.customers.list({ email: user.email, limit: 1 })
    if (existingCustomers.data.length > 0) {
      customerId = existingCustomers.data[0].id
    } else {
      const customer = await stripe.customers.create({
        email: user.email,
        name: (org as Record<string, unknown>)?.name as string ?? user.email,
        metadata: { organization_id: orgId },
      })
      customerId = customer.id
    }
  } catch (e) {
    console.error('[stripe/checkout] Erro ao buscar/criar customer:', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'Erro ao preparar pagamento. Tente novamente.' }, { status: 502 })
  }

  // --- Referral: verificar cookie de indicacao (com fallback para org) ---
  let referralCode: string | null = null
  let referralCouponId: string | null = null

  // Fonte 1: cookie destaka_ref (setado pelo proxy em ?ref=CODE)
  let refValue = request.cookies.get(REFERRAL_COOKIE_NAME)?.value ?? null

  // Fonte 2: fallback para referred_by_code salvo na org (sobrevive ao cookie)
  if (!refValue) {
    const { data: orgRef } = await admin
      .from('organizations')
      .select('referred_by_code')
      .eq('id', orgId)
      .maybeSingle()

    if (orgRef?.referred_by_code) {
      refValue = orgRef.referred_by_code
      console.log(`[referral] Cookie ausente, usando referred_by_code da org: ${refValue}`)
    }
  }

  if (refValue) {
    try {
      const { data: codeRecord } = await admin
        .from('referral_codes')
        .select('code, owner_type, owner_user_id, stripe_coupon_id')
        .eq('code', refValue)
        .eq('active', true)
        .maybeSingle()

      if (codeRecord) {
        // Bloquear auto-indicacao: se o dono do codigo e o mesmo usuario
        const isSelfReferral =
          codeRecord.owner_type === 'client' &&
          codeRecord.owner_user_id === user.id

        if (isSelfReferral) {
          console.log(`[referral] Auto-indicacao bloqueada: user=${user.id}, code=${codeRecord.code}`)
        } else {
          referralCode = codeRecord.code
          referralCouponId = codeRecord.stripe_coupon_id ?? null
          console.log(`[referral] Codigo valido: ${referralCode}, cupom=${referralCouponId ?? 'nenhum'}`)
        }
      } else {
        console.log(`[referral] Codigo nao encontrado ou inativo: ${refValue}`)
      }
    } catch (refErr) {
      console.error('[referral] Erro ao verificar codigo de indicacao:', refErr)
    }
  }

  // Criar checkout session
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? 'https://destaka.com.br'

  // Metadata com referral e UTMs
  const sessionMetadata: Record<string, string> = { organization_id: orgId }
  const subscriptionMetadata: Record<string, string> = { organization_id: orgId }

  if (referralCode) {
    sessionMetadata.referral_code = referralCode
    subscriptionMetadata.referral_code = referralCode
  }

  // Capturar UTM params do query string
  const url = new URL(request.url)
  const utmParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
  for (const param of utmParams) {
    const value = url.searchParams.get(param)
    if (value) {
      sessionMetadata[param] = value
    }
  }

  // Se tem cupom de indicacao, usar discounts (nao pode usar allow_promotion_codes junto)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const checkoutParams: any = {
    customer: customerId,
    mode: 'subscription' as const,
    line_items: [{ price: PLAN.priceId, quantity: 1 }],
    success_url: `${origin}/onboarding?checkout=success`,
    cancel_url: `${origin}/diagnostico`,
    metadata: sessionMetadata,
    subscription_data: {
      metadata: subscriptionMetadata,
    },
    tax_id_collection: { enabled: true },
    customer_update: { name: 'auto', address: 'auto' },
  }

  if (referralCouponId) {
    checkoutParams.discounts = [{ coupon: referralCouponId }]
  } else {
    checkoutParams.allow_promotion_codes = true
  }

  try {
    const session = await stripe.checkout.sessions.create(checkoutParams)
    const response = NextResponse.json({ url: session.url })
    // Cookie de curta duração para validar o redirect pós-checkout sem depender de query param público
    response.cookies.set('checkout_pending', '1', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 300, // 5 minutos
      path: '/',
    })
    return response
  } catch (e) {
    console.error('[stripe/checkout] Erro ao criar sessão:', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'Erro ao iniciar pagamento. Tente novamente.' }, { status: 502 })
  }
}
