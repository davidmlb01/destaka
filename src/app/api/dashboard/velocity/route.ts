export const dynamic = 'force-dynamic'

import { getAuthOrg, privateJson } from '@/lib/api/with-auth'
import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { predictOvertake } from '@/lib/ranking/overtake-predictor'

function admin() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

interface SnapshotRow {
  name: string
  review_count: number
  snapshot_date: string
  is_self: boolean
}

export async function GET() {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId } = auth
  const db = admin()

  // Buscar últimas 12 semanas de snapshots
  const twelveWeeksAgo = new Date()
  twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 84)

  const { data: snapshots } = await db
    .from('competitor_snapshots')
    .select('name, review_count, snapshot_date, is_self')
    .eq('organization_id', orgId)
    .gte('snapshot_date', twelveWeeksAgo.toISOString().slice(0, 10))
    .order('snapshot_date', { ascending: true })

  if (!snapshots?.length) {
    return privateJson({ empty: true, series: [] })
  }

  // Agrupar por nome -> serie temporal
  const byName = new Map<string, { date: string; count: number }[]>()
  const selfName = { value: '' }

  for (const s of snapshots as SnapshotRow[]) {
    if (s.is_self) selfName.value = s.name
    if (!byName.has(s.name)) byName.set(s.name, [])
    byName.get(s.name)!.push({ date: s.snapshot_date, count: s.review_count })
  }

  // Sanitizar series: remover pontos com count=0 no inicio se ha pontos posteriores > 0
  // (corrige snapshots historicos com dados errados antes dos fixes de sync)
  for (const [name, points] of byName.entries()) {
    const hasNonZero = points.some(p => p.count > 0)
    if (hasNonZero) {
      const cleaned = points.filter((p, i) => {
        if (p.count > 0) return true
        // Manter zero se todos os pontos seguintes tambem sao zero (negocio real sem reviews)
        return !points.slice(i + 1).some(next => next.count > 0)
      })
      if (cleaned.length !== points.length) {
        byName.set(name, cleaned)
      }
    }
  }

  // Montar series: self primeiro, depois concorrentes (top 3 por review_count atual)
  const series: { name: string; isSelf: boolean; data: { date: string; count: number }[] }[] = []

  if (selfName.value && byName.has(selfName.value)) {
    series.push({ name: selfName.value, isSelf: true, data: byName.get(selfName.value)! })
    byName.delete(selfName.value)
  }

  // Ordenar concorrentes pelo último review_count (descendente), pegar top 3
  const competitors = Array.from(byName.entries())
    .map(([name, data]) => ({ name, data, lastCount: data[data.length - 1]?.count ?? 0 }))
    .sort((a, b) => b.lastCount - a.lastCount)
    .slice(0, 3)

  for (const c of competitors) {
    series.push({ name: c.name, isSelf: false, data: c.data })
  }

  // Calcular velocidades e previsões de ultrapassagem (Story 5.5)
  function calcVelocity(data: { date: string; count: number }[]): number {
    if (data.length < 2) return 0
    const first = data[0]
    const last = data[data.length - 1]
    const weeks = Math.max(1, (new Date(last.date).getTime() - new Date(first.date).getTime()) / (7 * 24 * 60 * 60 * 1000))
    return Math.round(((last.count - first.count) / weeks) * 10) / 10
  }

  const velocityEntries = series.map(s => ({
    name: s.name,
    currentCount: s.data[s.data.length - 1]?.count ?? 0,
    weeklyVelocity: calcVelocity(s.data),
    isSelf: s.isSelf,
  }))

  const predictions = predictOvertake(velocityEntries)

  return privateJson({ series, predictions })
}
