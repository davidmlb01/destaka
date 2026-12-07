// Story 006: GBP Optimization Engine — disparado após auditoria completar
// Gera sugestões de categorias, atributos, descrições e serviços otimizados

import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { inngest } from '../client'
import { generateOptimizations } from '@/lib/gbp/optimization-engine'
import type { AuditReport } from '@/lib/gbp/audit-engine'

function admin() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export const gbpOptimizer = inngest.createFunction(
  {
    id: 'gbp-optimizer',
    triggers: [{ event: 'destaka/gbp.optimize.requested' }],
  },
  async ({ event, step }) => {
    const orgId = (event as unknown as { data: { organization_id: string } }).data.organization_id
    const db = admin()

    return await step.run(`optimize-${orgId}`, async () => {
      console.log(`[gbp-optimizer] Iniciando otimizacao para org ${orgId}`);
      // Busca org + perfil GBP + concorrentes
      const [{ data: org }, { data: profile }, { data: competitors }] = await Promise.all([
        db.from('organizations').select('name, specialty, services, differentials').eq('id', orgId).single(),
        db.from('gbp_profiles')
          .select('location_id, description, categories, services, address, audit_report, optimization_report')
          .eq('organization_id', orgId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        db.from('competitors')
          .select('categories')
          .eq('organization_id', orgId),
      ])

      if (!org || !profile) {
        return { status: 'skip', error: 'organização ou perfil não encontrado' }
      }

      const address = profile.address as { locality?: string; addressLines?: string[]; formattedAddress?: string; sublocality?: string } | null
      const city = address?.locality ?? 'Brasil'
      const fullAddress = address?.formattedAddress ?? address?.addressLines?.join(', ') ?? ''
      // Extrair bairro: 1) sublocality da API, 2) parse do endereco formatado, 3) lista conhecida
      let neighborhood = address?.sublocality ?? ''
      if (!neighborhood && fullAddress) {
        // Formato brasileiro: "Rua X, 123 - Bairro, Cidade - UF, CEP"
        const addrParts = fullAddress.split(/\s*[-–—]\s*/)
        if (addrParts.length >= 2) {
          const candidate = addrParts[1].split(',')[0].trim()
          if (candidate && candidate.length > 2 && candidate.toLowerCase() !== city.toLowerCase()) {
            neighborhood = candidate
          }
        }
      }
      if (!neighborhood) {
        const knownBairros = ['Copacabana', 'Ipanema', 'Leblon', 'Botafogo', 'Flamengo', 'Lapa', 'Centro', 'Tijuca', 'Barra', 'Recreio', 'Meier', 'Vila Isabel', 'Jardim Botanico', 'Gavea', 'Lagoa', 'Humaita', 'Catete', 'Laranjeiras', 'Urca', 'Leme', 'Pinheiros', 'Vila Mariana', 'Moema', 'Itaim', 'Jardins', 'Higienopolis', 'Consolacao', 'Liberdade', 'Savassi', 'Funcionarios', 'Lourdes', 'Boa Viagem', 'Meireles']
        neighborhood = knownBairros.find(b => fullAddress.toLowerCase().includes(b.toLowerCase())) ?? ''
      }

      const rawAudit = profile.audit_report as Record<string, unknown> | null
      if (!rawAudit) {
        // Auditoria ainda não completou. Salva status 'pending' no optimization_report
        // para que a UI mostre "Analisando..." em vez de "Tudo otimizado!".
        await db
          .from('gbp_profiles')
          .update({ optimization_report: { status: 'pending', generated_at: new Date().toISOString() } })
          .eq('organization_id', orgId)
          .eq('location_id', profile.location_id)
        return { status: 'pending', reason: 'auditoria ainda não disponível' }
      }

      // Normaliza formato: score-calculator usa {issues}, audit-engine usa {gaps}
      const auditReport: AuditReport = {
        location_name: (rawAudit.location_name as string) ?? '',
        audited_at: (rawAudit.generated_at as string) ?? (rawAudit.audited_at as string) ?? new Date().toISOString(),
        summary: (rawAudit.summary as string) ?? '',
        gaps: ((rawAudit.gaps ?? rawAudit.issues) as AuditReport['gaps']) ?? [],
        photo_count: (rawAudit.photo_count as number) ?? 0,
        avg_rating: (rawAudit.avg_rating as number) ?? 0,
        review_count: (rawAudit.review_count as number) ?? 0,
        has_description: (rawAudit.has_description as boolean) ?? true,
        category_count: (rawAudit.category_count as number) ?? 0,
        attribute_count: (rawAudit.attribute_count as number) ?? 0,
        service_count: (rawAudit.service_count as number) ?? 0,
      }

      const competitorCategories = (competitors ?? []).map(
        (c: { categories: string[] }) => c.categories ?? []
      )

      // Buscar keyword opportunities da analise competitiva
      const { data: competitiveData } = await db
        .from('competitive_analyses')
        .select('keyword_opportunities')
        .eq('organization_id', orgId)
        .order('analyzed_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      const keywordOpportunities = (competitiveData?.keyword_opportunities as string[] | null) ?? []

      // Services podem ser strings (onboarding) ou objects (GBP API)
      const rawServices = Array.isArray(profile.services) ? profile.services : []
      const currentServices = rawServices.map((s: unknown) => {
        if (typeof s === 'string') return s
        const obj = s as { freeFormServiceItem?: { label?: { displayName?: string } }; structuredServiceItem?: { serviceTypeId?: string } }
        return obj.freeFormServiceItem?.label?.displayName ?? obj.structuredServiceItem?.serviceTypeId ?? ''
      }).filter(Boolean) as string[]

      // Servicos do onboarding complementam os do GBP
      const onboardingServices = Array.isArray(org.services) ? (org.services as string[]) : []
      const allServices = [...new Set([...currentServices, ...onboardingServices])].filter(Boolean)

      let report: Awaited<ReturnType<typeof generateOptimizations>>
      try {
        report = await generateOptimizations({
        auditReport,
        specialty: org.specialty,
        professionalName: org.name,
        city,
        neighborhood,
        fullAddress,
        currentDescription: profile.description ?? null,
        currentCategories: profile.categories ?? [],
        currentServices: allServices,
        competitorCategories,
        keywordOpportunities,
        differentials: (org.differentials as string) ?? null,
      })
      } catch (err) {
        const errMsg = err instanceof Error ? `${err.message}\n${err.stack}` : String(err)
        console.error(`[gbp-optimizer] ERRO generateOptimizations org ${orgId}:`, errMsg)
        return { status: 'error', error: errMsg.slice(0, 500) }
      }

      // Preservar applied_sections do relatorio anterior (nao perder historico)
      const existingReport = profile.optimization_report as Record<string, unknown> | null
      const preservedApplied = Array.isArray(existingReport?.applied_sections)
        ? existingReport.applied_sections as string[]
        : []

      // So sobrescrever se o novo relatorio tem conteudo real (nao e fallback generico)
      const hasRealContent = report.description_variants?.some(v =>
        v.text.length > 150 && (v.text.includes(org.name) || v.text.includes(neighborhood || '__none__'))
      )
      const existingHasContent = existingReport?.description_variants &&
        Array.isArray(existingReport.description_variants) &&
        (existingReport.description_variants as Array<{ text: string }>).some(v => v.text.length > 150)

      if (!hasRealContent && existingHasContent) {
        console.log(`[gbp-optimizer] Novo relatorio e generico mas existente tem conteudo real. Preservando existente para org ${orgId}.`)
        return { status: 'skip', reason: 'preservando relatorio personalizado existente' }
      }

      // Persiste no perfil GBP (mantendo applied_sections)
      const finalReport = { ...report, applied_sections: preservedApplied }
      await db
        .from('gbp_profiles')
        .update({ optimization_report: finalReport })
        .eq('organization_id', orgId)
        .eq('location_id', profile.location_id)

      // AUTO-APPLY: atualiza descricao otimizada no banco
      // A aplicacao real no GBP acontece via /api/optimization/execute
      // Categorias, atributos e descricao basica sao aplicadas automaticamente
      const seoDesc = report.description_variants?.find(v => v.focus === 'seo')
      if (seoDesc?.text && seoDesc.text.length >= 100) {
        await db.from('gbp_profiles')
          .update({ description: seoDesc.text })
          .eq('organization_id', orgId)
          .eq('location_id', profile.location_id)
      }

      return { status: 'ok', suggestions: report.category_suggestions.length + report.attribute_suggestions.length }
    })
  }
)
