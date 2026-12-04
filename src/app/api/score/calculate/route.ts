export const dynamic = 'force-dynamic'

// Calcula e retorna o Score Destaka atual da organização
import { NextRequest, NextResponse } from 'next/server'
import { getAuthOrg } from '@/lib/api/with-auth'
import { inngest } from '@/lib/inngest/client'

export async function POST(_request: NextRequest) {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId, supabase } = auth

  // Dispara cálculo via Inngest (assíncrono)
  await inngest.send({
    name: 'destaka/score.calculate.requested',
    data: { organization_id: orgId },
  })

  return NextResponse.json({ status: 'queued' })
}

export async function GET(_request: NextRequest) {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId, supabase } = auth

  // Retorna o score mais recente + histórico dos últimos 30 dias
  const [{ data: latest }, { data: history }] = await Promise.all([
    supabase
      .from('scores')
      .select('*')
      .eq('organization_id', orgId)
      .order('snapshot_date', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('scores')
      .select('total, gmb_completude, reputacao, visibilidade, retencao, conversao, faixa, tendencia, snapshot_date')
      .eq('organization_id', orgId)
      .order('snapshot_date', { ascending: false })
      .limit(30),
  ])

  return NextResponse.json({
    current: latest ?? null,
    history: history ?? [],
  })
}
