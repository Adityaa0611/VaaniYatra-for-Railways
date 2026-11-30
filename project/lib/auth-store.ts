import crypto from 'crypto'
import fs from 'fs/promises'
import path from 'path'
import { RouteOption } from './rail-engine'

export interface HistoryItem {
  id: string
  query: string
  origin: string
  destination: string
  date: string
  travelClass: string
  passengerCount: number
  budget: number
  createdAt: string
}

export interface PlannedTrainItem {
  id: string
  savedAt: string
  journeyDate: string
  origin: string
  destination: string
  route: RouteOption
  notes?: string
}

export interface PreviousJourneyItem {
  id: string
  completedAt: string
  journeyDate: string
  origin: string
  destination: string
  trainNo: string
  trainName: string
  travelClass: string
  fare: number
  passengerCount: number
  halts: number
  duration: number
}

export interface UserRecord {
  id: string
  name: string
  email: string
  salt: string
  passwordHash: string
  createdAt: string
  history: HistoryItem[]
  plannedTrains: PlannedTrainItem[]
  previousJourneys: PreviousJourneyItem[]
}

export type PublicUser = Omit<UserRecord, 'salt' | 'passwordHash'>

interface DatabaseShape {
  users: UserRecord[]
}

const DATA_DIR = path.join(process.cwd(), '.data')
const DB_PATH = path.join(DATA_DIR, 'db.json')
const SESSION_SECRET = process.env.SESSION_SECRET || 'vani-yatra-local-dev-secret-key-2026'
export const SESSION_COOKIE = 'vani_session'

function hashPassword(password: string, salt?: string) {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex')
  return { salt: usedSalt, passwordHash: derived }
}

function verifyPassword(password: string, salt: string, expectedHash: string) {
  const { passwordHash } = hashPassword(password, salt)
  const a = Buffer.from(passwordHash, 'hex')
  const b = Buffer.from(expectedHash, 'hex')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

function createSeedDatabase(): DatabaseShape {
  const { salt, passwordHash } = hashPassword('Demo@1234')
  const demoUser: UserRecord = {
    id: 'usr_demo_001',
    name: 'Aarav Sharma',
    email: 'demo@vaniyatra.in',
    salt,
    passwordHash,
    createdAt: '2026-11-20T09:30:00.000Z',
    history: [
      {
        id: 'hist_1',
        query: 'Bengaluru to New Delhi tomorrow in 3A under ₹2500, halt at Secunderabad',
        origin: 'SBC',
        destination: 'NDLS',
        date: 'tomorrow',
        travelClass: '3A',
        passengerCount: 1,
        budget: 2500,
        createdAt: '2026-11-29T14:20:00.000Z',
      },
      {
        id: 'hist_2',
        query: 'Chennai to Mumbai direct in SL under ₹1200',
        origin: 'MAS',
        destination: 'CSMT',
        date: '2026-12-03',
        travelClass: 'SL',
        passengerCount: 2,
        budget: 1800,
        createdAt: '2026-11-28T11:05:00.000Z',
      },
    ],
    plannedTrains: [
      {
        id: 'plan_1',
        savedAt: '2026-11-29T14:25:00.000Z',
        journeyDate: '2026-12-04',
        origin: 'SBC',
        destination: 'NDLS',
        notes: 'Secunderabad 2.5h safe connection',
        route: {
          id: 'halt1-safe-3A',
          halts: 1,
          travelClass: '3A',
          farePerPerson: 2295,
          fare: 2295,
          passengerCount: 1,
          dep: 370,
          arr: 2560,
          effectiveArr: 2570,
          arrivalDelay: 10,
          duration: 2200,
          minBuffer: 140,
          via: ['SC'],
          minSeats: 16,
          buffers: [
            {
              station: 'SC',
              stationName: 'Secunderabad Jn',
              scheduled: 150,
              mins: 140,
              incomingDelay: 10,
            },
          ],
          legs: [
            {
              trainNo: '12785',
              trainName: 'Bengaluru–Secunderabad SF Express',
              from: 'SBC',
              to: 'SC',
              fromName: 'KSR Bengaluru',
              toName: 'Secunderabad Jn',
              dep: 370,
              arr: 1000,
              delay: 10,
              km: 630,
              seatsAvailable: 22,
            },
            {
              trainNo: '12723',
              trainName: 'Telangana Express',
              from: 'SC',
              to: 'NDLS',
              fromName: 'Secunderabad Jn',
              toName: 'New Delhi',
              dep: 1150,
              arr: 2560,
              delay: 10,
              km: 1665,
              seatsAvailable: 16,
            },
          ],
        },
      },
    ],
    previousJourneys: [
      {
        id: 'prev_1',
        completedAt: '2026-11-18T18:10:00.000Z',
        journeyDate: '2026-11-17',
        origin: 'SBC',
        destination: 'HYB',
        trainNo: '12785',
        trainName: 'Kacheguda / Bengaluru SF Express',
        travelClass: '3A',
        fare: 1940,
        passengerCount: 2,
        halts: 0,
        duration: 650,
      },
      {
        id: 'prev_2',
        completedAt: '2026-11-05T07:45:00.000Z',
        journeyDate: '2026-11-04',
        origin: 'PUNE',
        destination: 'CSMT',
        trainNo: '12124',
        trainName: 'Deccan Queen SF Express',
        travelClass: 'CC',
        fare: 425,
        passengerCount: 1,
        halts: 0,
        duration: 205,
      },
    ],
  }
  return { users: [demoUser] }
}

async function readDb(): Promise<DatabaseShape> {
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8')
    const parsed = JSON.parse(raw) as DatabaseShape
    if (Array.isArray(parsed?.users)) return parsed
  } catch {
    // initialize if missing or corrupt
  }
  const seed = createSeedDatabase()
  await writeDb(seed)
  return seed
}

async function writeDb(db: DatabaseShape): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), 'utf8')
}

export function toPublicUser(u: UserRecord): PublicUser {
  const { salt: _s, passwordHash: _p, ...pub } = u
  return pub
}

export function signSessionToken(userId: string): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7
  const payload = Buffer.from(JSON.stringify({ userId, exp })).toString('base64url')
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { userId: string; exp: number }
    if (!decoded?.userId || decoded.exp < Date.now()) return null
    return decoded.userId
  } catch {
    return null
  }
}

export async function getUserById(userId: string): Promise<PublicUser | null> {
  const db = await readDb()
  const found = db.users.find((u) => u.id === userId)
  return found ? toPublicUser(found) : null
}

export async function registerUser(name: string, email: string, password: string): Promise<PublicUser> {
  const cleanEmail = email.trim().toLowerCase()
  const cleanName = name.trim()
  if (!cleanName || cleanName.length < 2) throw new Error('Please enter your full name.')
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Please enter a valid email address.')
  if (!password || password.length < 6) throw new Error('Password must be at least 6 characters.')

  const db = await readDb()
  if (db.users.some((u) => u.email === cleanEmail)) {
    throw new Error('An account with this email already exists. Please sign in.')
  }

  const { salt, passwordHash } = hashPassword(password)
  const user: UserRecord = {
    id: `usr_${crypto.randomUUID().slice(0, 12)}`,
    name: cleanName,
    email: cleanEmail,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
    history: [],
    plannedTrains: [],
    previousJourneys: [],
  }
  db.users.push(user)
  await writeDb(db)
  return toPublicUser(user)
}

export async function loginUser(email: string, password: string): Promise<PublicUser> {
  const cleanEmail = email.trim().toLowerCase()
  const db = await readDb()
  const user = db.users.find((u) => u.email === cleanEmail)
  if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
    throw new Error('Invalid email or password.')
  }
  return toPublicUser(user)
}

export async function addHistoryEntry(userId: string, entry: Omit<HistoryItem, 'id' | 'createdAt'>): Promise<HistoryItem[]> {
  const db = await readDb()
  const user = db.users.find((u) => u.id === userId)
  if (!user) throw new Error('User not found')
  const item: HistoryItem = {
    ...entry,
    id: `hist_${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  }
  user.history = [item, ...user.history].slice(0, 30)
  await writeDb(db)
  return user.history
}

export async function deleteHistoryEntry(userId: string, id: string): Promise<HistoryItem[]> {
  const db = await readDb()
  const user = db.users.find((u) => u.id === userId)
  if (!user) throw new Error('User not found')
  user.history = user.history.filter((h) => h.id !== id)
  await writeDb(db)
  return user.history
}

export async function savePlannedTrain(
  userId: string,
  payload: { origin: string; destination: string; journeyDate: string; route: RouteOption; notes?: string },
): Promise<PlannedTrainItem[]> {
  const db = await readDb()
  const user = db.users.find((u) => u.id === userId)
  if (!user) throw new Error('User not found')
  const item: PlannedTrainItem = {
    id: `plan_${crypto.randomUUID().slice(0, 8)}`,
    savedAt: new Date().toISOString(),
    origin: payload.origin,
    destination: payload.destination,
    journeyDate: payload.journeyDate || 'tomorrow',
    route: payload.route,
    notes: payload.notes,
  }
  user.plannedTrains = [item, ...user.plannedTrains].slice(0, 25)
  await writeDb(db)
  return user.plannedTrains
}

export async function deletePlannedTrain(userId: string, id: string): Promise<PlannedTrainItem[]> {
  const db = await readDb()
  const user = db.users.find((u) => u.id === userId)
  if (!user) throw new Error('User not found')
  user.plannedTrains = user.plannedTrains.filter((p) => p.id !== id)
  await writeDb(db)
  return user.plannedTrains
}

export async function completePlannedTrain(
  userId: string,
  planId: string,
): Promise<{ plannedTrains: PlannedTrainItem[]; previousJourneys: PreviousJourneyItem[] }> {
  const db = await readDb()
  const user = db.users.find((u) => u.id === userId)
  if (!user) throw new Error('User not found')
  const plan = user.plannedTrains.find((p) => p.id === planId)
  if (plan) {
    user.plannedTrains = user.plannedTrains.filter((p) => p.id !== planId)
    const prev: PreviousJourneyItem = {
      id: `prev_${crypto.randomUUID().slice(0, 8)}`,
      completedAt: new Date().toISOString(),
      journeyDate: plan.journeyDate,
      origin: plan.origin,
      destination: plan.destination,
      trainNo: plan.route.legs.map((l) => l.trainNo).join(' + '),
      trainName: plan.route.legs.map((l) => l.trainName).join(' → '),
      travelClass: plan.route.travelClass,
      fare: plan.route.fare,
      passengerCount: plan.route.passengerCount,
      halts: plan.route.halts,
      duration: plan.route.duration,
    }
    user.previousJourneys = [prev, ...user.previousJourneys].slice(0, 30)
    await writeDb(db)
  }
  return { plannedTrains: user.plannedTrains, previousJourneys: user.previousJourneys }
}

export async function addPreviousJourney(
  userId: string,
  payload: Omit<PreviousJourneyItem, 'id' | 'completedAt'>,
): Promise<PreviousJourneyItem[]> {
  const db = await readDb()
  const user = db.users.find((u) => u.id === userId)
  if (!user) throw new Error('User not found')
  const item: PreviousJourneyItem = {
    ...payload,
    id: `prev_${crypto.randomUUID().slice(0, 8)}`,
    completedAt: new Date().toISOString(),
  }
  user.previousJourneys = [item, ...user.previousJourneys].slice(0, 30)
  await writeDb(db)
  return user.previousJourneys
}
