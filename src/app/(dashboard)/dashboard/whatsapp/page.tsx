export const dynamic = 'force-dynamic'

import { getDashboardContext, ensureSubscriber } from '@/lib/dashboard/get-dashboard-context'
import { getConnection } from '@/lib/wa-reviews/db'
import { WhatsAppContent } from '@/components/dashboard/WhatsAppContent'
import { Badge } from '@/components/ui/Badge'

export default async function WhatsAppPage() {
  const ctx = await getDashboardContext()
  ensureSubscriber(ctx)

  const connection = await getConnection(ctx.orgId)

  const kapsoLink = `https://app.kapso.ai/phone-numbers/connect?ref=${ctx.orgId}`

  return (
    <div className="px-6 py-8 max-w-5xl">
      <div className="mb-8">
        <Badge className="mb-3">WhatsApp</Badge>
        <h1
          className="font-display font-semibold text-white"
          style={{ fontSize: 28, letterSpacing: '-0.5px' }}
        >
          WhatsApp Business
        </h1>
        <p
          className="mt-2"
          style={{ color: 'var(--text-tertiary)', fontSize: 15, lineHeight: 1.6 }}
        >
          Envie solicitações de avaliação automaticamente para seus pacientes via WhatsApp após cada consulta.
        </p>
      </div>

      <WhatsAppContent
        connection={connection}
        kapsoLink={kapsoLink}
        orgId={ctx.orgId}
      />
    </div>
  )
}
