export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getAuthOrg } from '@/lib/api/with-auth'
import { inngest } from '@/lib/inngest/client'

// POST /api/posts/generate
// Enfileira geracao de posts via Inngest para a organizacao autenticada
export async function POST() {
  try {
    const auth = await getAuthOrg()
    if (auth.error) return auth.error

    const { orgId } = auth

    await inngest.send({
      name: 'destaka/post.generate.requested',
      data: { organization_id: orgId },
    })

    return NextResponse.json({ status: 'queued', message: 'Post sendo gerado...' })
  } catch (err) {
    console.error('[posts/generate] Erro ao enfileirar geracao:', err)
    return NextResponse.json({ error: 'Falha ao solicitar geracao de post' }, { status: 500 })
  }
}
