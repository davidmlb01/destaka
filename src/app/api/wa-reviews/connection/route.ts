export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getAuthOrg, privateJson } from '@/lib/api/with-auth'
import { getConnection } from '@/lib/wa-reviews/db'
import { logger } from '@/lib/logger'

// GET: retorna o status de conexao WhatsApp da org autenticada
export async function GET() {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId } = auth

  let connection
  try {
    connection = await getConnection(orgId)
  } catch (err) {
    logger.error('wa-reviews-connection', 'Falha ao buscar conexão WhatsApp', { orgId, err })
    return NextResponse.json({ error: 'Falha ao buscar conexão' }, { status: 500 })
  }

  if (!connection) {
    logger.info('wa-reviews-connection', 'Sem conexão WhatsApp para org', { orgId })
    return privateJson({ connected: false, connection: null })
  }

  logger.info('wa-reviews-connection', 'Status da conexão recuperado', {
    orgId,
    status: connection.status,
  })

  return privateJson({
    connected: connection.status === 'active',
    connection: {
      status: connection.status,
      display_phone: connection.display_phone,
      phone_number_id: connection.phone_number_id,
      connected_at: connection.connected_at,
      last_event_at: connection.last_event_at,
    },
  })
}
