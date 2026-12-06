export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getAuthOrg } from '@/lib/api/with-auth'
import { getConnection, upsertConnection } from '@/lib/wa-reviews/db'
import { logger } from '@/lib/logger'

const KAPSO_API = 'https://api.kapso.ai/platform/v1'

function kapsoHeaders() {
  return {
    'Content-Type': 'application/json',
    'X-API-Key': process.env.KAPSO_API_KEY ?? '',
  }
}

// POST: gera setup link Kapso para conectar WhatsApp Business
export async function POST() {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId } = auth

  try {
    const connection = await getConnection(orgId)
    let kapsoCustomerId = connection?.provider_account_ref ?? null

    // 1. Criar customer na Kapso se necessário
    if (!kapsoCustomerId) {
      const custRes = await fetch(`${KAPSO_API}/customers`, {
        method: 'POST',
        headers: kapsoHeaders(),
        body: JSON.stringify({
          customer: {
            name: `Org ${orgId.slice(0, 8)}`,
            external_customer_id: orgId,
          },
        }),
      })

      if (!custRes.ok) {
        const errText = await custRes.text()
        logger.error('wa-setup-link', `Falha ao criar customer Kapso: ${custRes.status}`, { orgId, errText })
        return NextResponse.json({ error: 'Falha ao configurar conta' }, { status: 502 })
      }

      const custData = await custRes.json()
      kapsoCustomerId = custData.data.id

      // Salvar ref no banco
      await upsertConnection(orgId, {
        provider: 'kapso',
        provider_account_ref: kapsoCustomerId,
        status: 'pending',
      })
    }

    // 2. Gerar setup link
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://destaka.com.br'
    const linkRes = await fetch(`${KAPSO_API}/customers/${kapsoCustomerId}/setup_links`, {
      method: 'POST',
      headers: kapsoHeaders(),
      body: JSON.stringify({
        setup_link: {
          success_redirect_url: `${appUrl}/dashboard/whatsapp?connected=true`,
          failure_redirect_url: `${appUrl}/dashboard/whatsapp?connected=false`,
          meta_billing_mode: 'partner_managed',
          provision_phone_number: false,
          allowed_connection_types: ['coexistence'],
          language: 'pt_BR',
          theme_config: {
            primary_color: '#14B8A6',
            background_color: '#071a19',
            text_color: '#ffffff',
          },
        },
      }),
    })

    if (!linkRes.ok) {
      const errText = await linkRes.text()
      logger.error('wa-setup-link', `Falha ao gerar setup link: ${linkRes.status}`, { orgId, errText })
      return NextResponse.json({ error: 'Falha ao gerar link de conexão' }, { status: 502 })
    }

    const linkData = await linkRes.json()
    const url = linkData.data?.url

    if (!url) {
      logger.error('wa-setup-link', 'Setup link sem URL na resposta', { orgId, linkData })
      return NextResponse.json({ error: 'Resposta inválida do provedor' }, { status: 502 })
    }

    logger.info('wa-setup-link', 'Setup link gerado', { orgId, setupLinkId: linkData.data.id })

    return NextResponse.json({ url })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'unknown'
    logger.error('wa-setup-link', `Erro inesperado: ${msg}`, { orgId })
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
