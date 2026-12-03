export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getAuthOrg } from '@/lib/api/with-auth'
import { createClient as createAdminSupa } from '@supabase/supabase-js'

function adminDb() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

// POST /api/users/delete-account
// Deleta todos os dados do usuario e a conta
export async function POST() {
  return handler()
}

export async function DELETE() {
  return handler()
}

async function handler() {
  try {
    const auth = await getAuthOrg()
    if (auth.error) return auth.error

    const { orgId, user } = auth
    const db = adminDb()

    // Deletar em ordem (respeitar FKs)
    await db.from('posts').delete().eq('organization_id', orgId)
    await db.from('review_responses').delete().eq('organization_id', orgId)
    await db.from('reviews').delete().eq('organization_id', orgId)
    await db.from('scores').delete().eq('organization_id', orgId)
    await db.from('gbp_profiles').delete().eq('organization_id', orgId)
    await db.from('google_tokens').delete().eq('organization_id', orgId)
    await db.from('professionals').delete().eq('organization_id', orgId)
    await db.from('organizations').delete().eq('id', orgId)

    // Deletar usuario auth
    await db.auth.admin.deleteUser(user.id)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[delete-account] Erro:', err)
    return NextResponse.json({ error: 'Falha ao excluir conta' }, { status: 500 })
  }
}
