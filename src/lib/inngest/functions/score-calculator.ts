// Story 007: Score Destaka — cálculo diário e snapshot no banco
// Cron: todo dia às 3h da manhã

import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { inngest } from '../client'
import { calculateScore, buildScoreInput, toLegacyBreakdown } from '@/lib/score/score-calculator'
import { getActivePlan, updatePlanProgress, updatePlanInDb } from '@/lib/plan/plan-generator'
import { cacheDel } from '@/lib/redis'

function admin() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export const scoreCalculator = inngest.createFunction(
  {
    id: 'score-calculator',
    triggers: [
      { cron: '0 3 * * *' },
      { event: 'destaka/score.calculate.requested' },
    ],
  },
  async ({ event, step }) => {
    const db = admin()

    const orgIds: string[] = await step.run('resolve-orgs', async () => {
      const eventData = (event as unknown as { data?: { organization_id?: string } }).data
      if (event.name === 'destaka/score.calculate.requested' && eventData?.organization_id) {
        return [eventData.organization_id]
      }
      const { data } = await db.from('organizations').select('id').eq('subscription_status', 'active')
      return (data ?? []).map((r: { id: string }) => r.id)
    })

    const results: Array<{ org_id: string; score?: number; faixa?: string; error?: string }> = []

    for (const orgId of orgIds) {
      const result = await step.run(`calc-score-${orgId}`, async () => {
        // Busca perfil GBP (gbp_profiles não tem coluna 'website', buscar separado)
        let profile: { description?: string | null; categories?: string[]; attributes?: unknown; photo_count?: number; hours?: unknown; website?: string | null } | null = null

        const { data: gbpProfile } = await db
          .from('gbp_profiles')
          .select('description, categories, attributes, photo_count, hours')
          .eq('organization_id', orgId)
          .order('last_synced_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        // Website vive em gmb_profiles (legado) ou organizations
        const { data: prof } = await db.from('professionals').select('user_id').eq('organization_id', orgId).maybeSingle()
        let website: string | null = null
        if (prof?.user_id) {
          const { data: gmbProfile } = await db.from('gmb_profiles').select('website').eq('user_id', prof.user_id).maybeSingle()
          website = gmbProfile?.website ?? null
        }

        if (gbpProfile) {
          profile = { ...gbpProfile, website }
        } else if (prof?.user_id) {
          // Fallback: dados mínimos do gmb_profiles (legado)
          const { data: gmbProfile } = await db.from('gmb_profiles').select('website, category').eq('user_id', prof.user_id).maybeSingle()
          if (gmbProfile) {
            profile = { description: null, categories: gmbProfile.category ? [gmbProfile.category] : [], attributes: [], photo_count: 0, hours: null, website: gmbProfile.website }
          }
        }

        if (!profile) {
          profile = { description: null, categories: [], attributes: [], photo_count: 0, hours: null, website: null }
        }

        // Busca reviews
        const today = new Date()
        const thirtyDaysAgo = new Date(today)
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

        const [
          { data: reviews },
          { data: responses },
          { data: recentPosts },
          { data: previousSnapshots },
          { data: geoSnapshot },
          { data: keywordRows },
          { data: orgData },
        ] = await Promise.all([
          db.from('reviews').select('rating, published_at').eq('organization_id', orgId),
          db.from('review_responses').select('review_id').eq('organization_id', orgId).eq('status', 'published'),
          db.from('posts').select('id').eq('organization_id', orgId).eq('status', 'published').gte('published_at', thirtyDaysAgo.toISOString()),
          db.from('scores').select('total, details').eq('organization_id', orgId).order('snapshot_date', { ascending: false }).limit(7),
          db.from('geo_snapshots').select('regions').eq('org_id', orgId).order('week_start', { ascending: false }).limit(1).maybeSingle(),
          db.from('keyword_snapshots').select('impressions, week_start').eq('org_id', orgId).order('week_start', { ascending: false }).limit(50),
          db.from('organizations').select('google_review_count, services').eq('id', orgId).maybeSingle(),
        ])

        const reviewList = reviews ?? []
        const googleCount = (orgData as Record<string, unknown> | null)?.google_review_count as number | null
        const orgServices = ((orgData as Record<string, unknown> | null)?.services as string[] | null) ?? []
        const reviewCount = Math.max(reviewList.length, googleCount ?? 0)

        // Manter google_review_count sincronizado com contagem real
        if (reviewList.length > (googleCount ?? 0)) {
          await db.from('organizations')
            .update({ google_review_count: reviewList.length })
            .eq('id', orgId)
        }
        const avgRating = reviewList.length > 0
          ? reviewList.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) / reviewList.length
          : 0

        const reviewsLast30Days = reviewList.filter((r: { published_at: string }) => {
          if (!r.published_at) return false
          return new Date(r.published_at) >= thirtyDaysAgo
        }).length

        const responseRate = reviewCount > 0
          ? (responses?.length ?? 0) / reviewCount
          : 0

        const recentPostCount = recentPosts?.length ?? 0
        const previousScores = (previousSnapshots ?? []).map((s: { total: number }) => s.total).reverse()

        // Detalhes do snapshot mais recente (escrito pelo gbp-audit), usado na formula do dashboard
        const latestDetails = (previousSnapshots?.[0] as Record<string, unknown> | undefined)?.details as Record<string, Record<string, number>> | null | undefined

        // Dados geograficos do snapshot mais recente
        const regions = (geoSnapshot?.regions ?? []) as Array<{ status: string }>
        const geoTotalZones = regions.length
        const geoStrongZones = regions.filter(r => r.status === 'strong').length

        // Keywords: soma de impressoes da semana mais recente
        const kwList = keywordRows ?? []
        const currentWeek = kwList[0]?.week_start ?? null
        const currentWeekKws = currentWeek ? kwList.filter((k: { week_start: string }) => k.week_start === currentWeek) : []
        const totalImpressions = currentWeekKws.reduce((sum: number, k: { impressions: number }) => sum + (k.impressions ?? 0), 0)

        // Calcula score
        const input = buildScoreInput({
          profile,
          reviewCount,
          avgRating,
          responseRate,
          reviewsLast30Days,
          recentPostCount,
          geoStrongZones,
          geoTotalZones,
          totalImpressions,
        })

        const breakdown = calculateScore(input, previousScores)
        const legacy = toLegacyBreakdown(breakdown)

        // Formula unificada: mesma logica do dashboard (computedTotal)
        // catInfoBasica: gmb_completude capeado em 25
        const catInfoBasica = Math.min(breakdown.gmb_completude, 25)
        // catFotos: photo_count * 2 capeado em 20
        const catFotos = Math.min((profile.photo_count ?? 0) * 2, 20)
        // catAvaliacoes: reputacao (max 25 pelo calculator)
        const catAvaliacoes = Math.min(breakdown.reputacao, 25)
        // catPosts: 0/2/5/10 baseado em posts dos ultimos 30 dias, capeado em 15
        let scorePostsRaw = 0
        if (recentPostCount >= 4) scorePostsRaw = 10
        else if (recentPostCount >= 2) scorePostsRaw = 5
        else if (recentPostCount >= 1) scorePostsRaw = 2
        const catPosts = Math.min(scorePostsRaw, 15)
        // catServicos: baseado em services da org + services_desc do details (gbp-audit)
        let scoreServicosRaw = 0
        if (orgServices.length >= 3) scoreServicosRaw += 5
        scoreServicosRaw += latestDetails?.services?.services_desc ?? 0
        const catServicos = Math.min(scoreServicosRaw, 10)
        // catAtributos: do details (gbp-audit) ou fallback em conversao capeado em 5
        const scoreAtributosRaw = latestDetails?.attributes?.attributes ?? Math.min(legacy.conversao, 5)
        const catAtributos = Math.min(scoreAtributosRaw, 5)

        const rawTotal = catInfoBasica + catFotos + catAvaliacoes + catPosts + catServicos + catAtributos

        // Cap baseado no ranking: score so chega a 100 se for 1o lugar
        // Perfil 100% otimizado sem ser 1o = falsa sensacao de "missao cumprida"
        const { data: primaryKw } = await db
          .from('ranking_keywords')
          .select('id')
          .eq('organization_id', orgId)
          .eq('is_primary', true)
          .maybeSingle()
        let rankingCap = 100
        if (primaryKw) {
          const { data: latestPos } = await db
            .from('ranking_positions')
            .select('position')
            .eq('keyword_id', primaryKw.id)
            .order('snapshot_date', { ascending: false })
            .limit(1)
            .maybeSingle()
          if (latestPos?.position) {
            const pos = latestPos.position
            if (pos === 1) rankingCap = 100
            else if (pos === 2) rankingCap = 95
            else if (pos === 3) rankingCap = 90
            else if (pos <= 5) rankingCap = 85
            else rankingCap = 80
          }
        }
        const computedTotal = Math.min(rawTotal, rankingCap)

        // Persiste snapshot (upsert para evitar duplicatas no mesmo dia)
        const snapshotDate = today.toISOString().split('T')[0]

        await db.from('scores').upsert({
          organization_id: orgId,
          total: computedTotal,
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

        // Invalidar cache do diagnostico para mostrar score novo
        await cacheDel(`diag:${orgId}`)

        // Atualizar audit_report com auto_gaps (sempre quando source=score-calculator ou vazio)
        if (breakdown.auto_gaps.length > 0) {
          const { data: existingProfile } = await db
            .from('gbp_profiles')
            .select('audit_report')
            .eq('organization_id', orgId)
            .maybeSingle()

          const existing = existingProfile?.audit_report as { issues?: unknown[]; source?: string } | null
          const shouldUpdate = !existing?.issues?.length || existing?.source === 'score-calculator'

          if (shouldUpdate) {
            const auditIssues = breakdown.auto_gaps.map(g => ({
              field: g.field,
              severity: g.impact >= 6 ? 'high' : 'medium',
              message: g.message,
              impact: g.impact,
            }))

            if (existingProfile) {
              await db
                .from('gbp_profiles')
                .update({ audit_report: { issues: auditIssues, source: 'score-calculator', generated_at: new Date().toISOString() } })
                .eq('organization_id', orgId)
            }
          }
        }

        // Atualizar plano de superacao (se existir)
        try {
          const activePlan = await getActivePlan(db, orgId)
          if (activePlan) {
            const planCtx = {
              hasDescription: input.hasDescription,
              categoryCount: input.categoryCount,
              attributeCount: input.attributeCount,
              photoCount: input.photoCount,
              hasHours: input.hasHours,
              recentPostCount: input.recentPostCount,
              reviewCount: input.reviewCount,
              avgRating: input.avgRating,
              reviewResponseRate: input.reviewResponseRate,
              hasWebsite: input.hasWebsite,
              totalScore: computedTotal,
            }
            const { updated, plan: updatedPlan } = updatePlanProgress(activePlan, planCtx)
            if (updated) {
              await updatePlanInDb(db, updatedPlan)
              console.log(`[score-calculator] surpass plan updated for org ${orgId}: ${updatedPlan.steps.filter(s => s.status === 'done').length}/${updatedPlan.steps.length} done`)
            }
          }
        } catch (err) {
          console.error('[score-calculator] surpass plan update error:', err instanceof Error ? err.message : err)
        }

        // Phase 8: Detectar melhoria de visibilidade e disparar pedido de indicacao
        // Score subiu 5+ pontos vs media dos ultimos 7 dias OU impressoes subiram 20%+
        try {
          const prevAvg = previousScores.length > 0
            ? previousScores.reduce((a: number, b: number) => a + b, 0) / previousScores.length
            : 0

          const scoreGain = computedTotal - prevAvg

          // Buscar semana anterior de keyword_snapshots para comparar
          const prevWeekCandidates = kwList.filter(
            (k: { week_start: string }) => k.week_start !== currentWeek
          )
          const prevWeekStart = prevWeekCandidates[0]?.week_start ?? null
          const prevWeekImpressions = prevWeekStart
            ? prevWeekCandidates
                .filter((k: { week_start: string }) => k.week_start === prevWeekStart)
                .reduce((sum: number, k: { impressions: number }) => sum + (k.impressions ?? 0), 0)
            : 0

          const kwGrowthPct = prevWeekImpressions > 0
            ? ((totalImpressions - prevWeekImpressions) / prevWeekImpressions) * 100
            : 0

          const shouldTriggerReferral =
            (scoreGain >= 5 && prevAvg > 0) ||
            (kwGrowthPct >= 20 && prevWeekImpressions > 0 && totalImpressions >= 10)

          if (shouldTriggerReferral) {
            let detail = ''
            if (scoreGain >= 5) {
              detail = `seu score Destaka subiu de ${Math.round(prevAvg)} para ${computedTotal}`
            } else {
              detail = `suas buscas no Google subiram ${Math.round(kwGrowthPct)}% esta semana`
            }

            await inngest.send({
              name: 'destaka/rank.improved',
              data: {
                organization_id: orgId,
                improvement_type: scoreGain >= 5 ? 'score_gain' : 'impressions_gain',
                detail,
                total_searches: totalImpressions,
              },
            })

            console.log(`[score-calculator] rank.improved disparado para org ${orgId}: ${detail}`)
          }
        } catch (err) {
          // Nao bloquear o score calculator por falha no referral trigger
          console.error('[score-calculator] referral trigger check error:', err instanceof Error ? err.message : err)
        }

        return {
          org_id: orgId,
          score: computedTotal,
          faixa: breakdown.faixa,
        }
      })

      results.push(result as { org_id: string; score?: number; faixa?: string; error?: string })
    }

    return { processed: results.length, results }
  }
)
