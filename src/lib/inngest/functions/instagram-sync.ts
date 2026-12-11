// Instagram-to-GBP Content Pipeline
// Cron semanal: puxa posts do Instagram, reescreve com keywords, publica no GBP
// Spec: docs/destaka/spec-instagram-to-gbp-pipeline.md

import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { inngest } from '../client'
import { scrapeInstagramPosts } from '@/lib/instagram/scraper'
import { rewriteCaption } from '@/lib/instagram/rewriter'
import { GBPClient } from '@/lib/google/gbp-client'
import { getValidTokenForOrg } from '@/lib/google/token-refresh'
import { publishPost as zernioPublishPost } from '@/lib/zernio/client'
import { geotagAndUpload, persistVideoToStorage } from '@/lib/media/geotag'
import { createWhatsAppClient } from '@/lib/whatsapp/client'

const MAX_POSTS_PER_WEEK = 5
const MAX_GBP_PUBLISHES_PER_WEEK = 5

function admin() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

async function publishViaZernio(
  orgId: string,
  content: string,
  imageUrl?: string,
  videoUrl?: string
): Promise<string | null> {
  try {
    const db = admin()
    const { data: org } = await db
      .from('organizations')
      .select('zernio_account_id')
      .eq('id', orgId)
      .maybeSingle()

    if (!org?.zernio_account_id) {
      console.warn(`[instagram-sync] Org ${orgId} sem zernio_account_id, tentando GBP v4 legacy`)
      return null
    }

    return await zernioPublishPost(org.zernio_account_id, content, imageUrl, videoUrl)
  } catch (err) {
    console.error('[instagram-sync] Zernio publish failed:', err)
    return null
  }
}

export const instagramSync = inngest.createFunction(
  {
    id: 'instagram-sync',
    concurrency: [{ limit: 1 }],
    triggers: [{ event: 'destaka/instagram.sync.requested' }, { cron: '0 7 * * 1' }],
  },
  async ({ step }) => {
    const db = admin()

    // Step 1: buscar orgs com instagram_handle configurado
    const orgs = await step.run('resolve-instagram-orgs', async () => {
      const { data } = await db
        .from('organizations')
        .select('id, name, specialty, instagram_handle, tone, gbp_location_id, service_areas, automation_preference, zernio_account_id')
        .not('instagram_handle', 'is', null)

      return (data ?? []).filter(
        (org: { instagram_handle: string | null }) => org.instagram_handle
      )
    })

    if (orgs.length === 0) {
      return { processed: 0, message: 'Nenhuma org com Instagram configurado' }
    }

    const results: Array<{ org_id: string; status: string; posts_scraped?: number; posts_ready?: number; error?: string }> = []

    for (const org of orgs) {
      const result = await step.run(`sync-instagram-${org.id}`, async () => {
        try {
          // Step 2: scrape posts recentes
          const scrapedPosts = await scrapeInstagramPosts(org.instagram_handle, 30)

          if (scrapedPosts.length === 0) {
            return { org_id: org.id, status: 'no_new_posts', posts_scraped: 0 }
          }

          // Step 3: filtrar posts ja processados (dedup por instagram_post_id)
          const { data: existing } = await db
            .from('instagram_posts')
            .select('instagram_post_id')
            .eq('organization_id', org.id)

          const existingIds = new Set(
            (existing ?? []).map((e: { instagram_post_id: string }) => e.instagram_post_id)
          )

          const newPosts = scrapedPosts.filter((p) => !existingIds.has(p.id))

          if (newPosts.length === 0) {
            return { org_id: org.id, status: 'all_already_processed', posts_scraped: scrapedPosts.length }
          }

          // Step 4: ordenar por engajamento e limitar a MAX_POSTS_PER_WEEK
          const sorted = newPosts
            .sort((a, b) => b.likesCount - a.likesCount)
            .slice(0, MAX_POSTS_PER_WEEK)

          // Buscar cidade e bairro do GBP
          const { data: profile } = await db
            .from('gbp_profiles')
            .select('address')
            .eq('organization_id', org.id)
            .maybeSingle()

          const address = profile?.address as { locality?: string; sublocality?: string; addressLines?: string[]; formattedAddress?: string } | null
          const city = address?.locality ?? 'Brasil'
          const fullAddress = address?.formattedAddress ?? address?.addressLines?.join(', ') ?? ''
          const knownBairros = ['Copacabana', 'Ipanema', 'Leblon', 'Botafogo', 'Flamengo', 'Lapa', 'Centro', 'Tijuca', 'Barra', 'Recreio', 'Meier', 'Vila Isabel', 'Jardim Botanico', 'Gavea', 'Lagoa', 'Humaita', 'Catete', 'Laranjeiras', 'Urca', 'Leme', 'Pinheiros', 'Vila Mariana', 'Moema', 'Itaim', 'Jardins', 'Higienopolis', 'Consolacao', 'Liberdade', 'Savassi', 'Funcionarios', 'Lourdes', 'Boa Viagem', 'Meireles']
          const neighborhood = address?.sublocality
            ?? knownBairros.find(b => fullAddress.toLowerCase().includes(b.toLowerCase()))
            ?? undefined

          // Buscar keyword opportunities da inteligencia competitiva
          const { data: competitiveData } = await db
            .from('competitive_analyses')
            .select('keyword_opportunities')
            .eq('organization_id', org.id)
            .order('analyzed_at', { ascending: false })
            .limit(1)
            .maybeSingle()

          const keywordOpps = (competitiveData?.keyword_opportunities as string[] | null) ?? []

          // Garantir que o bairro apareca nas keywords para ancoragem geografica
          if (neighborhood && !keywordOpps.some(k => k.toLowerCase().includes(neighborhood.toLowerCase()))) {
            keywordOpps.unshift(neighborhood)
          }

          let readyCount = 0

          for (const post of sorted) {
            // Persistir midia no Supabase Storage imediatamente (URLs do Instagram CDN expiram)
            const persistedImage = post.imageUrl
              ? await geotagAndUpload(org.id, post.imageUrl)
              : post.imageUrl
            const persistedVideo = post.videoUrl
              ? await persistVideoToStorage(org.id, post.videoUrl)
              : null

            // Inserir como scraped
            await db.from('instagram_posts').insert({
              organization_id: org.id,
              instagram_post_id: post.id,
              instagram_shortcode: post.shortCode,
              image_url: persistedImage,
              video_url: persistedVideo,
              original_caption: post.caption,
              engagement_score: post.likesCount,
              status: 'rewriting',
            })

            // Step 5: reescrever com keywords SEO
            if (!post.caption || post.caption.trim().length < 10) {
              await db
                .from('instagram_posts')
                .update({ status: 'skipped', skip_reason: 'Caption muito curta ou vazia' })
                .eq('organization_id', org.id)
                .eq('instagram_post_id', post.id)
              continue
            }

            const rewrite = await rewriteCaption({
              originalCaption: post.caption,
              specialty: org.specialty ?? 'saude',
              professionalName: org.name ?? '',
              city,
              neighborhood,
              tone: org.tone ?? 'proximo',
              keywords: keywordOpps.slice(0, 3),
            })

            if (!rewrite.compliancePassed || !rewrite.rewrittenCaption) {
              await db
                .from('instagram_posts')
                .update({
                  status: 'skipped',
                  skip_reason: rewrite.complianceNotes ?? 'Compliance falhou',
                  rewritten_caption: rewrite.rewrittenCaption || null,
                })
                .eq('organization_id', org.id)
                .eq('instagram_post_id', post.id)
              continue
            }

            // Step 6: marcar como ready
            await db
              .from('instagram_posts')
              .update({
                rewritten_caption: rewrite.rewrittenCaption,
                keywords_injected: rewrite.keywordsInjected,
                status: 'ready',
              })
              .eq('organization_id', org.id)
              .eq('instagram_post_id', post.id)

            readyCount++
          }

          return {
            org_id: org.id,
            status: 'synced',
            posts_scraped: scrapedPosts.length,
            posts_ready: readyCount,
          }
        } catch (err) {
          return {
            org_id: org.id,
            status: 'error',
            error: err instanceof Error ? err.message : 'Erro desconhecido',
          }
        }
      })

      results.push(result)
    }

    // Step 7: publicar posts ready no GBP (max 2 por semana por org)
    const publishResults: Array<{ org_id: string; published: number; skipped: number }> = []

    for (const org of orgs) {
      const pubResult = await step.run(`publish-gbp-${org.id}`, async () => {
        if (!org.gbp_location_id) {
          console.warn(`[instagram-sync] Org ${org.id} (${org.name}) sem gbp_location_id, pulando publicação`)
          return { org_id: org.id, published: 0, skipped: 0 }
        }

        // Modo manual: criar posts como pendentes para aprovacao no dashboard
        if (org.automation_preference !== 'automatico') {
          const { data: readyForApproval } = await db
            .from('instagram_posts')
            .select('id, rewritten_caption, image_url, video_url')
            .eq('organization_id', org.id)
            .eq('status', 'ready')
            .not('rewritten_caption', 'is', null)
            .order('engagement_score', { ascending: false })
            .limit(MAX_GBP_PUBLISHES_PER_WEEK)

          if (!readyForApproval || readyForApproval.length === 0) {
            return { org_id: org.id, published: 0, skipped: 0 }
          }

          let pending = 0
          for (const post of readyForApproval) {
            // Evitar duplicatas: nao criar se ja existe post com mesmo conteudo
            const { count: existing } = await db
              .from('posts')
              .select('id', { count: 'exact', head: true })
              .eq('organization_id', org.id)
              .eq('content', post.rewritten_caption)

            if ((existing ?? 0) > 0) continue

            await db.from('posts').insert({
              organization_id: org.id,
              content: post.rewritten_caption,
              post_type: 'educativo',
              status: 'pending',
              photo_suggestion: post.image_url ?? null,
              video_url: (post as Record<string, unknown>).video_url as string | null ?? null,
            })
            pending++
          }

          return { org_id: org.id, published: 0, skipped: 0, pending }
        }

        // Contar quantos posts ja foram publicados esta semana
        const weekAgo = new Date()
        weekAgo.setDate(weekAgo.getDate() - 7)

        const { count: publishedThisWeek } = await db
          .from('instagram_posts')
          .select('id', { count: 'exact', head: true })
          .eq('organization_id', org.id)
          .eq('status', 'published')
          .gte('published_to_gbp_at', weekAgo.toISOString())

        const remainingSlots = MAX_GBP_PUBLISHES_PER_WEEK - (publishedThisWeek ?? 0)
        if (remainingSlots <= 0) {
          return { org_id: org.id, published: 0, skipped: 0 }
        }

        // Buscar posts ready para publicar
        const { data: readyPosts } = await db
          .from('instagram_posts')
          .select('id, rewritten_caption, image_url, video_url')
          .eq('organization_id', org.id)
          .eq('status', 'ready')
          .not('rewritten_caption', 'is', null)
          .order('engagement_score', { ascending: false })
          .limit(remainingSlots)

        if (!readyPosts || readyPosts.length === 0) {
          return { org_id: org.id, published: 0, skipped: 0 }
        }

        let published = 0
        let skipped = 0

        for (let idx = 0; idx < readyPosts.length; idx++) {
          const post = readyPosts[idx]

          if (idx === 0) {
            // Primeiro post: publica imediatamente
            try {
              // Imagem ja persistida no Supabase Storage no scrape
              const postVideoUrl = (post as Record<string, unknown>).video_url as string | undefined
              // Zernio primeiro, GBP v4 legacy como fallback. Video tem prioridade.
              let gbpPostId = await publishViaZernio(org.id, post.rewritten_caption, postVideoUrl ? undefined : post.image_url, postVideoUrl)

              if (!gbpPostId) {
                const validToken = await getValidTokenForOrg(db, org.id)
                if (validToken) {
                  const client = new GBPClient(validToken)
                  const gbpPost = await client.createPost(org.gbp_location_id, {
                    summary: post.rewritten_caption,
                    imageUrl: postVideoUrl ? undefined : post.image_url,
                  })
                  gbpPostId = gbpPost.name ?? null
                }
              }

              if (gbpPostId) {
                await db.from('instagram_posts')
                  .update({
                    status: 'published',
                    gbp_post_id: gbpPostId,
                    published_to_gbp_at: new Date().toISOString(),
                  })
                  .eq('id', post.id)

                await db.from('posts').insert({
                  organization_id: org.id,
                  content: post.rewritten_caption,
                  post_type: 'educativo',
                  status: 'published',
                  published_at: new Date().toISOString(),
                  gbp_post_id: gbpPostId,
                  photo_suggestion: post.image_url ?? null,
                  video_url: postVideoUrl ?? null,
                })
                published++
              } else {
                console.error(`[instagram-sync] Post ${post.id}: Zernio e GBP v4 falharam na publicação`)
                await db.from('instagram_posts')
                  .update({
                    status: 'failed',
                    skip_reason: 'Zernio e GBP v4 falharam na publicação',
                  })
                  .eq('id', post.id)
                skipped++
              }
            } catch (err) {
              console.error(`[instagram-sync] Falha ao publicar post ${post.id}:`, err)
              await db.from('instagram_posts')
                .update({
                  status: 'failed',
                  skip_reason: err instanceof Error ? err.message : 'Publicacao falhou',
                })
                .eq('id', post.id)
              skipped++
            }
          } else {
            // Posts seguintes: agendar para dias futuros (amanha + idx dias, as 13h UTC)
            const scheduleDate = new Date()
            scheduleDate.setUTCDate(scheduleDate.getUTCDate() + idx)
            scheduleDate.setUTCHours(13, 0, 0, 0)

            const scheduledVideoUrl = (post as Record<string, unknown>).video_url as string | undefined

            await db.from('posts').insert({
              organization_id: org.id,
              content: post.rewritten_caption,
              post_type: 'educativo',
              status: 'scheduled',
              scheduled_at: scheduleDate.toISOString(),
              photo_suggestion: post.image_url ?? null,
              video_url: scheduledVideoUrl ?? null,
            })

            await db.from('instagram_posts')
              .update({ status: 'used' })
              .eq('id', post.id)

            published++ // contado como processado
          }
        }

        // Notificar o profissional via WhatsApp sobre posts agendados
        try {
          const { data: orgData } = await db
            .from('organizations')
            .select('phone, name')
            .eq('id', org.id)
            .maybeSingle()

          if (orgData?.phone) {
            const { count: pendingCount } = await db
              .from('posts')
              .select('id', { count: 'exact', head: true })
              .eq('organization_id', org.id)
              .eq('status', 'scheduled')

            if (pendingCount && pendingCount > 0) {
              const wa = createWhatsAppClient()
              const dashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://destaka.com.br'}/dashboard/posts`
              let phone = orgData.phone.replace(/\D/g, '')
              if (!phone.startsWith('55')) phone = '55' + phone

              await wa.sendMessage(phone, 'destaka_posts_pendentes', {
                '1': orgData.name ?? 'Profissional',
                '2': String(pendingCount),
                '3': dashboardUrl,
              })
              console.log(`[instagram-sync] WhatsApp enviado para ${orgData.name}: ${pendingCount} posts agendados`)
            }
          }
        } catch (waErr) {
          console.error(`[instagram-sync] Falha ao enviar WhatsApp para org ${org.id}:`, waErr)
          // Nao falhar a funcao por causa de notificacao
        }

        return { org_id: org.id, published, skipped }
      })

      publishResults.push(pubResult)
    }

    return {
      processed: results.length,
      results,
      publishing: publishResults,
    }
  }
)
