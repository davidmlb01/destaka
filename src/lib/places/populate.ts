// Popula tabelas do dashboard usando Google Places API (public key)
// Alternativa ao Business Profile API enquanto aprovacao nao sai
// Pode ser chamado fire-and-forget (auth callback) ou sincrono (API route)

import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { isPlacesAvailable, searchPlace, getPlaceDetails, extractQueryFromUrl } from './client'
import { buildScoreInput, calculateScore, toLegacyBreakdown } from '@/lib/score/score-calculator'
import type { PlaceDetails } from './client'

function admin() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export interface PopulateResult {
  status: 'populated' | 'skipped' | 'error'
  place?: { name: string; address: string; rating: number | null; reviewsTotal: number | null }
  score?: { total: number; faixa: string }
  error?: string
}

/**
 * Busca dados do Google Places API e popula gbp_profiles + scores para a org.
 * Seguro para chamar repetidamente: faz upsert com onConflict.
 * Retorna sem erro se ja tem dados ou se Places API nao esta configurada.
 */
export async function populateFromPlaces(orgId: string): Promise<PopulateResult> {
  if (!isPlacesAvailable()) {
    return { status: 'skipped', error: 'Places API não configurada' }
  }

  const db = admin()

  // Verifica se já tem dados do Places (evita re-importar se já populou)
  const { data: existingProfile } = await db
    .from('gbp_profiles')
    .select('photo_count')
    .eq('organization_id', orgId)
    .limit(1)
    .single()

  // Só pula se já tem fotos importadas (indica que Places já rodou)
  if (existingProfile && (existingProfile.photo_count ?? 0) > 0) {
    return { status: 'skipped' }
  }

  // Busca nome e location da org
  const { data: org } = await db
    .from('organizations')
    .select('name, specialty, gbp_location_id')
    .eq('id', orgId)
    .single()

  if (!org?.name) {
    return { status: 'error', error: 'Organização sem nome' }
  }

  // Se tem Maps URL salvo, usa ele para buscar. Senao, busca por nome.
  let placeId: string | null = null

  if (org.gbp_location_id?.startsWith('maps_url:')) {
    const mapsUrl = org.gbp_location_id.replace('maps_url:', '')
    const query = await extractQueryFromUrl(mapsUrl)
    if (query) {
      placeId = await searchPlace(query)
    }
  }

  if (!placeId) {
    placeId = await searchPlace(org.name)
  }

  if (!placeId) {
    return { status: 'error', error: `"${org.name}" não encontrado no Google Maps` }
  }

  const placeDetails = await getPlaceDetails(placeId)
  if (!placeDetails) {
    return { status: 'error', error: 'Falha ao obter detalhes do Places API' }
  }

  // Popula as tabelas
  await persistProfileData(db, orgId, placeDetails)
  const scoreResult = await persistScoreData(db, orgId, placeDetails)

  return {
    status: 'populated',
    place: {
      name: placeDetails.name,
      address: placeDetails.formatted_address,
      rating: placeDetails.rating,
      reviewsTotal: placeDetails.user_ratings_total,
    },
    score: scoreResult,
  }
}

async function persistProfileData(
  db: ReturnType<typeof admin>,
  orgId: string,
  place: PlaceDetails,
) {
  const photoCount = place.photos?.length ?? 0
  const categories = place.types
    .filter(t => t !== 'point_of_interest' && t !== 'establishment')
    .slice(0, 5)

  // Verificar se ja existe um gbp_profiles para esta org (evitar duplicata com location_id diferente)
  const { data: existingProfile } = await db
    .from('gbp_profiles')
    .select('id, location_id')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const profilePayload = {
    organization_id: orgId,
    location_id: existingProfile?.location_id ?? place.place_id,
    name: place.name,
    categories,
    attributes: [],
    services: [],
    description: null as string | null,
    phone: place.formatted_phone_number ?? null,
    address: place.formatted_address
      ? { formattedAddress: place.formatted_address }
      : null,
    hours: place.opening_hours?.weekday_text
      ? { periods: place.opening_hours.weekday_text }
      : null,
    photo_count: photoCount,
    last_synced_at: new Date().toISOString(),
    audit_report: buildAuditReport(place),
  }

  if (existingProfile) {
    // Atualizar row existente sem mudar location_id (evita duplicata)
    const { location_id: _, organization_id: __, ...updateData } = profilePayload
    await db
      .from('gbp_profiles')
      .update(updateData)
      .eq('id', existingProfile.id)
  } else {
    await db
      .from('gbp_profiles')
      .upsert(profilePayload, { onConflict: 'organization_id,location_id' })
  }

  // Salva place_id nas coordenadas do gbp_profiles (latitude/longitude)
  // NAO sobrescreve gbp_location_id se já tem formato accounts/*/locations/*
  // O gbp_location_id só é atualizado se estava vazio ou era um maps_url
  const { data: currentOrg } = await db
    .from('organizations')
    .select('gbp_location_id')
    .eq('id', orgId)
    .single()

  const currentLocationId = currentOrg?.gbp_location_id ?? ''
  const isValidGbpFormat = currentLocationId.startsWith('accounts/')
  if (!isValidGbpFormat) {
    await db
      .from('organizations')
      .update({ gbp_location_id: place.place_id })
      .eq('id', orgId)
  }

  // Salva coordenadas no gbp_profiles para fallback do mapa
  if (place.geometry?.location) {
    await db
      .from('gbp_profiles')
      .update({
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng,
      })
      .eq('organization_id', orgId)
      .eq('location_id', existingProfile?.location_id ?? place.place_id)
  }

  // Salva website na gmb_profiles (tabela legado, usada pelo score-calculator)
  if (place.website) {
    const { data: prof } = await db
      .from('professionals')
      .select('user_id')
      .eq('organization_id', orgId)
      .maybeSingle()
    if (prof?.user_id) {
      await db
        .from('gmb_profiles')
        .update({ website: place.website })
        .eq('user_id', prof.user_id)
    }
  }
}

async function persistScoreData(
  db: ReturnType<typeof admin>,
  orgId: string,
  place: PlaceDetails,
): Promise<{ total: number; faixa: string }> {
  const photoCount = place.photos?.length ?? 0
  const categories = place.types
    .filter(t => t !== 'point_of_interest' && t !== 'establishment')
    .slice(0, 5)

  const scoreInput = buildScoreInput({
    profile: {
      description: null,
      categories,
      attributes: [],
      photo_count: photoCount,
      hours: place.opening_hours ?? null,
      website: place.website ?? null,
    },
    reviewCount: place.user_ratings_total ?? 0,
    avgRating: place.rating ?? 0,
    responseRate: 0,
    reviewsLast30Days: 0,
    recentPostCount: 0,
  })

  const breakdown = calculateScore(scoreInput, [])
  const legacy = toLegacyBreakdown(breakdown)
  const snapshotDate = new Date().toISOString().split('T')[0]

  await db.from('scores').upsert({
    organization_id: orgId,
    total: legacy.total,
    projected_score: legacy.projected_score,
    gmb_completude: legacy.gmb_completude,
    reputacao: legacy.reputacao,
    visibilidade: legacy.visibilidade,
    retencao: legacy.retencao,
    conversao: legacy.conversao,
    faixa: legacy.faixa,
    tendencia: legacy.tendencia,
    snapshot_date: snapshotDate,
  }, { onConflict: 'organization_id,snapshot_date' })

  return { total: legacy.total, faixa: legacy.faixa }
}

function buildAuditReport(place: PlaceDetails) {
  type Gap = { field: string; severity: string; message: string }
  const gaps: Gap[] = []

  if (!place.formatted_phone_number) {
    gaps.push({ field: 'phone', severity: 'critical', message: 'Telefone não cadastrado no perfil' })
  }
  if (!place.website) {
    gaps.push({ field: 'website', severity: 'warning', message: 'Website não vinculado ao perfil' })
  }
  if (!place.opening_hours) {
    gaps.push({ field: 'hours', severity: 'warning', message: 'Horário de funcionamento não definido' })
  }
  if ((place.photos?.length ?? 0) < 5) {
    gaps.push({
      field: 'photos',
      severity: 'warning',
      message: `Apenas ${place.photos?.length ?? 0} fotos. Ideal: 5 ou mais`,
    })
  }
  if ((place.user_ratings_total ?? 0) < 10) {
    gaps.push({
      field: 'reviews',
      severity: 'critical',
      message: `Apenas ${place.user_ratings_total ?? 0} avaliações. Ideal: 10 ou mais`,
    })
  }
  if ((place.rating ?? 0) < 4.0) {
    gaps.push({
      field: 'rating',
      severity: 'critical',
      message: `Nota média ${place.rating?.toFixed(1) ?? '0'}. Meta: 4.0 ou mais`,
    })
  }

  return {
    gaps,
    summary: gaps.length === 0
      ? 'Perfil completo, sem lacunas identificadas.'
      : `${gaps.length} ${gaps.length === 1 ? 'lacuna identificada' : 'lacunas identificadas'} no perfil.`,
    source: 'places_api',
    generated_at: new Date().toISOString(),
  }
}
