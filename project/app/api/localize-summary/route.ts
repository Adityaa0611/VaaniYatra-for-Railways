import { NextRequest, NextResponse } from 'next/server'
import { AIProviderName, localizeSummaryWithAI } from '@/lib/ai-providers'
import { LANGUAGE_MAP } from '@/lib/indian-languages'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const language = typeof body?.language === 'string' && LANGUAGE_MAP[body.language] ? body.language : 'en-IN'
    const summary = body?.summary
    const overrideApiKey = (body?.overrideApiKey ?? null) as { provider: Exclude<AIProviderName, 'local'>; apiKey: string } | null

    if (!summary || typeof summary !== 'object') {
      return NextResponse.json({ error: 'Missing summary object' }, { status: 400 })
    }

    if (language === 'en-IN' || language === 'hi-IN' || language === 'auto') {
      return NextResponse.json({ localized: summary })
    }

    const localized = await localizeSummaryWithAI({ summary, language, overrideApiKey })
    return NextResponse.json({ localized })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Localization failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
