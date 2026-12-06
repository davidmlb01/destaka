export const dynamic = 'force-dynamic'

import { getDashboardContext } from '@/lib/dashboard/get-dashboard-context'
import { DashboardLayout } from '@/components/dashboard/DashboardLayout'
import { DashboardSWRProvider } from '@/components/dashboard/DashboardSWRProvider'

export default async function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const ctx = await getDashboardContext()

  return (
    <DashboardLayout
      profileName={ctx.profileName}
      userEmail={ctx.user.email}
      isSubscriber={ctx.isSubscriber}
      specialty={ctx.specialty}
    >
      <DashboardSWRProvider orgId={ctx.orgId}>
        {ctx.adminViewing && (
          <div
            className="flex items-center justify-between px-4 py-2 text-sm"
            style={{ background: 'rgba(196,98,45,0.15)', borderBottom: '1px solid rgba(196,98,45,0.3)', color: '#C4622D' }}
          >
            <span className="font-medium">Visualizando como: {ctx.profileName}</span>
            <a
              href="/api/admin/view-as?clear=1"
              className="font-semibold underline"
              style={{ color: '#C4622D' }}
            >
              Voltar ao admin
            </a>
          </div>
        )}
        {children}
      </DashboardSWRProvider>
    </DashboardLayout>
  )
}
