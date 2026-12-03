export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthOrg } from '@/lib/api/with-auth'
import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { getStripe } from '@/lib/stripe'

function adminDb() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

// POST /api/users/delete-account
// Deleta todos os dados do usuario e a conta
// Body: { confirm: string } — deve ser igual ao email do usuario
export async function POST(request: NextRequest) {
  return handler(request)
}

export async function DELETE(request: NextRequest) {
  return handler(request)
}

async function handler(request: NextRequest) {
  try {
    const auth = await getAuthOrg()
    if (auth.error) return auth.error

    const { orgId, user } = auth

    // Validar campo confirm === email do usuario
    let body: Record<string, unknown> = {}
    try {
      body = await request.json()
    } catch { /* body vazio ou nao-JSON e aceito para backwards compat */ }

    if (body.confirm !== undefined && body.confirm !== user.email) {
      return NextResponse.json({ error: 'Confirmacao invalida. Digite seu email para confirmar.' }, { status: 400 })
    }

    const db = adminDb()
    const stripe = getStripe()

    // Cancelar subscription ativa no Stripe antes de deletar dados
    try {
      if (user.email) {
        const customers = await stripe.customers.list({ email: user.email, limit: 1 })
        if (customers.data.length > 0) {
          const subscriptions = await stripe.subscriptions.list({
            customer: customers.data[0].id,
            status: 'active',
            limit: 1,
          })
          if (subscriptions.data.length > 0) {
            await stripe.subscriptions.cancel(subscriptions.data[0].id)
            console.log(`[delete-account] Subscription ${subscriptions.data[0].id} cancelada para ${user.email}`)
          }
        }
      }
    } catch (stripeErr) {
      console.error('[delete-account] Erro ao cancelar subscription no Stripe:', stripeErr)
      // Nao bloqueia a exclusao se o Stripe falhar
    }

    // Deletar em ordem (respeitar FKs)
    await db.from('posts').delete().eq('organization_id', orgId)
    await db.from('review_responses').delete().eq('organization_id', orgId)
    await db.from('reviews').delete().eq('organization_id', orgId)
    await db.from('scores').delete().eq('organization_id', orgId)
    await db.from('gbp_profiles').delete().eq('organization_id', orgId)
    await db.from('google_tokens').delete().eq('organization_id', orgId)
    await db.from('professionals').delete().eq('organization_id', orgId)
    await db.from('organizations').delete().eq('id', orgId)

    // Deletar usuario auth
    await db.auth.admin.deleteUser(user.id)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[delete-account] Erro:', err)
    return NextResponse.json({ error: 'Falha ao excluir conta' }, { status: 500 })
  }
}
