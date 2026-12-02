export const dynamic = 'force-dynamic'

import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { getDashboardContext, ensureSubscriber } from '@/lib/dashboard/get-dashboard-context'
import { ConfiguracoesContent } from '@/components/dashboard/ConfiguracoesContent'

export default async function ConfiguracoesPage() {
  const ctx = await getDashboardContext()
  ensureSubscriber(ctx)

  const db = createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: tokenRow } = await db
    .from('google_tokens')
    .select('access_token')
    .eq('organization_id', ctx.orgId)
    .maybeSingle()

  const tokenInvalid = !tokenRow?.access_token

  return (
    <div className="px-6 py-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="font-display font-extrabold text-white" style={{ fontSize: 28, letterSpacing: '-0.5px' }}>
          Configurações
        </h1>
        <p className="mt-2" style={{ color: 'rgba(255,255,255,0.45)', fontSize: 15 }}>
          Gerencie sua conta, conexão e dados pessoais.
        </p>
      </div>
      <ConfiguracoesContent
        plan={ctx.isSubscriber ? 'pro' : 'free'}
        tokenInvalid={tokenInvalid}
        userEmail={ctx.user.email}
      />
    </div>
  )
}
