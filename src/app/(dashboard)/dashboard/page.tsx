export const dynamic = 'force-dynamic'

import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { getDashboardContext } from '@/lib/dashboard/get-dashboard-context'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'
import { DashboardContent } from '@/components/dashboard/DashboardContent'
import { OptimizationConfirmCard } from './components/OptimizationConfirmCard'
import { CheckoutBanner } from './components/CheckoutBanner'
import { ZernioConnectBanner } from '@/components/dashboard/ZernioConnectBanner'

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>
}) {
  const ctx = await getDashboardContext()
  const params = await searchParams
  const checkoutStatus = params.checkout ?? null

  // Verificar cookie httpOnly de curta duração setado pelo checkout API (5 min)
  // Isso evita que qualquer pessoa use ?checkout=success como bypass público
  const jar = await cookies()
  const checkoutPending = jar.get('checkout_pending')?.value === '1'

  if (!ctx.adminViewing && !ctx.isSubscriber && !checkoutPending) {
    redirect('/diagnostico')
  }

  if (!ctx.adminViewing && !ctx.onboardingComplete && !checkoutPending) {
    redirect('/onboarding')
  }

  const db = createAdminSupa(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

  const [{ data: profile }, dashboardData] = await Promise.all([
    db.from('gbp_profiles').select('optimization_report, description, photo_count').eq('organization_id', ctx.orgId).maybeSingle(),
    getDashboardData(ctx.orgId),
  ])

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      {checkoutStatus && <CheckoutBanner status={checkoutStatus} />}

      {!ctx.zernioConnected && <ZernioConnectBanner orgId={ctx.orgId} />}

      <DashboardContent initialData={dashboardData as Parameters<typeof DashboardContent>[0]['initialData']} />

      <OptimizationConfirmCard
        totalSuggestions={(() => {
          const r = profile?.optimization_report as Record<string, unknown> | null
          if (!r) return 0
          const applied = Array.isArray(r.applied_sections) ? r.applied_sections as string[] : []
          return (
            (!applied.includes('description') ? (Array.isArray(r.description_variants) ? r.description_variants.length : 0) : 0) +
            (!applied.includes('categories') ? (Array.isArray(r.category_suggestions) ? r.category_suggestions.length : 0) : 0) +
            (!applied.includes('attributes') ? (Array.isArray(r.attribute_suggestions) ? r.attribute_suggestions.length : 0) : 0) +
            (!applied.includes('services') ? (Array.isArray(r.service_optimizations) ? r.service_optimizations.length : 0) : 0)
          )
        })()}
      />
    </div>
  )
}
