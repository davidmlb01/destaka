import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const VIP_EMAILS = (process.env.VIP_BYPASS_EMAILS ?? '').split(',').filter(Boolean)

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user?.email || !VIP_EMAILS.includes(user.email)) {
    return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
  }

  const url = new URL(request.url)
  const clear = url.searchParams.get('clear')

  if (clear) {
    const res = NextResponse.redirect(new URL('/admin', request.url))
    res.cookies.delete('admin_view_org')
    return res
  }

  const orgId = url.searchParams.get('org')
  if (!orgId) {
    return NextResponse.json({ error: 'org obrigatorio' }, { status: 400 })
  }

  const res = NextResponse.redirect(new URL('/dashboard', request.url))
  res.cookies.set('admin_view_org', orgId, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    maxAge: 60 * 60, // 1 hora
    path: '/',
  })
  return res
}
