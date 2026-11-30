import { NextResponse } from 'next/server'
import { getConfiguredProviders } from '@/lib/ai-providers'

export async function GET() {
  const providers = getConfiguredProviders()
  return NextResponse.json({
    ok: true,
    service: 'vani-yatra-nextjs-api',
    ...providers,
  })
}
