export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { getAuthOrg } from '@/lib/api/with-auth'

function adminDb() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

const VALID_MODES = ['automatico', 'manual'] as const
type AutomationMode = (typeof VALID_MODES)[number]

// PATCH /api/posts/settings
// Atualiza o modo de automacao de posts da organizacao autenticada
export async function PATCH(req: NextRequest) {
  try {
    const auth = await getAuthOrg()
    if (auth.error) return auth.error

    const { orgId } = auth

    let body: { mode?: string }
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Corpo da requisicao invalido' }, { status: 400 })
    }

    const mode = body.mode
    if (!mode || !VALID_MODES.includes(mode as AutomationMode)) {
      return NextResponse.json(
        { error: 'Valor invalido. Use "automatico" ou "manual".' },
        { status: 400 },
      )
    }

    const { error } = await adminDb()
      .from('organizations')
      .update({ automation_preference: mode })
      .eq('id', orgId)

    if (error) {
      console.error('[posts/settings] Falha ao atualizar modo:', error.message)
      return NextResponse.json({ error: 'Falha ao atualizar configuracao' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, mode })
  } catch (err) {
    console.error('[posts/settings] Erro inesperado:', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
