export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthOrg } from '@/lib/api/with-auth'
import { inngest } from '@/lib/inngest/client'

export async function POST(_request: NextRequest) {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId } = auth

  await inngest.send({
    name: 'destaka/competitors.discover.requested',
    data: { organization_id: orgId },
  })

  return NextResponse.json({ status: 'queued' })
}
