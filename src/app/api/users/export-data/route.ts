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

// GET /api/users/export-data
// Exporta todos os dados do usuario como JSON
export async function GET() {
  try {
    const auth = await getAuthOrg()
    if (auth.error) return auth.error

    const { orgId, user } = auth
    const db = adminDb()

    const [org, professionals, posts, reviews, scores, profiles] = await Promise.all([
      db.from('organizations').select('*').eq('id', orgId).maybeSingle(),
      db.from('professionals').select('*').eq('organization_id', orgId),
      db.from('posts').select('id, content, post_type, status, scheduled_at, published_at, created_at').eq('organization_id', orgId),
      db.from('reviews').select('id, author_name, rating, comment, published_at').eq('organization_id', orgId),
      db.from('scores').select('total, faixa, snapshot_date, created_at').eq('organization_id', orgId).order('created_at', { ascending: false }),
      db.from('gbp_profiles').select('location_id, name, description, categories, services, address, audit_report, optimization_report').eq('organization_id', orgId),
    ])

    const exportData = {
      exported_at: new Date().toISOString(),
      user: { id: user.id, email: user.email },
      organization: org.data,
      professionals: professionals.data,
      posts: posts.data,
      reviews: reviews.data,
      scores: scores.data,
      gbp_profiles: profiles.data,
    }

    const date = new Date().toISOString().split('T')[0]
    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="destaka-export-${date}.json"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    console.error('[export-data] Erro:', err)
    return NextResponse.json({ error: 'Falha ao exportar dados' }, { status: 500 })
  }
}
