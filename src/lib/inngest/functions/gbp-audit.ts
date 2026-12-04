// Story 002: GBP Audit Engine — importação e auditoria do perfil Google Business Profile
// Disparado por evento (onboarding/re-import) ou cron semanal (toda segunda, 9h)

import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { inngest } from '../client'
import { GBPClient } from '@/lib/google/gbp-client'
import { runAudit } from '@/lib/gbp/audit-engine'
import { getValidTokenForOrg } from '@/lib/google/token-refresh'
import { enrichCompetitorKeywords } from '@/lib/gmb/competitors'
import { analyzeCompetitivePosition, saveCompetitiveAnalysis, type CompetitorProfile } from '@/lib/gmb/competitive-analyzer'
import { handleTokenFailure } from '@/lib/alerts/token-alert-helper'
import { isPlacesAvailable, getPlaceDetails } from '@/lib/places/client'

function admin() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export const gbpAudit = inngest.createFunction(
  {
    id: 'gbp-audit',
    triggers: [
      { cron: '0 9 * * 1' },
      { event: 'destaka/gbp.audit.requested' },
    ],
  },
  async ({ event, step }) => {
    const db = admin()

    // Determina quais organizações processar
    const orgIds: string[] = await step.run('resolve-orgs', async () => {
      if (event.name === 'destaka/gbp.audit.requested') {
        return [(event as unknown as { data: { organization_id: string } }).data.organization_id]
      }
      // Cron: todas as organizações com token Google configurado
      const { data } = await db
        .from('google_tokens')
        .select('organization_id')
      return (data ?? []).map((r: { organization_id: string }) => r.organization_id)
    })

    const results: Array<{ org_id: string; status: string; error?: string }> = []

    for (const orgId of orgIds) {
      const result = await step.run(`audit-org-${orgId}`, async () => {
        // Busca token com refresh automatico
        const validToken = await getValidTokenForOrg(db, orgId)

        if (!validToken) {
          await handleTokenFailure(orgId)
          return { org_id: orgId, status: 'skip', error: 'sem token Google' }
        }

        // Busca specialty e gbp_location_id da organização
        const { data: org } = await db
          .from('organizations')
          .select('specialty, gbp_location_id')
          .eq('id', orgId)
          .single()

        const specialty = org?.specialty ?? 'outro'
        const existingLocationId = org?.gbp_location_id as string | null

        // Inicializa cliente GBP e busca dados
        const gbp = new GBPClient(validToken)

        let accounts: Awaited<ReturnType<GBPClient['listAccounts']>> = []
        try {
          accounts = await gbp.listAccounts()
          console.log('[gbp-audit] accounts:', JSON.stringify(accounts.map(a => ({ name: a.name, type: a.type }))))
        } catch (err) {
          console.error('[gbp-audit] listAccounts error:', err instanceof Error ? err.message : err)
          return { org_id: orgId, status: 'error', error: `falha ao listar accounts GBP: ${err instanceof Error ? err.message : 'unknown'}` }
        }

        if (accounts.length === 0) {
          return { org_id: orgId, status: 'skip', error: 'nenhuma conta GBP encontrada' }
        }

        // Buscar location na conta correta (pode ter multiplas accounts)
        let locations: Awaited<ReturnType<GBPClient['listLocations']>> = []
        let accountName = accounts[0].name

        for (const acct of accounts) {
          try {
            const acctLocations = await gbp.listLocations(acct.name)
            if (existingLocationId && acctLocations.some(l => l.name === existingLocationId || existingLocationId.endsWith(l.name))) {
              locations = acctLocations
              accountName = acct.name
              break
            }
            if (locations.length === 0 && acctLocations.length > 0) {
              locations = acctLocations
              accountName = acct.name
            }
          } catch (err) {
            console.warn(`[gbp-audit] listLocations error para ${acct.name}:`, err instanceof Error ? err.message : err)
          }
        }

        if (locations.length === 0) {
          return { org_id: orgId, status: 'skip', error: 'nenhuma location GBP encontrada' }
        }

        // Se a org ja tem gbp_location_id, buscar a location correspondente
        // Se nao, usar a primeira (onboarding)
        const location = existingLocationId
          ? locations.find(l => l.name === existingLocationId || existingLocationId.endsWith(l.name)) ?? locations[0]
          : locations[0]
        // Salvar com accounts/ prefix para Performance API
        const locationName = location.name?.startsWith('accounts/')
          ? location.name
          : `${accountName}/${location.name}`

        // Enriquece location com attributes e serviceItems (nao disponiveis no list)
        try {
          const full = await gbp.getLocation(locationName)
          if (full.attributes) location.attributes = full.attributes
          if (full.serviceItems) location.serviceItems = full.serviceItems
        } catch (err) {
          console.warn('[gbp-audit] getLocation enrichment failed (non-blocking):', err instanceof Error ? err.message : err)
        }

        // Busca reviews e mídias em paralelo
        const [reviews, media] = await Promise.allSettled([
          gbp.listReviews(locationName),
          gbp.listMedia(locationName),
        ])

        const reviewList = reviews.status === 'fulfilled' ? reviews.value : []
        const mediaList = media.status === 'fulfilled' ? media.value : []

        // Busca dados existentes para comparação de edições e merge inteligente
        const { data: existingProfile } = await db
          .from('gbp_profiles')
          .select('attributes, services, photo_count, name, phone, description, hours, categories, address')
          .eq('organization_id', orgId)
          .maybeSingle()

        const gbpAttributes = location.attributes ?? []
        const gbpServices = location.serviceItems ?? []

        // Se GBP API retornou 0 fotos, tentar Places API como fallback
        let photoCount = mediaList.length
        if (photoCount === 0 && isPlacesAvailable()) {
          try {
            // google_place_id fica em gmb_profiles (tabela legado)
            const { data: prof } = await db
              .from('professionals')
              .select('user_id')
              .eq('organization_id', orgId)
              .maybeSingle()

            if (prof?.user_id) {
              const { data: gmbProfile } = await db
                .from('gmb_profiles')
                .select('google_place_id')
                .eq('user_id', prof.user_id)
                .maybeSingle()

              const placeId = (gmbProfile as { google_place_id?: string } | null)?.google_place_id
              if (placeId) {
                const placeDetails = await getPlaceDetails(placeId)
                const placesPhotoCount = placeDetails?.photos?.length ?? 0
                if (placesPhotoCount > 0) {
                  photoCount = placesPhotoCount
                  console.log(`[gbp-audit] photo_count fallback via Places API para org ${orgId}: ${placesPhotoCount} fotos`)
                }
              }
            }
          } catch (err) {
            console.warn('[gbp-audit] Places API photo_count fallback error (non-blocking):', err instanceof Error ? err.message : err)
          }
        }

        // Persiste perfil GBP na tabela gbp_profiles
        // Merge inteligente: se GBP API retorna vazio, preserva dados do onboarding
        const profilePayload = {
          organization_id: orgId,
          location_id: locationName,
          name: location.title ?? null,
          categories: [
            location.categories?.primaryCategory?.displayName,
            ...(location.categories?.additionalCategories?.map(c => c.displayName) ?? []),
          ].filter(Boolean) as string[],
          attributes: gbpAttributes.length > 0 ? gbpAttributes : (existingProfile?.attributes ?? []),
          services: gbpServices.length > 0 ? gbpServices : (existingProfile?.services ?? []),
          description: location.profile?.description ?? null,
          phone: location.phoneNumbers?.primaryPhone ?? null,
          address: location.storefrontAddress ?? null,
          hours: location.regularHours ?? null,
          photo_count: photoCount > 0 ? photoCount : (existingProfile?.photo_count ?? 0),
          last_synced_at: new Date().toISOString(),
        }

        await db
          .from('gbp_profiles')
          .upsert(profilePayload, { onConflict: 'organization_id,location_id' })

        // Story 5.7: Detecção de edições não autorizadas
        if (existingProfile?.name) {
          const changes: { field: string; before: string; after: string }[] = []

          const check = (field: string, before: unknown, after: unknown) => {
            const b = JSON.stringify(before ?? null)
            const a = JSON.stringify(after ?? null)
            if (b !== a && before != null) {
              changes.push({ field, before: String(before), after: String(after) })
            }
          }

          check('Nome', existingProfile.name, profilePayload.name)
          check('Telefone', existingProfile.phone, profilePayload.phone)
          check('Descrição', existingProfile.description, profilePayload.description)
          check('Horários', JSON.stringify(existingProfile.hours), JSON.stringify(profilePayload.hours))
          check('Categorias', (existingProfile.categories as string[])?.join(', '), profilePayload.categories.join(', '))
          check('Endereço', JSON.stringify(existingProfile.address), JSON.stringify(profilePayload.address))

          if (changes.length > 0) {
            // Log de alterações
            await db.from('profile_change_log').insert({
              organization_id: orgId,
              changes,
              detected_at: new Date().toISOString(),
              source: 'gbp-audit',
            })

            // Enviar email de alerta
            try {
              const { data: prof } = await db
                .from('professionals')
                .select('user_id')
                .eq('organization_id', orgId)
                .limit(1)
                .maybeSingle()

              if (prof?.user_id) {
                const { data: authUser } = await db.auth.admin.getUserById(prof.user_id)
                const email = authUser?.user?.email
                if (email) {
                  const { sendProfileChangeAlert } = await import('@/lib/email/profile-change-alert')
                  await sendProfileChangeAlert({
                    to: email,
                    orgName: profilePayload.name ?? 'Seu perfil',
                    changes,
                    dashboardUrl: 'https://destaka.com.br/dashboard',
                  })
                }
              }
            } catch (emailErr) {
              console.error('[gbp-audit] profile change alert email error:', emailErr)
            }

            console.log(`[gbp-audit] profile changes detected for org ${orgId}:`, changes.map(c => c.field).join(', '))
          }
        }

        // Persiste reviews na tabela reviews
        if (reviewList.length > 0) {
          const reviewPayloads = reviewList.map(r => ({
            organization_id: orgId,
            review_id: r.reviewId,
            author_name: r.reviewer.isAnonymous ? 'Anônimo' : r.reviewer.displayName,
            rating: GBPClient.starRatingToNumber(r.starRating),
            comment: r.comment ?? null,
            published_at: r.createTime,
            response_text: r.reviewReply?.comment ?? null,
            response_published_at: r.reviewReply?.updateTime ?? null,
          }))

          await db
            .from('reviews')
            .upsert(reviewPayloads, { onConflict: 'review_id', ignoreDuplicates: true })
        }

        // Atualiza gbp_location_id na organização
        // Corrige tambem quando o valor existente e um Place ID (ChIJ...) ao inves de location name (accounts/...)
        const isValidLocationName = existingLocationId?.startsWith('accounts/')
        if (!existingLocationId || !isValidLocationName) {
          await db
            .from('organizations')
            .update({ gbp_location_id: locationName })
            .eq('id', orgId)
        }

        // Executa auditoria via Claude
        const auditReport = await runAudit({
          location,
          reviews: reviewList,
          media: mediaList,
          specialty,
        })

        // Persiste relatório de auditoria no perfil GBP
        await db
          .from('gbp_profiles')
          .update({ audit_report: auditReport })
          .eq('organization_id', orgId)
          .eq('location_id', locationName)

        // Analise competitiva: enriquecer keywords + gerar gaps
        try {
          // Buscar gmb_profile id para FK de competitors
          const { data: gmbProfile } = await db
            .from('gmb_profiles')
            .select('id, categories, description, photo_count, services')
            .eq('organization_id', orgId)
            .eq('location_id', locationName)
            .maybeSingle()

          if (gmbProfile) {
            // Enriquecer concorrentes com keywords dos reviews
            await enrichCompetitorKeywords(db, gmbProfile.id)

            // Buscar concorrentes enriquecidos
            const { data: competitors } = await db
              .from('competitors')
              .select('place_id, name, categories, avg_rating, review_count, photo_count, has_website, description, review_keywords')
              .eq('profile_id', gmbProfile.id)

            if (competitors && competitors.length > 0) {
              const compProfiles: CompetitorProfile[] = competitors.map(c => ({
                place_id: c.place_id,
                name: c.name,
                categories: c.categories ?? [],
                avg_rating: c.avg_rating,
                review_count: c.review_count ?? 0,
                photo_count: c.photo_count ?? 0,
                has_website: c.has_website ?? false,
                description: c.description,
                review_keywords: (c.review_keywords as string[]) ?? [],
              }))

              // Se GBP API nao retornou reviews (bloqueada), buscar count real do banco
              let ownReviewCount = reviewList.length
              let ownAvgRating: number | null = reviewList.length > 0
                ? reviewList.reduce((sum: number, r: { starRating: string }) => sum + GBPClient.starRatingToNumber(r.starRating), 0) / reviewList.length
                : null
              if (ownReviewCount === 0) {
                const { count, data: dbReviews } = await db
                  .from('reviews')
                  .select('rating', { count: 'exact' })
                  .eq('organization_id', orgId)
                if (count && count > 0) {
                  ownReviewCount = count
                  const ratings = (dbReviews ?? []).map((r: { rating: number }) => r.rating)
                  ownAvgRating = ratings.length > 0 ? ratings.reduce((a: number, b: number) => a + b, 0) / ratings.length : null
                }
              }

              const analysisResult = await analyzeCompetitivePosition(
                {
                  categories: (gmbProfile.categories as string[]) ?? [],
                  description: gmbProfile.description as string | null,
                  photo_count: (gmbProfile.photo_count as number) ?? 0,
                  review_count: ownReviewCount,
                  avg_rating: ownAvgRating,
                  services: (gmbProfile.services as Array<{ displayName?: string }>) ?? [],
                },
                compProfiles
              )

              await saveCompetitiveAnalysis(db, orgId, analysisResult)
              console.log(`[gbp-audit] competitive analysis saved for org ${orgId}: ${analysisResult.gaps.length} gaps`)
            }
          }
        } catch (err) {
          console.error('[gbp-audit] competitive analysis error:', err instanceof Error ? err.message : err)
        }

        // Dispara otimizador + score calculator apos auditoria concluida
        await inngest.send([
          { name: 'destaka/gbp.optimize.requested', data: { organization_id: orgId } },
          { name: 'destaka/score.calculate.requested', data: { organization_id: orgId } },
        ])

        return { org_id: orgId, status: 'ok', gaps: auditReport.gaps.length }
      })

      results.push(result as { org_id: string; status: string; error?: string })
    }

    return { processed: results.length, results }
  }
)
