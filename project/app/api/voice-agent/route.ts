import { NextRequest, NextResponse } from 'next/server'
import { AIProviderName, processVoiceTurn } from '@/lib/ai-providers'
import { LANGUAGE_MAP } from '@/lib/indian-languages'
import {
  ConfirmedSlots,
  DEFAULT_FILTERS,
  EMPTY_TRIP,
  FiltersState,
  Language,
  RequiredSlot,
  TripState,
} from '@/lib/rail-engine'

function resolveLanguage(raw: unknown): Language {
  if (typeof raw === 'string' && LANGUAGE_MAP[raw]) return raw
  return 'auto'
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || ''

    let audioBuffer: Buffer | undefined
    let audioMimeType: string | undefined
    let transcript = ''
    let language: Language = 'auto'
    let previousLanguage: string | undefined
    let trip: TripState = { ...EMPTY_TRIP }
    let filters: FiltersState = { ...DEFAULT_FILTERS }
    let confirmed: ConfirmedSlots = {}
    let expectedSlot: RequiredSlot | null = null
    let history: Array<{ role: 'user' | 'assistant'; text: string }> = []
    let overrideApiKey: { provider: Exclude<AIProviderName, 'local'>; apiKey: string } | null = null

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData()
      const file = form.get('audio')
      if (file && typeof file === 'object' && 'arrayBuffer' in file) {
        const ab = await file.arrayBuffer()
        if (ab.byteLength > 0) {
          audioBuffer = Buffer.from(ab)
          audioMimeType = file.type || 'audio/webm'
        }
      }
      const metaRaw = form.get('meta')
      if (typeof metaRaw === 'string') {
        const meta = JSON.parse(metaRaw)
        transcript = typeof meta.transcript === 'string' ? meta.transcript : ''
        language = resolveLanguage(meta.language)
        previousLanguage = typeof meta.previousLanguage === 'string' ? meta.previousLanguage : undefined
        trip = { ...EMPTY_TRIP, ...(meta.trip ?? {}) }
        filters = { ...DEFAULT_FILTERS, ...(meta.filters ?? {}) }
        confirmed = { ...(meta.confirmed ?? {}) }
        expectedSlot = meta.expectedSlot ?? null
        history = Array.isArray(meta.history) ? meta.history : []
        overrideApiKey = meta.overrideApiKey ?? null
      }
    } else {
      const body = await req.json()
      transcript = typeof body?.transcript === 'string' ? body.transcript : ''
      language = resolveLanguage(body?.language)
      previousLanguage = typeof body?.previousLanguage === 'string' ? body.previousLanguage : undefined
      trip = { ...EMPTY_TRIP, ...(body?.trip ?? {}) }
      filters = { ...DEFAULT_FILTERS, ...(body?.filters ?? {}) }
      confirmed = { ...(body?.confirmed ?? {}) }
      expectedSlot = body?.expectedSlot ?? null
      history = Array.isArray(body?.history) ? body.history : []
      overrideApiKey = body?.overrideApiKey ?? null
    }

    const result = await processVoiceTurn({
      audioBuffer,
      audioMimeType,
      transcript,
      language,
      previousLanguage,
      trip,
      filters,
      confirmed,
      expectedSlot,
      history,
      overrideApiKey,
    })

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Voice agent processing failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
