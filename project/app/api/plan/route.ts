import { NextRequest, NextResponse } from 'next/server'
import {
  applySafeDefaults,
  DEFAULT_FILTERS,
  EMPTY_TRIP,
  FiltersState,
  generateRoutes,
  parseQuery,
  TripState,
} from '@/lib/rail-engine'
import { clampNumericBounds, validateAction } from '@/lib/security'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    let action
    try {
      action = validateAction(body?.action ?? 'SEARCH_ROUTES')
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'Disallowed action', routes: [] },
        { status: 403 },
      )
    }

    const query = typeof body?.query === 'string' ? body.query : ''
    const incomingFilters = (body?.filters ?? {}) as Partial<FiltersState> & Partial<TripState>
    const incomingTrip = (body?.trip ?? {}) as Partial<TripState>

    const parsed = query
      ? parseQuery(query)
      : { trip: EMPTY_TRIP, filters: {} as Partial<FiltersState>, confirmed: {} }

    const rawPax = incomingTrip.passengerCount ?? incomingFilters.passengerCount ?? parsed.trip.passengerCount ?? 1
    const bounded = clampNumericBounds({
      budget: incomingFilters.budget ?? parsed.filters.budget,
      minBuffer: incomingFilters.minBuffer ?? parsed.filters.minBuffer,
      passengerCount: rawPax,
    })

    let trip: TripState = {
      origin: incomingTrip.origin ?? incomingFilters.origin ?? parsed.trip.origin,
      destination: incomingTrip.destination ?? incomingFilters.destination ?? parsed.trip.destination,
      via: incomingTrip.via ?? incomingFilters.via ?? parsed.trip.via ?? null,
      date: incomingTrip.date ?? incomingFilters.date ?? parsed.trip.date ?? null,
      passengerCount: bounded.passengerCount ?? 1,
    }

    let filters: FiltersState = {
      ...DEFAULT_FILTERS,
      ...parsed.filters,
      ...incomingFilters,
      ...(bounded.budget !== undefined ? { budget: bounded.budget } : {}),
      ...(bounded.minBuffer !== undefined ? { minBuffer: bounded.minBuffer } : {}),
    }

    if (action === 'SKIP_FOLLOWUP') {
      const defaulted = applySafeDefaults(trip, filters)
      trip = defaulted.trip
      filters = defaulted.filters
    } else if (action === 'RESET_FILTERS') {
      filters = { ...DEFAULT_FILTERS, sort: filters.sort }
    }

    if (!trip.origin || !trip.destination) {
      return NextResponse.json(
        { error: 'Both origin and destination stations are required.', routes: [], trip, filters },
        { status: 400 },
      )
    }

    const routes = generateRoutes({
      origin: trip.origin,
      destination: trip.destination,
      via: trip.via,
      date: trip.date,
      passengerCount: trip.passengerCount ?? 1,
    })

    return NextResponse.json({
      routes,
      trip,
      filters,
      action,
      source: 'api',
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to plan routes'
    return NextResponse.json({ error: message, routes: [] }, { status: 500 })
  }
}
