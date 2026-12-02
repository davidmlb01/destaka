import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminSupa } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { isActiveSubscriber } from '@/lib/subscription'
import { cookies } from 'next/headers'
import { cache } from 'react'

const VIP_EMAILS = (process.env.VIP_BYPASS_EMAILS ?? '').split(',').filter(Boolean)

/** Guard: redireciona nao-assinante para diagnostico e onboarding incompleto para onboarding. */
export function ensureSubscriber(ctx: DashboardContext) {
  if (!ctx.isSubscriber && !ctx.adminViewing) redirect('/diagnostico')
  if (!ctx.onboardingComplete && !ctx.adminViewing) redirect('/onboarding')
}

export interface DashboardContext {
  user: { id: string; email: string }
  orgId: string
  profileName: string
  specialty: string | null
  isSubscriber: boolean
  onboardingComplete: boolean
  zernioConnected: boolean
  adminViewing?: boolean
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

  // Admin pode visualizar o dashboard de qualquer cliente via cookie
  // Checar ANTES do professional record (admin pode nao ter professional)
  const isVip = !!user.email && VIP_EMAILS.includes(user.email)
  let adminViewing = false
  let orgId = ''

  if (isVip) {
    const jar = await cookies()
    const viewOrg = jar.get('admin_view_org')?.value
    if (viewOrg) {
      orgId = viewOrg
      adminViewing = true
    }
  }

  if (!orgId) {
    const { data: professional } = await db
      .from('professionals')
      .select('organization_id')
      .eq('user_id', user.id)
      .maybeSingle()

    if (!professional?.organization_id) redirect('/login')
    orgId = professional.organization_id
  }

  const [{ data: org }, subscriber] = await Promise.all([
    db.from('organizations').select('name, specialty, zernio_account_id, lgpd_ai_consent').eq('id', orgId).maybeSingle(),
    isActiveSubscriber(orgId),
  ])

  return {
    user: { id: user.id, email: user.email ?? '' },
    orgId,
    profileName: (org?.name as string) ?? 'Meu Perfil',
    specialty: (org?.specialty as string) ?? null,
    isSubscriber: subscriber,
    onboardingComplete: org?.lgpd_ai_consent === true,
    zernioConnected: !!(org?.zernio_account_id),
    adminViewing,
  }
})
