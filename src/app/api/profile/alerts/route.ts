export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
import { getAuthOrg } from '@/lib/api/with-auth'
import { createClient as createAdminSupa } from '@supabase/supabase-js'

function adminDb() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function GET() {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId } = auth
  const db = adminDb()

  const alerts: Array<{ id: string; type: string; message: string; severity: string }> = []

  // Token Google ausente ou stale
  const { data: token } = await db.from('google_tokens').select('updated_at').eq('organization_id', orgId).maybeSingle()
  if (!token) {
    alerts.push({ id: 'token_missing', type: 'token', message: 'Conecte seu Google Meu Negocio para ativar o piloto automatico', severity: 'error' })
  } else {
    const diff = Date.now() - new Date(token.updated_at ?? 0).getTime()
    if (diff > 7 * 24 * 60 * 60 * 1000) {
      alerts.push({ id: 'token_stale', type: 'token', message: 'Reconecte seu Google para manter os dados atualizados', severity: 'warning' })
    }
  }

  // Reviews pendentes de resposta
  const { count: pendingReviews } = await db.from('review_responses').select('id', { count: 'exact', head: true }).eq('organization_id', orgId).eq('status', 'pending')
  if (pendingReviews && pendingReviews > 0) {
    alerts.push({ id: 'pending_reviews', type: 'reviews', message: `${pendingReviews} avaliacao(oes) aguardando resposta`, severity: 'info' })
  }

  // Posts pendentes de aprovacao
  const { count: pendingPosts } = await db.from('posts').select('id', { count: 'exact', head: true }).eq('organization_id', orgId).eq('status', 'pending')
  if (pendingPosts && pendingPosts > 0) {
    alerts.push({ id: 'pending_posts', type: 'posts', message: `${pendingPosts} post(s) aguardando aprovacao`, severity: 'info' })
  }

  return NextResponse.json({ alerts })
}

export async function POST() {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  return NextResponse.json({ status: 'ok' })
}

export async function PATCH(req: Request) {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error

  const body = await req.json().catch(() => ({})) as { alertId?: string; action?: string }
  if (!body.alertId) {
    return NextResponse.json({ error: 'alertId obrigatorio' }, { status: 400 })
  }

  // Alertas sao in-memory por enquanto (GET retorna []). Acknowledge e aceito.
  return NextResponse.json({ status: 'acknowledged', alertId: body.alertId, action: body.action ?? 'ok' })
}
