export const dynamic = 'force-dynamic'

import { NextRequest } from 'next/server'
import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { getAuthOrg, privateJson } from '@/lib/api/with-auth'
import { getValidGmbToken } from '@/lib/gmb/auth'

function admin() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

const GBP_INFO_BASE = 'https://mybusinessbusinessinformation.googleapis.com/v1'

interface DescriptionVariant {
  focus: string
  label: string
  text: string
  char_count: number
}

interface OptimizationReport {
  generated_at?: string
  description_variants?: DescriptionVariant[]
  applied_sections?: string[]
  rejected_sections?: string[]
  [key: string]: unknown
}

// GET /api/gmb/description
// Retorna a primeira variante de descrição pendente do optimization_report, se houver.
export async function GET() {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId } = auth

  const db = admin()

  const { data: profile } = await db
    .from('gbp_profiles')
    .select('id, optimization_report, name')
    .eq('organization_id', orgId)
    .maybeSingle()

  if (!profile) return privateJson({ pending: null })

  const report = profile.optimization_report as OptimizationReport | null
  if (!report) return privateJson({ pending: null })

  const appliedSections: string[] = Array.isArray(report.applied_sections) ? report.applied_sections : []
  const rejectedSections: string[] = Array.isArray(report.rejected_sections) ? report.rejected_sections : []

  // Se descrição já foi aplicada ou rejeitada, não mostrar banner
  if (appliedSections.includes('description') || rejectedSections.includes('description')) {
    return privateJson({ pending: null })
  }

  const variants = Array.isArray(report.description_variants) ? report.description_variants as DescriptionVariant[] : []
  if (variants.length === 0) return privateJson({ pending: null })

  // Retornar a primeira variante como sugestão pendente
  const first = variants[0]
  return privateJson({
    pending: {
      text: first.text,
      createdAt: report.generated_at ?? new Date().toISOString(),
      profileId: profile.id as string,
      profileName: (profile.name as string) ?? 'Meu perfil',
    },
  })
}

// POST /api/gmb/description
// approve: aplica a descrição via GBP API e marca applied_sections
// reject: marca rejected_sections para suprimir o banner
export async function POST(request: NextRequest) {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { user, orgId } = auth

  let body: { profileId?: string; action?: string; text?: string }
  try {
    body = await request.json()
  } catch {
    return privateJson({ error: 'Corpo da requisição inválido' }, { status: 400 })
  }

  const { action, text } = body
  if (!action || !['approve', 'reject'].includes(action)) {
    return privateJson({ error: 'Ação inválida. Use "approve" ou "reject".' }, { status: 400 })
  }

  const db = admin()

  const { data: profile } = await db
    .from('gbp_profiles')
    .select('optimization_report')
    .eq('organization_id', orgId)
    .maybeSingle()

  const report = ((profile?.optimization_report as OptimizationReport) ?? {}) as OptimizationReport
  const appliedSections: string[] = Array.isArray(report.applied_sections) ? [...report.applied_sections] : []
  const rejectedSections: string[] = Array.isArray(report.rejected_sections) ? [...report.rejected_sections] : []

  if (action === 'reject') {
    if (!rejectedSections.includes('description')) {
      rejectedSections.push('description')
    }
    await db
      .from('gbp_profiles')
      .update({ optimization_report: { ...report, rejected_sections: rejectedSections } })
      .eq('organization_id', orgId)
    return privateJson({ status: 'rejected' })
  }

  // action === 'approve'
  const descriptionText = text?.trim()
  if (!descriptionText) {
    return privateJson({ error: 'Texto da descrição é obrigatório para aprovar.' }, { status: 400 })
  }

  // Salvar no banco local primeiro
  await db
    .from('gbp_profiles')
    .update({ description: descriptionText })
    .eq('organization_id', orgId)

  // Tentar aplicar no Google (fallback gracioso)
  let gbpApplied = false
  const { data: org } = await db
    .from('organizations')
    .select('gbp_location_id')
    .eq('id', orgId)
    .maybeSingle()

  const locationName = org?.gbp_location_id as string | null
  if (locationName) {
    try {
      const accessToken = await getValidGmbToken(user.id)
      const res = await fetch(`${GBP_INFO_BASE}/${locationName}?updateMask=profile.description`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: { description: descriptionText } }),
      })
      gbpApplied = res.ok
      if (!res.ok) {
        console.warn(`[gmb/description] GBP API falhou (salvo localmente): ${res.status}`)
      }
    } catch {
      console.warn('[gmb/description] GBP API indisponível (salvo localmente)')
    }
  }

  // Marcar descrição como aplicada no optimization_report
  if (!appliedSections.includes('description')) {
    appliedSections.push('description')
  }
  await db
    .from('gbp_profiles')
    .update({ optimization_report: { ...report, applied_sections: appliedSections } })
    .eq('organization_id', orgId)

  return privateJson({ status: 'approved', appliedToGbp: gbpApplied })
}
