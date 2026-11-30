import { NextRequest, NextResponse } from 'next/server'
import { getUserById, SESSION_COOKIE, verifySessionToken } from '@/lib/auth-store'

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value
  const userId = verifySessionToken(token)
  if (!userId) {
    return NextResponse.json({ user: null })
  }
  const user = await getUserById(userId)
  return NextResponse.json({ user })
}
