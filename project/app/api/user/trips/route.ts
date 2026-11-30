import { NextRequest, NextResponse } from 'next/server'
import {
  addHistoryEntry,
  addPreviousJourney,
  completePlannedTrain,
  deleteHistoryEntry,
  deletePlannedTrain,
  savePlannedTrain,
  SESSION_COOKIE,
  verifySessionToken,
} from '@/lib/auth-store'

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value
  const userId = verifySessionToken(token)
  if (!userId) {
    return NextResponse.json({ error: 'Please sign in to save trips and history.' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const op = String(body?.op || '')

    switch (op) {
      case 'ADD_HISTORY': {
        const history = await addHistoryEntry(userId, body.entry)
        return NextResponse.json({ history })
      }
      case 'DELETE_HISTORY': {
        const history = await deleteHistoryEntry(userId, String(body.id || ''))
        return NextResponse.json({ history })
      }
      case 'SAVE_PLAN': {
        const plannedTrains = await savePlannedTrain(userId, body.plan)
        return NextResponse.json({ plannedTrains })
      }
      case 'DELETE_PLAN': {
        const plannedTrains = await deletePlannedTrain(userId, String(body.id || ''))
        return NextResponse.json({ plannedTrains })
      }
      case 'COMPLETE_PLAN': {
        const updated = await completePlannedTrain(userId, String(body.id || ''))
        return NextResponse.json(updated)
      }
      case 'ADD_PREVIOUS': {
        const previousJourneys = await addPreviousJourney(userId, body.journey)
        return NextResponse.json({ previousJourneys })
      }
      default:
        return NextResponse.json({ error: 'Unsupported trip operation' }, { status: 400 })
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update trips'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
