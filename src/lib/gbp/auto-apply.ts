// Auto-apply de servicos ao GBP imediatamente apos conexao Google
// Chamado pelo zernio/callback e auth/callback quando o org tem services no onboarding
// Nao bloqueia o redirect: loga sucesso/falha e retorna booleano

import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { getValidTokenForOrg } from '@/lib/google/token-refresh'

const GBP_INFO_BASE = 'https://mybusinessbusinessinformation.googleapis.com/v1'

function createAdminClient() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

/**
 * Publica os servicos do onboarding no Google Business Profile.
 *
 * @param orgId - ID da organizacao
 * @param locationName - gbp_location_id no formato accounts/*\/locations/*
 * @param services - array de serviceItems (formato GBP)
 * @returns true se o PATCH foi aceito pelo Google, false caso contrario
 */
export async function autoApplyServicesToGBP(
  orgId: string,
  locationName: string,
  services: Array<Record<string, unknown>>
): Promise<boolean> {
  const db = createAdminClient()

  const accessToken = await getValidTokenForOrg(db, orgId)
  if (!accessToken) {
    console.warn(`[auto-apply] Token invalido ou ausente para org ${orgId}. Servicos nao publicados.`)
    return false
  }

  const res = await fetch(`${GBP_INFO_BASE}/${locationName}?updateMask=serviceItems`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ serviceItems: services }),
    signal: AbortSignal.timeout(15000),
  }).catch((err: unknown) => {
    console.error(`[auto-apply] Fetch falhou para org ${orgId}:`, err instanceof Error ? err.message : err)
    return null
  })

  if (!res) return false

  if (res.ok) {
    console.log(`[auto-apply] Servicos publicados com sucesso no GBP para org ${orgId} (${locationName})`)
    return true
  }

  const body = await res.text().catch(() => '')
  console.warn(`[auto-apply] GBP PATCH servicos falhou para org ${orgId}: HTTP ${res.status} — ${body}`)
  return false
}

/**
 * Busca org, verifica se tem services + gbp_location_id, e chama autoApplyServicesToGBP.
 * Uso conveniente para chamadas fire-and-forget nos callbacks.
 *
 * @param orgId - ID da organizacao
 */
export async function tryAutoApplyServicesForOrg(orgId: string): Promise<void> {
  try {
    const db = createAdminClient()

    const { data: org } = await db
      .from('organizations')
      .select('gbp_location_id, services')
      .eq('id', orgId)
      .maybeSingle()

    const locationName = org?.gbp_location_id as string | null
    const rawServices = org?.services as string[] | null

    if (!locationName) {
      console.log(`[auto-apply] Org ${orgId} sem gbp_location_id. Servicos nao publicados.`)
      return
    }

    if (!Array.isArray(rawServices) || rawServices.length === 0) {
      console.log(`[auto-apply] Org ${orgId} sem services no onboarding. Nada a publicar.`)
      return
    }

    // Transformar strings do onboarding para formato GBP serviceItems
    const serviceItems = rawServices.filter(s => s.trim()).map(s => ({
      freeFormServiceItem: {
        category: 'service',
        label: { displayName: s.trim() },
      },
    }))

    await autoApplyServicesToGBP(orgId, locationName, serviceItems)
  } catch (err) {
    console.error(`[auto-apply] Erro inesperado para org ${orgId}:`, err instanceof Error ? err.message : err)
  }
}
