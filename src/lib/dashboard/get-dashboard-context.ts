import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { isActiveSubscriber } from '@/lib/subscription'
import { cache } from 'react'

/** Guard: redireciona nao-assinante para diagnostico. Usar nas pages do dashboard. */
export function ensureSubscriber(ctx: DashboardContext) {
  if (!ctx.isSubscriber) redirect('/diagnostico')
}

export interface DashboardContext {
  user: { id: string; email: string }
  orgId: string
  profileName: string
  specialty: string | null
  isSubscriber: boolean
  zernioConnected: boolean
}

function admin() {
  return createAdminSupa(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

// React cache() garante que chamadas multiplas no mesmo request reutilizam o resultado
export const getDashboardContext = cache(async (): Promise<DashboardContext> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = admin()

  const { data: professional } = await db
    .from('professionals')
    .select('organization_id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!professional?.organization_id) redirect('/login')

  const orgId = professional.organization_id

  const [{ data: org }, subscriber] = await Promise.all([
    db.from('organizations').select('name, specialty, zernio_account_id').eq('id', orgId).maybeSingle(),
    isActiveSubscriber(orgId),
  ])

  return {
    user: { id: user.id, email: user.email ?? '' },
    orgId,
    profileName: (org?.name as string) ?? 'Meu Perfil',
    specialty: (org?.specialty as string) ?? null,
    isSubscriber: subscriber,
    zernioConnected: !!(org?.zernio_account_id),
  }
})
