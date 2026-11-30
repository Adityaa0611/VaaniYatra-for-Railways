import { NextRequest, NextResponse } from 'next/server'
import { loginUser, SESSION_COOKIE, signSessionToken } from '@/lib/auth-store'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const email = String(body?.email || '')
    const password = String(body?.password || '')
    const user = await loginUser(email, password)
    const token = signSessionToken(user.id)

    const res = NextResponse.json({ user })
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    return res
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Login failed'
    return NextResponse.json({ error: message }, { status: 401 })
  }
}
