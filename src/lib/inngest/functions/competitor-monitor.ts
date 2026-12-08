// Story 003: Competitor Intelligence — monitoramento semanal + descoberta on-demand
// Dispara toda segunda-feira às 8h ou via evento destaka/competitors.discover.requested

import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { inngest } from '../client'
import { PlacesClient } from '@/lib/google/places-client'
import { analyzeCompetitors, type CompetitorSnapshot } from '@/lib/gbp/competitor-engine'
import { filterPlacesTypes } from '@/lib/google/places-utils'

function admin() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export const competitorMonitor = inngest.createFunction(
  {
    id: 'competitor-monitor',
    triggers: [
      { cron: '0 5 * * 1' }, // Segunda 5h UTC (antes do geo-grid-tracker as 6h)
      { event: 'destaka/competitors.discover.requested' },
    ],
  },
  async ({ event, step }) => {
    const db = admin()
    const mapsApiKey = process.env.GOOGLE_PLACES_API_KEY ?? process.env.GOOGLE_MAPS_API_KEY

    if (!mapsApiKey) {
      return { status: 'error', error: 'GOOGLE_PLACES_API_KEY não configurada' }
    }

    // Resolve quais organizações processar
    const orgIds: string[] = await step.run('resolve-orgs', async () => {
      if (event.name === 'destaka/competitors.discover.requested') {
        return [(event as unknown as { data: { organization_id: string } }).data.organization_id]
      }
      const { data } = await db.from('organizations').select('id').eq('subscription_status', 'active')
      return (data ?? []).map((r: { id: string }) => r.id)
    })

    const results: Array<{ org_id: string; status: string; competitors?: number; error?: string }> = []

    for (const orgId of orgIds) {
      const result = await step.run(`discover-competitors-${orgId}`, async () => {
        // Busca dados da organização e perfil GBP
        const { data: org } = await db
          .from('organizations')
          .select('id, name, specialty, google_review_count')
          .eq('id', orgId)
          .single()

        if (!org) return { org_id: orgId, status: 'skip', error: 'organização não encontrada' }

        const { data: profile } = await db
          .from('gbp_profiles')
          .select('id, location_id, address, photo_count, description, categories, audit_report')
          .eq('organization_id', orgId)
          .single()

        // profile_id legado (FK obrigatoria na tabela competitors)
        const { data: legacyProfile } = await db
          .from('gmb_profiles')
          .select('id')
          .eq('name', org.name)
          .maybeSingle()
        const profileId = legacyProfile?.id ?? profile?.id

        if (!profile?.address) {
          return { org_id: orgId, status: 'skip', error: 'endereço GBP não disponível' }
        }

        // Extrai lat/lng do endereço (formato da GBP API não inclui lat/lng diretamente)
        // Usa geocoding via Places text search como alternativa
        const address = profile.address as {
          addressLines?: string[]
          locality?: string
          administrativeArea?: string
          postalCode?: string
        }

        const addressQuery = [
          ...(address.addressLines ?? []),
          address.locality,
          address.administrativeArea,
          address.postalCode,
          'Brasil',
        ].filter(Boolean).join(', ')

        const places = new PlacesClient(mapsApiKey)

        // Geocodifica o endereço para obter lat/lng
        const geocodeUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json')
        geocodeUrl.searchParams.set('address', addressQuery)
        geocodeUrl.searchParams.set('key', mapsApiKey)

        const geoRes = await fetch(geocodeUrl.toString())
        const geoData = await geoRes.json() as {
          status: string
          results: Array<{ geometry: { location: { lat: number; lng: number } } }>
        }

        if (geoData.status !== 'OK' || !geoData.results[0]) {
          return { org_id: orgId, status: 'skip', error: 'geocodificação falhou' }
        }

        const { lat, lng } = geoData.results[0].geometry.location

        // Passa a specialty real do org para o Places search, sem sobreescrever com heuristicas de nome.
        // getEngineContext dentro de nearbySearch ja cobre todos os verticais do vocab.
        // Se specialty e null ou nao mapeada, o DEFAULT do vocab usa 'establishment' + 'negócio local',
        // que e generico demais. Nesse caso, tenta inferir pelo GBP primary category.
        const gbpCategories = profile.categories as string[] | null
        const gbpPrimaryCategory = gbpCategories?.[0] ?? null

        const effectiveSpecialty = org.specialty ?? null

        // Busca concorrentes proximos usando specialty real + GBP category como fallback
        const nearby = await places.nearbySearch({
          lat,
          lng,
          specialty: effectiveSpecialty,
          gbpCategory: gbpPrimaryCategory,
        })
        const filtered = PlacesClient.excludeSelf(nearby, org.name)
        const top5 = filtered.slice(0, 5)

        if (top5.length === 0) {
          return { org_id: orgId, status: 'skip', error: 'nenhum concorrente encontrado' }
        }

        // Persiste ou atualiza concorrentes linkados por organization_id (nao mais profile_id legado)
        const competitorPayloads = top5.map(c => ({
          organization_id: orgId,
          profile_id: profileId,
          name: c.name,
          place_id: c.place_id,
          categories: filterPlacesTypes(c.types ?? []),
          review_count: c.user_ratings_total ?? 0,
          avg_rating: c.rating ?? null,
          last_tracked_at: new Date().toISOString(),
          photo_count: 0,
          has_website: false,
        }))

        await db
          .from('competitors')
          .upsert(competitorPayloads, { onConflict: 'organization_id,place_id' })

        // Monta snapshots para análise
        const competitorSnapshots: CompetitorSnapshot[] = top5.map(c => ({
          name: c.name,
          place_id: c.place_id,
          categories: c.types ?? [],
          review_count: c.user_ratings_total ?? 0,
          avg_rating: c.rating ?? 0,
        }))

        // Dados do próprio perfil
        const auditReport = profile.audit_report as {
          review_count?: number
          avg_rating?: number
          category_count?: number
          has_description?: boolean
          photo_count?: number
        } | null

        // Contagem real de reviews na tabela (fonte de verdade)
        const { count: realReviewCount } = await db
          .from('reviews')
          .select('id', { count: 'exact', head: true })
          .eq('organization_id', orgId)
        const ownReviewCount = Math.max(
          realReviewCount ?? 0,
          auditReport?.review_count ?? 0,
          (org as Record<string, unknown>).google_review_count as number ?? 0
        )

        const benchmark = await analyzeCompetitors({
          ownName: org.name,
          ownReviewCount,
          ownAvgRating: auditReport?.avg_rating ?? 0,
          ownCategoryCount: auditReport?.category_count ?? (profile.categories?.length ?? 1),
          ownHasDescription: !!profile.description,
          ownPhotoCount: profile.photo_count ?? 0,
          competitors: competitorSnapshots,
          specialty: org.specialty,
        })

        // Persiste benchmark no perfil GBP
        if (profile.location_id) {
          await db
            .from('gbp_profiles')
            .update({ benchmark_report: benchmark })
            .eq('organization_id', orgId)
            .eq('location_id', profile.location_id)
        }

        // Persiste analise competitiva para uso no dashboard e optimizer
        const gaps = (benchmark.teardown?.strengths_vs_you ?? []).map((s: string) => ({
          type: 'competitive',
          priority: 'medium' as const,
          gap_description: s,
          missing: [] as string[],
          suggested_action: null,
        }))

        await db.from('competitive_analyses').insert({
          organization_id: orgId,
          gaps,
          keyword_opportunities: benchmark.teardown?.keyword_gaps ?? [],
          summary: benchmark.opportunities?.join('. ') ?? '',
          analyzed_at: new Date().toISOString(),
        })

        // Salvar snapshots semanais para velocity tracking (Story 5.3)
        const today = new Date().toISOString().slice(0, 10)

        // Snapshot do próprio usuário
        const selfSnapshot = {
          organization_id: orgId,
          competitor_id: null,
          name: org.name,
          review_count: ownReviewCount,
          avg_rating: auditReport?.avg_rating ?? null,
          snapshot_date: today,
          is_self: true,
        }

        // Snapshots dos concorrentes
        const { data: savedComps } = await db
          .from('competitors')
          .select('id, name, review_count, avg_rating')
          .eq('organization_id', orgId)

        const compSnapshots = (savedComps ?? []).map((c: { id: string; name: string; review_count: number; avg_rating: number | null }) => ({
          organization_id: orgId,
          competitor_id: c.id,
          name: c.name,
          review_count: c.review_count,
          avg_rating: c.avg_rating,
          snapshot_date: today,
          is_self: false,
        }))

        await db
          .from('competitor_snapshots')
          .upsert([selfSnapshot, ...compSnapshots], { onConflict: 'organization_id,snapshot_date,is_self,name' })

        return { org_id: orgId, status: 'ok', competitors: top5.length }
      })

      results.push(result as { org_id: string; status: string; competitors?: number; error?: string })
    }

    return { processed: results.length, results }
  }
)
