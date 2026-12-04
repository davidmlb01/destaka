export const dynamic = 'force-dynamic'

import { NextRequest } from 'next/server'
import { getAuthOrg, privateJson } from '@/lib/api/with-auth'
import { inngest } from '@/lib/inngest/client'

export async function POST(_request: NextRequest) {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId } = auth

  await inngest.send({
    name: 'destaka/report.monthly.requested',
    data: { organization_id: orgId },
  })

  return privateJson({ status: 'queued' })
}
