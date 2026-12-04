export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
import { getAuthOrg } from '@/lib/api/with-auth'
import QRCode from 'qrcode'

export async function GET() {
  const auth = await getAuthOrg()
  if (auth.error) return auth.error
  const { orgId, supabase } = auth

  const { data: org } = await supabase
    .from('organizations')
    .select('name, google_place_id')
    .eq('id', orgId)
    .maybeSingle()

  if (!org?.google_place_id) {
    return NextResponse.json({ error: 'Google Place ID não encontrado' }, { status: 404 })
  }

  const reviewUrl = `https://search.google.com/local/writereview?placeid=${org.google_place_id}`

  const qrSvg = await QRCode.toString(reviewUrl, {
    type: 'svg',
    width: 256,
    margin: 2,
    color: { dark: '#333333', light: '#ffffff' },
    errorCorrectionLevel: 'M',
  })

  return NextResponse.json({
    reviewUrl,
    qrSvg,
    profileName: org.name ?? 'Meu Perfil',
  })
}
