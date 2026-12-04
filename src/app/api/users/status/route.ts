export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getAuthOrg } from '@/lib/api/with-auth'
import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { getValidTokenForOrg } from '@/lib/google/token-refresh'

function admin() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function GET() {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId } = auth

  const db = admin()

  // Tenta validar e renovar o token (usa refresh_token automaticamente)
  const validToken = await getValidTokenForOrg(db, orgId).catch(() => null)

  return NextResponse.json({
    gmb_token_invalid: !validToken,
  })
}
