export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getAuthOrg, privateJson } from '@/lib/api/with-auth'

export async function POST() {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId, supabase } = auth

  const { data: existing } = await supabase
    .from('competitors')
    .select('id')
    .eq('organization_id', orgId)

  return NextResponse.json({
    discovered: existing?.length ?? 0,
    errors: [],
  })
}

export async function GET() {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId, supabase } = auth

  const [
    { data: competitors },
    { data: org },
    { data: gbp },
  ] = await Promise.all([
    supabase
      .from('competitors')
      .select('id, place_id, name, avg_rating, review_count, address, photo_count, categories, has_website, benchmark_data, last_tracked_at')
      .eq('organization_id', orgId),
    supabase
      .from('organizations')
      .select('name')
      .eq('id', orgId)
      .maybeSingle(),
    supabase
      .from('gbp_profiles')
      .select('id, audit_report')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  const auditReport = gbp?.audit_report as {
    avg_rating?: number
    review_count?: number
  } | null

  const mappedCompetitors = (competitors ?? []).map((c: {
    id: string
    place_id: string
    name: string
    avg_rating: number | null
    review_count: number
    address: string | null
    photo_count: number
    categories: string[]
    has_website: boolean
    benchmark_data: unknown
    last_tracked_at: string
  }) => ({
    id: c.id,
    profile_id: orgId,
    place_id: c.place_id,
    name: c.name,
    avg_rating: c.avg_rating,
    review_count: c.review_count,
    address: c.address,
    photo_count: c.photo_count,
    categories: c.categories ?? [],
    has_website: c.has_website,
    benchmark_data: c.benchmark_data,
    last_tracked_at: c.last_tracked_at,
  }))

  return privateJson({
    profile: {
      id: gbp?.id ?? orgId,
      name: org?.name ?? 'Meu Perfil',
      avg_rating: auditReport?.avg_rating ?? null,
      review_count: auditReport?.review_count ?? null,
    },
    competitors: mappedCompetitors,
  })
}
