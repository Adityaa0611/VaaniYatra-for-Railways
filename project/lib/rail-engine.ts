import { QUICK_SLOT_QUESTIONS } from './indian-languages'
import { AllowedAction, clampNumericBounds, sanitizeUntrustedText } from './security'

export type Language = string
export type TravelClass = 'ALL' | 'SL' | '3A' | '2A' | '1A' | 'CC' | '2S'
export type ConcreteTravelClass = Exclude<TravelClass, 'ALL'>
export type HaltsOption = 'direct' | '1' | '2' | '3'
export type TravelWindow = 'any' | 'morning' | 'afternoon' | 'evening' | 'night'
export type SortOption = 'recommended' | 'fare' | 'duration' | 'buffer'
export type RequiredSlot = 'origin' | 'destination' | 'date' | 'travelClass' | 'passengerCount'

export interface StationInfo {
  name: string
  city: string
  metro?: string
  lat: number
  lng: number
  aliases: string[]
}

export interface LowConfidenceConfirmation {
  field: 'origin' | 'destination' | 'via'
  heard: string
  candidateCode: string
  candidateName: string
  confidence: number
}

export interface TripState {
  origin: string | null
  destination: string | null
  via: string | null
  date: string | null
  passengerCount: number | null
}

export interface FiltersState {
  budget: number
  travelClass: TravelClass
  halts: HaltsOption
  minBuffer: number
  travelWindow: TravelWindow
  sort: SortOption
}

export interface ConfirmedSlots {
  travelClass?: boolean
}

export interface SecurityFlags {
  injectionDetected: boolean
  piiRedacted: boolean
  bookingBlocked: boolean
}

export interface Leg {
  trainNo: string
  trainName: string
  from: string
  to: string
  fromName: string
  toName: string
  dep: number
  arr: number
  delay: number
  km: number
  seatsAvailable: number
}

export interface JunctionBuffer {
  station: string
  stationName: string
  scheduled: number
  mins: number
  incomingDelay: number
}

export interface RouteOption {
  id: string
  legs: Leg[]
  halts: number
  travelClass: ConcreteTravelClass
  farePerPerson: number
  fare: number
  passengerCount: number
  dep: number
  arr: number
  effectiveArr: number
  arrivalDelay: number
  duration: number
  buffers: JunctionBuffer[]
  minBuffer: number
  via: string[]
  minSeats: number
}

export const DEFAULT_FILTERS: FiltersState = {
  budget: 5000,
  travelClass: 'ALL',
  halts: '3',
  minBuffer: 90,
  travelWindow: 'any',
  sort: 'recommended',
}

export const EMPTY_TRIP: TripState = {
  origin: null,
  destination: null,
  via: null,
  date: null,
  passengerCount: null,
}

export const REQUIRED_SLOTS: RequiredSlot[] = [
  'origin',
  'destination',
  'date',
  'travelClass',
  'passengerCount',
]

export const SAMPLE_QUERIES: Record<string, string[]> = {
  'en-IN': [
    'Bengaluru to New Delhi tomorrow under two thousand, halt at Secunderabad with at least a two-hour buffer',
    'Bangalore se Hyderabad kal 3AC under do hazaar',
    'Chennai to Mumbai direct in 3A under ₹2500 today',
  ],
  'hi-IN': [
    'बेंगलुरु से नई दिल्ली कल स्लीपर में 2 यात्रियों के लिए 2500 रुपये से कम, सिकंदराबाद पर 2 घंटे रुककर',
    'बेंगलुरु से हैदराबाद कल थर्ड एसी दो हज़ार से कम',
    'चेन्नई से मुंबई सीधी ट्रेन थर्ड एसी आज',
  ],
}

export const STATIONS: Record<string, StationInfo> = {
  SBC: {
    name: 'KSR Bengaluru',
    city: 'Bengaluru',
    lat: 12.978,
    lng: 77.569,
    aliases: [
      'ksr bengaluru', 'bengaluru', 'bangalore', 'bengalore', 'blr', 'sbc',
      'बेंगलुरु', 'बेंगलुरू', 'बैंगलोर', 'बंगलौर', 'बेंगलूरु',
      'ಬೆಂಗಳೂರು', 'பெங்களூரு', 'బెంగళూరు', 'বেঙ্গালুরু', 'ബെംഗളൂരു', 'બેંગલુરુ', 'بنگلور',
    ],
  },
  SC: {
    name: 'Secunderabad Jn',
    city: 'Secunderabad',
    metro: 'HYD',
    lat: 17.434,
    lng: 78.501,
    aliases: [
      'secunderabad', 'sikandrabad', 'sikandarabad', 'secundrabad', 'sc',
      'सिकंदराबाद', 'सिकन्दराबाद', 'సికింద్రాబాద్', 'செகந்திராபாத்', 'سکندرآباد',
    ],
  },
  HYB: {
    name: 'Hyderabad Deccan',
    city: 'Hyderabad',
    metro: 'HYD',
    lat: 17.392,
    lng: 78.467,
    aliases: [
      'hyderabad', 'hyd', 'hyb', 'haidarabad', 'हैदराबाद',
      'హైదరాబాద్', 'ஹைதராபாத்', 'ಹೈದರಾಬಾದ್', 'حیدرآباد', 'হায়দ্রাবাদ',
    ],
  },
  NDLS: {
    name: 'New Delhi',
    city: 'New Delhi',
    lat: 28.642,
    lng: 77.219,
    aliases: [
      'new delhi', 'delhi', 'dilli', 'ndls', 'del', 'नई दिल्ली', 'दिल्ली',
      'புது தில்லி', 'டெல்லி', 'న్యూఢిల్లీ', 'ఢిల్లీ', 'ನವದೆಹಲಿ', 'নয়াদিল্লি', 'دہلی', 'ਨਵੀਂ ਦਿੱਲੀ', 'દિલ્હી',
    ],
  },
  MAS: {
    name: 'Chennai Central',
    city: 'Chennai',
    lat: 13.082,
    lng: 80.275,
    aliases: [
      'chennai', 'madras', 'mas', 'maa', 'चेन्नई', 'चेन्नै',
      'சென்னை', 'చెన్నై', 'ಚೆನ್ನೈ', 'ചെന്നൈ', 'চেন্নাই', 'چنئی',
    ],
  },
  CSMT: {
    name: 'Mumbai CSMT',
    city: 'Mumbai',
    lat: 18.94,
    lng: 72.835,
    aliases: [
      'mumbai', 'bombay', 'csmt', 'bom', 'मुंबई', 'मुम्बई',
      'மும்பை', 'ముంబై', 'ಮುಂಬೈ', 'മുംബൈ', 'মুম্বাই', 'મુંબઈ', 'ممبئی',
    ],
  },
  HWH: {
    name: 'Howrah Jn',
    city: 'Kolkata',
    lat: 22.583,
    lng: 88.342,
    aliases: [
      'kolkata', 'calcutta', 'howrah', 'hwh', 'ccu', 'कोलकाता', 'हावड़ा',
      'কলকাতা', 'হাওড়া', 'கொல்கத்தா', 'కోల్‌కతా', 'ಕೋಲ್ಕತ್ತಾ', 'کولکاتا', 'କୋଲକାତା',
    ],
  },
  NGP: {
    name: 'Nagpur Jn',
    city: 'Nagpur',
    lat: 21.152,
    lng: 79.088,
    aliases: ['nagpur', 'ngp', 'नागपुर'],
  },
  BPL: {
    name: 'Bhopal Jn',
    city: 'Bhopal',
    lat: 23.268,
    lng: 77.413,
    aliases: ['bhopal', 'bpl', 'भोपाल'],
  },
  PUNE: {
    name: 'Pune Jn',
    city: 'Pune',
    lat: 18.528,
    lng: 73.874,
    aliases: ['pune', 'poona', 'पुणे'],
  },
  ADI: {
    name: 'Ahmedabad Jn',
    city: 'Ahmedabad',
    lat: 23.025,
    lng: 72.601,
    aliases: ['ahmedabad', 'ahmadabad', 'adi', 'अहमदाबाद'],
  },
  JP: {
    name: 'Jaipur Jn',
    city: 'Jaipur',
    lat: 26.92,
    lng: 75.788,
    aliases: ['jaipur', 'jp', 'जयपुर'],
  },
  LKO: {
    name: 'Lucknow Charbagh',
    city: 'Lucknow',
    lat: 26.832,
    lng: 80.923,
    aliases: ['lucknow', 'lko', 'लखनऊ'],
  },
  BZA: {
    name: 'Vijayawada Jn',
    city: 'Vijayawada',
    lat: 16.518,
    lng: 80.62,
    aliases: ['vijayawada', 'bza', 'विजयवाड़ा'],
  },
  ERS: {
    name: 'Ernakulam Jn',
    city: 'Kochi',
    lat: 9.969,
    lng: 76.29,
    aliases: ['ernakulam', 'kochi', 'cochin', 'ers', 'कोच्चि', 'एर्नाकुलम'],
  },
  GTL: {
    name: 'Guntakal Jn',
    city: 'Guntakal',
    lat: 15.17,
    lng: 77.37,
    aliases: ['guntakal', 'gtl', 'गुंटकल'],
  },
  KZJ: {
    name: 'Kazipet Jn',
    city: 'Kazipet',
    lat: 17.97,
    lng: 79.5,
    aliases: ['kazipet', 'kzj', 'काजीपेट'],
  },
  ET: {
    name: 'Itarsi Jn',
    city: 'Itarsi',
    lat: 22.61,
    lng: 77.76,
    aliases: ['itarsi', 'et', 'इटारसी'],
  },
  JHS: {
    name: 'VGL Jhansi Jn',
    city: 'Jhansi',
    lat: 25.45,
    lng: 78.57,
    aliases: ['jhansi', 'jhs', 'झांसी'],
  },
  AGC: {
    name: 'Agra Cantt',
    city: 'Agra',
    lat: 27.16,
    lng: 78.0,
    aliases: ['agra', 'agc', 'आगरा'],
  },
}

const LATIN = /^[a-z0-9 .]+$/i
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const STOPWORDS = new Set([
  'to', 'from', 'se', 'tak', 'ko', 'in', 'at', 'via', 'halt', 'under', 'below',
  'budget', 'train', 'trains', 'direct', 'sleeper', 'tomorrow', 'today', 'kal',
  'aaj', 'rupees', 'hazaar', 'hazar', 'sau', 'buffer', 'hour', 'hours', 'ghante',
  'with', 'least', 'atleast', 'want', 'travel', 'going', 'passenger', 'passengers',
  'people', 'for', 'and', 'or', 'the', 'my', 'please', 'book', 'search', 'find',
  'morning', 'evening', 'afternoon', 'night', 'overnight', 'thousand',
])

interface StationMention {
  code: string
  index: number
  length: number
  heard: string
  confidence: number
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (a.length < b.length) return levenshtein(b, a)
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const temp = prev[j]
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + cost)
      diag = temp
    }
  }
  return prev[b.length]
}

function findStationMentions(text: string): StationMention[] {
  const mentions: StationMention[] = []
  for (const [code, station] of Object.entries(STATIONS)) {
    let best: StationMention | null = null
    for (const alias of station.aliases) {
      let index = -1
      if (LATIN.test(alias)) {
        const match = new RegExp(`(^|[^a-z])${escapeRegExp(alias)}(?![a-z])`, 'i').exec(text)
        if (match) index = match.index + match[1].length
      } else {
        index = text.indexOf(alias)
      }
      if (index >= 0 && (!best || index < best.index || (index === best.index && alias.length > best.length))) {
        best = {
          code,
          index,
          length: alias.length,
          heard: text.slice(index, index + alias.length),
          confidence: 1.0,
        }
      }
    }
    if (best) mentions.push(best)
  }

  // Fuzzy fallback for misheard/accented Latin station tokens
  const covered = mentions.map((m) => [m.index, m.index + m.length] as const)
  const tokenRegex = /\b[a-zA-Z]{5,15}\b/g
  let tokMatch: RegExpExecArray | null
  while ((tokMatch = tokenRegex.exec(text)) !== null) {
    const token = tokMatch[0]
    const low = token.toLowerCase()
    if (STOPWORDS.has(low)) continue
    const start = tokMatch.index
    const end = start + token.length
    if (covered.some(([cs, ce]) => !(end <= cs || start >= ce))) continue

    let bestFuzzy: StationMention | null = null
    for (const [code, station] of Object.entries(STATIONS)) {
      for (const alias of station.aliases) {
        if (alias.length < 5 || alias.includes(' ') || !/^[a-z]+$/.test(alias)) continue
        const dist = levenshtein(low, alias)
        const sim = 1 - dist / Math.max(low.length, alias.length)
        if (dist <= 2 && sim >= 0.72) {
          if (!bestFuzzy || sim > bestFuzzy.confidence) {
            bestFuzzy = {
              code,
              index: start,
              length: token.length,
              heard: token,
              confidence: Math.round(sim * 100) / 100,
            }
          }
        }
      }
    }
    if (bestFuzzy) mentions.push(bestFuzzy)
  }

  return mentions.sort((a, b) => a.index - b.index)
}

const HALT_BEFORE = /(halt|halting|stop|stopping|via|break|layover|change|connect|transfer)\w*\s*(at|in|over|from)?\s*$/i
const HALT_AFTER = /^[^,।]{0,14}(रुक|हॉल्ट|ब्रेक|होकर|ठहर)/
const FROM_BEFORE = /(from|depart(?:ing)?|origin|start(?:ing)?|leaving)\s*$/i
const TO_BEFORE = /(to|towards|dest(?:ination)?|going(?:\s+to)?|reach(?:ing)?|for)\s*$/i
const FROM_AFTER = /^\s*(?:से|se)\b/i
const TO_AFTER = /^\s*(?:तक|को|जाना|tak|ko)\b/i

const HINGLISH_BUDGET_PHRASES: Array<[RegExp, number]> = [
  [/\b(?:ek|one)\s*(?:hazaar|hazar|thousand)\b|एक\s*हज़ार/i, 1000],
  [/\b(?:dedh|deed|1\.5)\s*(?:hazaar|hazar|thousand)\b|डेढ़\s*हज़ार/i, 1500],
  [/\b(?:pandra|pandrah)\s*sau\b|पंद्रह\s*सौ/i, 1500],
  [/\b(?:do|two)\s*(?:hazaar|hazar|thousand)\b|दो\s*हज़ार/i, 2000],
  [/\b(?:dhai|2\.5)\s*(?:hazaar|hazar|thousand)\b|ढाई\s*हज़ार/i, 2500],
  [/\b(?:teen|three)\s*(?:hazaar|hazar|thousand)\b|तीन\s*हज़ार/i, 3000],
  [/\b(?:char|chaar|four)\s*(?:hazaar|hazar|thousand)\b|चार\s*हज़ार/i, 4000],
  [/\b(?:paanch|panch|five)\s*(?:hazaar|hazar|thousand)\b|पांच\s*हज़ार/i, 5000],
]

const HINGLISH_BUFFER_PHRASES: Array<[RegExp, number]> = [
  [/\b(?:aadha|half)\s*(?:ghant[ae]|hour)s?\b|आधा\s*घंटा/i, 30],
  [/\b(?:ek|one)\s*(?:ghant[ae]|hour)s?\b|एक\s*घंटा/i, 60],
  [/\b(?:dedh|1\.5)\s*(?:ghant[ae]|hour)s?\b|डेढ़\s*घंटे/i, 90],
  [/\b(?:do|two)\s*(?:ghant[ae]|hour)s?\b|दो\s*घंटे/i, 120],
  [/\b(?:teen|three)\s*(?:ghant[ae]|hour)s?\b|तीन\s*घंटे/i, 180],
]

function parseDurationMins(text: string): number | null {
  const match = /(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|ghant[ae]|घंटे|घंटा|mins?|minutes?|m|मिनट)(?![a-z])/i.exec(text)
  if (match) {
    const value = parseFloat(match[1])
    const unit = match[2].toLowerCase()
    const isHours = /^(h|hr|hrs|hour|hours|ghant[ae]|घंटे|घंटा)$/.test(unit)
    if (isHours && value > 10) return null
    return Math.round(isHours ? value * 60 : value)
  }
  for (const [pat, mins] of HINGLISH_BUFFER_PHRASES) {
    if (pat.test(text)) return mins
  }
  return null
}

const WORD_NUMBERS: Record<string, number> = {
  one: 1, single: 1, solo: 1, alone: 1, ek: 1, एक: 1,
  two: 2, couple: 2, do: 2, दो: 2,
  three: 3, teen: 3, तीन: 3,
  four: 4, char: 4, चार: 4,
  five: 5, panch: 5, पांच: 5, पाँच: 5,
  six: 6, chhah: 6, छह: 6,
}

function parsePassengerCount(text: string, expectedSlot?: RequiredSlot | null): number | null {
  const explicit =
    /(?:for|with|passengers?|people|persons|adults?|tickets?|seats?|travellers?|travelers?|यात्री|यात्रियों|लोग|सदस्य)\s*(?:of|:|-)?\s*(\d+)/i.exec(text) ||
    /(\d+)\s*(?:passengers?|people|persons|adults?|tickets?|seats?|travellers?|travelers?|pax|यात्री|यात्रियों|लोग)/i.exec(text)
  if (explicit) {
    const n = parseInt(explicit[1], 10)
    if (n >= 1 && n <= 6) return n
  }

  for (const [word, val] of Object.entries(WORD_NUMBERS)) {
    const pattern = LATIN.test(word)
      ? new RegExp(`\\b${word}\\b\\s+(?:passenger|passengers|people|person|adult|adults|ticket|tickets|seat|seats|log|traveller|traveler)`, 'i')
      : new RegExp(word)
    if (pattern.test(text)) return val
    if (['solo', 'alone'].includes(word) && new RegExp(`\\b${word}\\b`, 'i').test(text)) return 1
  }

  if (expectedSlot === 'passengerCount') {
    const bare = /^\s*(\d+)\s*$/.exec(text.trim())
    if (bare) {
      const n = parseInt(bare[1], 10)
      if (n >= 1 && n <= 6) return n
    }
  }
  return null
}

function parseDateSlot(text: string): string | null {
  const lower = text.toLowerCase()
  if (/\b(day after tomorrow|overmorrow)\b|परसों/i.test(lower)) return 'day after tomorrow'
  if (/\btomorrow\b|\btmrw\b|\bkal\b|कल/i.test(lower)) return 'tomorrow'
  if (/\btoday\b|\btonight\b|\baaj\b|आज/i.test(lower)) return 'today'
  if (/\bthis weekend\b|\bweekend\b|सप्ताहांत/i.test(lower)) return 'this weekend'
  if (/\bnext week\b|अगले हफ्ते/i.test(lower)) return 'next week'

  const iso = /\b(20\d{2}-\d{2}-\d{2})\b/.exec(text)
  if (iso) return iso[1]

  const dmy = /\b(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?)\b/.exec(text)
  if (dmy) return dmy[1]

  const named = /\b(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2})\b/i.exec(text)
  if (named) return named[1]

  const weekday = /\b(?:on\s+|next\s+|this\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.exec(text)
  if (weekday) return weekday[1]

  return null
}

export interface ParsedTurn {
  trip: TripState
  filters: Partial<FiltersState>
  confirmed: ConfirmedSlots
  lowConfidenceConfirmations: LowConfidenceConfirmation[]
  securityFlags: SecurityFlags
  cleanedText: string
}

export function parseQuery(
  raw: string,
  baseTrip: TripState = EMPTY_TRIP,
  expectedSlot: RequiredSlot | null = null,
): ParsedTurn {
  const sanitized = sanitizeUntrustedText(raw)
  const text = sanitized.cleanedText
  const lower = text.toLowerCase()
  const trip: TripState = { ...baseTrip }
  const filters: Partial<FiltersState> = {}
  const confirmed: ConfirmedSlots = {}
  const lowConfidenceConfirmations: LowConfidenceConfirmation[] = []
  const securityFlags: SecurityFlags = {
    injectionDetected: sanitized.injectionDetected,
    piiRedacted: sanitized.piiRedacted,
    bookingBlocked: sanitized.bookingBlocked,
  }

  if (!text) {
    return { trip, filters, confirmed, lowConfidenceConfirmations, securityFlags, cleanedText: '' }
  }

  const mentions = findStationMentions(text)
  const unassigned: StationMention[] = []

  const maybeAddConf = (field: 'origin' | 'destination' | 'via', m: StationMention) => {
    if (m.confidence < 0.9) {
      lowConfidenceConfirmations.push({
        field,
        heard: m.heard,
        candidateCode: m.code,
        candidateName: STATIONS[m.code].name,
        confidence: m.confidence,
      })
    }
  }

  for (const m of mentions) {
    const before = text.slice(Math.max(0, m.index - 28), m.index)
    const after = text.slice(m.index + m.length, m.index + m.length + 22)

    const isHalt =
      HALT_BEFORE.test(before) ||
      (HALT_AFTER.test(after) && (unassigned.length >= 1 || Boolean(trip.origin)) && !/(तक|to)/i.test(after.slice(0, 4)))

    if (isHalt) {
      trip.via = m.code
      maybeAddConf('via', m)
      continue
    }

    if (FROM_BEFORE.test(before) || FROM_AFTER.test(after)) {
      trip.origin = m.code
      maybeAddConf('origin', m)
    } else if (TO_BEFORE.test(before) || TO_AFTER.test(after)) {
      trip.destination = m.code
      maybeAddConf('destination', m)
    } else {
      unassigned.push(m)
    }
  }

  if (unassigned.length >= 2) {
    trip.origin = unassigned[0].code
    trip.destination = unassigned[1].code
    maybeAddConf('origin', unassigned[0])
    maybeAddConf('destination', unassigned[1])
  } else if (unassigned.length === 1) {
    const m0 = unassigned[0]
    if (expectedSlot === 'origin') {
      trip.origin = m0.code
      maybeAddConf('origin', m0)
    } else if (expectedSlot === 'destination') {
      trip.destination = m0.code
      maybeAddConf('destination', m0)
    } else if (!trip.origin) {
      trip.origin = m0.code
      maybeAddConf('origin', m0)
    } else if (!trip.destination && m0.code !== trip.origin) {
      trip.destination = m0.code
      maybeAddConf('destination', m0)
    }
  }

  let parsedBudget: number | undefined
  const budgetMatch =
    /(?:₹|rs\.?|inr|under|below|within|budget|upto|up to|less than|max)\s*₹?\s*(\d[\d,]{2,})/i.exec(text) ||
    /(\d[\d,]{2,})\s*(?:rupees|rs|₹|रुपये|रुपए|रु)/i.exec(text)
  if (budgetMatch) {
    const value = parseInt(budgetMatch[1].replace(/,/g, ''), 10)
    if (value >= 100) parsedBudget = value
  } else {
    for (const [pat, val] of HINGLISH_BUDGET_PHRASES) {
      if (pat.test(text)) {
        parsedBudget = val
        break
      }
    }
  }

  if (/\b(sleeper|sl)\b|स्लीपर/i.test(text)) {
    filters.travelClass = 'SL'
    confirmed.travelClass = true
  } else if (/\b(3a|3ac|3 ac|third ac|three tier|3 tier)\b|थर्ड एसी|3 एसी/i.test(text)) {
    filters.travelClass = '3A'
    confirmed.travelClass = true
  } else if (/\b(2a|2ac|2 ac|second ac|two tier|2 tier)\b|सेकंड एसी|2 एसी/i.test(text)) {
    filters.travelClass = '2A'
    confirmed.travelClass = true
  } else if (/\b(1a|1ac|1 ac|first ac|first class)\b|फर्स्ट एसी/i.test(text)) {
    filters.travelClass = '1A'
    confirmed.travelClass = true
  } else if (/\b(cc|chair car|ac chair)\b|चेयर कार/i.test(text)) {
    filters.travelClass = 'CC'
    confirmed.travelClass = true
  } else if (/\b(2s|second sitting|general)\b|सेकंड सिटिंग/i.test(text)) {
    filters.travelClass = '2S'
    confirmed.travelClass = true
  } else if (/\b(any class|any coach|all class|no preference|anything|koi bhi)\b|कोई भी/i.test(text)) {
    filters.travelClass = 'ALL'
    confirmed.travelClass = true
  }

  if (/\b(direct only|only direct|non-?stop|no halts?)\b|सिर्फ सीधी/i.test(text)) filters.halts = 'direct'
  else if (/\b(one|1|single)[ -]halt\b/i.test(text)) filters.halts = '1'
  else if (/\b(two|2)[ -]halts?\b/i.test(text)) filters.halts = '2'
  else if (/\b(multi|up to 3|3 halts|three halts)\b/i.test(text)) filters.halts = '3'

  const bufferContext = /(buffer|layover|gap|connection|बफर|अंतर|रुककर|रुकना|ठहराव)/i.test(text)
  let parsedBuffer: number | undefined
  if (bufferContext || trip.via) {
    const mins = parseDurationMins(text)
    if (mins !== null && mins >= 15) parsedBuffer = mins
  }

  if (trip.via && filters.halts === 'direct') filters.halts = '1'

  if (/\b(morning|subah)\b|सुबह/i.test(lower)) filters.travelWindow = 'morning'
  else if (/\b(afternoon|dopahar)\b|दोपहर/i.test(lower)) filters.travelWindow = 'afternoon'
  else if (/\b(evening|shaam)\b|शाम/i.test(lower)) filters.travelWindow = 'evening'
  else if (/\b(night|overnight|raat)\b|रात/i.test(lower)) filters.travelWindow = 'night'

  const parsedDate = parseDateSlot(text)
  if (parsedDate) trip.date = parsedDate

  const parsedPax = parsePassengerCount(text, expectedSlot)
  const bounded = clampNumericBounds({
    budget: parsedBudget,
    minBuffer: parsedBuffer,
    passengerCount: parsedPax ?? undefined,
  })
  if (bounded.budget !== undefined) filters.budget = bounded.budget
  if (bounded.minBuffer !== undefined) filters.minBuffer = bounded.minBuffer
  if (bounded.passengerCount !== undefined) trip.passengerCount = bounded.passengerCount

  return { trip, filters, confirmed, lowConfidenceConfirmations, securityFlags, cleanedText: text }
}

export function applySafeDefaults(trip: TripState, filters: FiltersState): {
  trip: TripState
  filters: FiltersState
  confirmed: ConfirmedSlots
} {
  return {
    trip: {
      ...trip,
      date: trip.date || 'tomorrow',
      passengerCount: trip.passengerCount || 1,
    },
    filters: {
      ...filters,
      halts: filters.halts === 'direct' ? '2' : filters.halts,
      minBuffer: filters.minBuffer || 90,
    },
    confirmed: { travelClass: true },
  }
}

export function getMissingSlots(
  trip: TripState,
  filters: FiltersState,
  confirmed: ConfirmedSlots,
): RequiredSlot[] {
  const missing: RequiredSlot[] = []
  if (!trip.origin) missing.push('origin')
  if (!trip.destination) missing.push('destination')
  if (!trip.date) missing.push('date')
  if (!confirmed.travelClass && filters.travelClass === 'ALL') missing.push('travelClass')
  if (!trip.passengerCount) missing.push('passengerCount')
  return missing
}

export function buildFollowUpPrompt(
  missing: RequiredSlot[],
  trip: TripState,
  filters: FiltersState,
  language: Language,
): {
  nextSlot: RequiredSlot | null
  assistantMessage: string
  quickReplies: string[]
} {
  const hi = language === 'hi-IN'
  const nextSlot = missing[0] ?? null
  if (!nextSlot) {
    const o = trip.origin ? STATIONS[trip.origin]?.city ?? trip.origin : ''
    const d = trip.destination ? STATIONS[trip.destination]?.city ?? trip.destination : ''
    const pax = trip.passengerCount ?? 1
    const cls = filters.travelClass === 'ALL' ? (hi ? 'सभी क्लास' : 'any class') : filters.travelClass
    return {
      nextSlot: null,
      assistantMessage: hi
        ? `${o} से ${d} के लिए ${trip.date ?? 'कल'}, ${cls} में ${pax} यात्री — अभी सबसे अच्छे रूट खोज रहा हूँ।`
        : `Got everything! Searching trains from ${o} to ${d} for ${trip.date ?? 'tomorrow'} in ${cls} for ${pax} passenger${pax > 1 ? 's' : ''}.`,
      quickReplies: [],
    }
  }

  const originName = trip.origin ? STATIONS[trip.origin]?.city ?? trip.origin : null
  const destName = trip.destination ? STATIONS[trip.destination]?.city ?? trip.destination : null

  const ackParts: string[] = []
  if (originName && destName) ackParts.push(hi ? `${originName} से ${destName}` : `${originName} to ${destName}`)
  else if (originName) ackParts.push(hi ? `शुरुआत ${originName}` : `from ${originName}`)
  else if (destName) ackParts.push(hi ? `गंतव्य ${destName}` : `to ${destName}`)
  if (trip.date) ackParts.push(trip.date)
  if (filters.travelClass !== 'ALL') ackParts.push(filters.travelClass)
  if (trip.passengerCount) ackParts.push(hi ? `${trip.passengerCount} यात्री` : `${trip.passengerCount} pax`)

  const prefix = ackParts.length ? `${ackParts.join(' · ')}. ` : ''
  const localizedQ = QUICK_SLOT_QUESTIONS[language]?.[nextSlot]
  if (localizedQ && language !== 'en-IN' && language !== 'hi-IN') {
    return {
      nextSlot,
      assistantMessage: `${prefix}${localizedQ}`,
      quickReplies:
        nextSlot === 'date'
          ? ['Today', 'Tomorrow']
          : nextSlot === 'travelClass'
            ? ['SL', '3A', '2A', 'ALL']
            : nextSlot === 'passengerCount'
              ? ['1', '2', '3', '4']
              : [],
    }
  }

  switch (nextSlot) {
    case 'origin':
      return {
        nextSlot,
        assistantMessage: hi
          ? `${prefix}आप किस स्टेशन या शहर से यात्रा शुरू कर रहे हैं?`
          : `${prefix}Which city or station are you travelling from?`,
        quickReplies: hi ? ['बेंगलुरु से', 'चेन्नई से', 'मुंबई से', 'पुणे से'] : ['From Bengaluru', 'From Chennai', 'From Mumbai', 'From Pune'],
      }
    case 'destination':
      return {
        nextSlot,
        assistantMessage: hi
          ? `${prefix}आप कहाँ जाना चाहते हैं?`
          : `${prefix}Where would you like to travel to?`,
        quickReplies: hi ? ['नई दिल्ली', 'हैदराबाद', 'मुंबई', 'कोलकाता'] : ['To New Delhi', 'To Hyderabad', 'To Mumbai', 'To Kolkata'],
      }
    case 'date':
      return {
        nextSlot,
        assistantMessage: hi
          ? `${prefix}आप किस तारीख को यात्रा करना चाहते हैं — आज, कल या कोई विशेष तारीख?`
          : `${prefix}Which date do you want to travel — today, tomorrow, or a specific date?`,
        quickReplies: hi ? ['आज', 'कल', 'परसों'] : ['Today', 'Tomorrow', 'Day after tomorrow'],
      }
    case 'travelClass':
      return {
        nextSlot,
        assistantMessage: hi
          ? `${prefix}आप कौन सा कोच क्लास पसंद करेंगे — स्लीपर, थर्ड एसी, सेकंड एसी, या कोई भी?`
          : `${prefix}Which coach class do you prefer — Sleeper, 3AC, 2AC, or any class?`,
        quickReplies: hi ? ['स्लीपर (SL)', 'थर्ड एसी (3A)', 'सेकंड एसी (2A)', 'कोई भी क्लास'] : ['Sleeper (SL)', 'AC 3-Tier (3A)', 'AC 2-Tier (2A)', 'Any class'],
      }
    case 'passengerCount':
      return {
        nextSlot,
        assistantMessage: hi
          ? `${prefix}कुल कितने यात्री यात्रा कर रहे हैं?`
          : `${prefix}How many passengers are travelling?`,
        quickReplies: hi ? ['1 यात्री', '2 यात्री', '3 यात्री', '4 यात्री'] : ['1 passenger', '2 passengers', '3 passengers', '4 passengers'],
      }
  }
}

/* ------------------------------------------------------------------ */
/* Deterministic route generator                                       */
/* ------------------------------------------------------------------ */

function seeded(seedText: string) {
  let h = 1779033703 ^ seedText.length
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

function railKm(a: string, b: string) {
  const A = STATIONS[a]
  const B = STATIONS[b]
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(B.lat - A.lat)
  const dLng = toRad(B.lng - A.lng)
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(A.lat)) * Math.cos(toRad(B.lat)) * Math.sin(dLng / 2) ** 2
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) * 1.28)
}

const FARE_RATE: Record<ConcreteTravelClass, number> = {
  '2S': 0.28,
  SL: 0.38,
  CC: 0.85,
  '3A': 1.0,
  '2A': 1.45,
  '1A': 2.35,
}
const RESERVATION: Record<ConcreteTravelClass, number> = { '2S': 15, SL: 20, CC: 40, '3A': 40, '2A': 50, '1A': 60 }
const SUPERFAST: Record<ConcreteTravelClass, number> = { '2S': 15, SL: 30, CC: 45, '3A': 45, '2A': 45, '1A': 75 }
const DELAYS = [0, 0, 5, 10, 15, 20, 25, 30, 35, 45]

const KNOWN_DIRECT: Record<
  string,
  Array<{ no: string; name: string; classes: ConcreteTravelClass[]; speed: number; dep: number; premium?: number; seats?: Partial<Record<ConcreteTravelClass, number>> }>
> = {
  'SBC-NDLS': [
    { no: '12627', name: 'Karnataka Express', classes: ['SL', '3A', '2A', '1A'], speed: 54, dep: 19 * 60 + 20, seats: { SL: 18, '3A': 12, '2A': 6, '1A': 2 } },
    { no: '22691', name: 'KSR Bengaluru Rajdhani', classes: ['3A', '2A', '1A'], speed: 70, dep: 20 * 60, premium: 1.3, seats: { '3A': 9, '2A': 4, '1A': 2 } },
  ],
}

const KNOWN_LEGS: Record<string, { no: string; name: string }> = {
  'SBC-SC': { no: '12785', name: 'Bengaluru–Secunderabad SF Express' },
  'SC-NDLS': { no: '12723', name: 'Telangana Express' },
  'SC-NGP': { no: '12721', name: 'Dakshin Express' },
  'NGP-NDLS': { no: '12615', name: 'Grand Trunk Express' },
  'NGP-BPL': { no: '12615', name: 'Grand Trunk Express' },
  'BPL-NDLS': { no: '12155', name: 'Bhopal Express' },
  'SBC-GTL': { no: '16591', name: 'Hampi Express' },
}

function trainNo(rand: () => number) {
  return `1${Math.floor(1000 + rand() * 8999)}`
}

function pickHubs(origin: string, destination: string, via: string | null, count: number): string[] {
  const total = railKm(origin, destination)
  const excluded = new Set([origin, destination])
  const excludedMetros = new Set([STATIONS[origin].metro, STATIONS[destination].metro].filter(Boolean))
  const candidates = Object.keys(STATIONS)
    .filter((code) => !excluded.has(code) && !(STATIONS[code].metro && excludedMetros.has(STATIONS[code].metro)))
    .map((code) => {
      const a = railKm(origin, code)
      const b = railKm(code, destination)
      return { code, detour: (a + b) / total, frac: a / (a + b) }
    })
    .filter((c) => c.detour < 1.2 && c.frac > 0.12 && c.frac < 0.88)

  const targets = Array.from({ length: count }, (_, i) => (i + 1) / (count + 1))
  const chosen: Array<{ code: string; frac: number }> = []
  const viaCandidate =
    via && !excluded.has(via) && STATIONS[via]
      ? { code: via, frac: railKm(origin, via) / (railKm(origin, via) + railKm(via, destination)) }
      : null
  if (viaCandidate) chosen.push(viaCandidate)

  for (const target of targets) {
    if (chosen.length >= count) break
    const options = candidates
      .filter((c) => !chosen.some((h) => h.code === c.code || (STATIONS[h.code].metro && STATIONS[h.code].metro === STATIONS[c.code].metro)))
      .filter((c) => !chosen.some((h) => Math.abs(h.frac - c.frac) < 0.12))
      .sort((x, y) => Math.abs(x.frac - target) - Math.abs(y.frac - target))
    if (options[0]) chosen.push(options[0])
  }
  return chosen.sort((a, b) => a.frac - b.frac).map((c) => c.code)
}

function buildLegs(stops: string[], firstDep: number, buffers: number[], speed: number, rand: () => number): Leg[] {
  const legs: Leg[] = []
  let t = firstDep
  for (let i = 0; i < stops.length - 1; i++) {
    const from = stops[i]
    const to = stops[i + 1]
    const km = railKm(from, to)
    const duration = Math.max(60, Math.round(((km / speed) * 60) / 5) * 5)
    const known = KNOWN_LEGS[`${from}-${to}`]
    const delay = DELAYS[Math.floor(rand() * DELAYS.length)]
    const seatsAvailable = 4 + Math.floor(rand() * 45)
    legs.push({
      trainNo: known?.no ?? trainNo(rand),
      trainName: known?.name ?? `${STATIONS[from].city}–${STATIONS[to].city} ${rand() > 0.5 ? 'SF Express' : 'Express'}`,
      from,
      to,
      fromName: STATIONS[from].name,
      toName: STATIONS[to].name,
      dep: t,
      arr: t + duration,
      delay,
      km,
      seatsAvailable,
    })
    t = t + duration + (buffers[i] ?? 0)
  }
  return legs
}

function finalizeRoute(
  id: string,
  legs: Leg[],
  travelClass: ConcreteTravelClass,
  premium: number,
  rateJitter: number,
  passengerCount: number,
  overrideSeats?: number,
): RouteOption {
  const farePerPerson = legs.reduce((sum, leg) => {
    const raw = leg.km * FARE_RATE[travelClass] * premium * rateJitter + RESERVATION[travelClass] + SUPERFAST[travelClass]
    return sum + Math.round(raw / 5) * 5
  }, 0)
  const buffers: JunctionBuffer[] = legs.slice(0, -1).map((leg, i) => {
    const scheduled = legs[i + 1].dep - leg.arr
    return { station: leg.to, stationName: leg.toName, scheduled, mins: scheduled - leg.delay, incomingDelay: leg.delay }
  })
  const last = legs[legs.length - 1]
  const effectiveArr = last.arr + last.delay
  const minSeats = overrideSeats ?? Math.min(...legs.map((l) => l.seatsAvailable))
  return {
    id: `${id}-${travelClass}`,
    legs,
    halts: legs.length - 1,
    travelClass,
    farePerPerson,
    fare: farePerPerson * passengerCount,
    passengerCount,
    dep: legs[0].dep,
    arr: last.arr,
    effectiveArr,
    arrivalDelay: last.delay,
    duration: effectiveArr - legs[0].dep,
    buffers,
    minBuffer: buffers.length ? Math.min(...buffers.map((b) => b.mins)) : Infinity,
    via: buffers.map((b) => b.station),
    minSeats,
  }
}

export function generateRoutes({
  origin,
  destination,
  via = null,
  date = null,
  passengerCount = 1,
}: {
  origin: string | null
  destination: string | null
  via?: string | null
  date?: string | null
  passengerCount?: number | null
}): RouteOption[] {
  if (!origin || !destination || origin === destination || !STATIONS[origin] || !STATIONS[destination]) return []
  const pax = Math.min(6, Math.max(1, passengerCount ?? 1))
  const rand = seeded(`${origin}-${destination}-${via ?? ''}-${date ?? ''}`)
  const total = railKm(origin, destination)
  const routes: RouteOption[] = []

  const shortClasses: ConcreteTravelClass[] = total <= 700 ? ['2S', 'CC', 'SL', '3A', '2A'] : ['SL', '3A', '2A', '1A']
  const directs = KNOWN_DIRECT[`${origin}-${destination}`] ?? [
    { no: trainNo(rand), name: `${STATIONS[origin].city}–${STATIONS[destination].city} Express`, classes: shortClasses, speed: 55, dep: 20 * 60 + 15 },
    total > 900
      ? { no: trainNo(rand), name: `${STATIONS[destination].city} Rajdhani`, classes: ['3A', '2A', '1A'] as ConcreteTravelClass[], speed: 72, dep: 19 * 60 + 40, premium: 1.3 }
      : { no: trainNo(rand), name: `${STATIONS[origin].city}–${STATIONS[destination].city} Vande Bharat`, classes: (total <= 700 ? ['CC', '3A', '2A'] : ['3A', '2A']) as ConcreteTravelClass[], speed: 78, dep: 22 * 60 + 30, premium: 1.2 },
  ]

  directs.forEach((d, i) => {
    const legs = buildLegs([origin, destination], d.dep, [], d.speed, rand)
    legs[0].trainNo = d.no
    legs[0].trainName = d.name
    d.classes.forEach((cls) => routes.push(finalizeRoute(`direct-${i}`, legs, cls, d.premium ?? 1, 1, pax, d.seats?.[cls])))
  })

  if (total > 450) {
    const oneHub = pickHubs(origin, destination, via, 1)
    if (oneHub.length) {
      const stops = [origin, ...oneHub, destination]
      const safe = buildLegs(stops, 6 * 60 + 10, [150], 60, rand)
      const tight = buildLegs(stops, 9 * 60 + 45, [65], 57, rand)
      ;(['SL', '3A', '2A'] as ConcreteTravelClass[]).forEach((cls) => {
        routes.push(finalizeRoute('halt1-safe', safe, cls, 1, 0.97, pax))
        routes.push(finalizeRoute('halt1-tight', tight, cls, 1, 0.92, pax))
      })
    }
  }

  if (total > 1200) {
    const twoHubs = pickHubs(origin, destination, via, 2)
    if (twoHubs.length === 2) {
      const legs = buildLegs([origin, ...twoHubs, destination], 7 * 60 + 30, [115, 95], 61, rand)
      ;(['SL', '3A', '2A'] as ConcreteTravelClass[]).forEach((cls) => routes.push(finalizeRoute('halt2', legs, cls, 1, 0.9, pax)))
    }
  }

  if (total > 1600) {
    const threeHubs = pickHubs(origin, destination, via, 3)
    if (threeHubs.length === 3) {
      const legs = buildLegs([origin, ...threeHubs, destination], 5 * 60 + 40, [130, 100, 80], 62, rand)
      ;(['SL', '3A'] as ConcreteTravelClass[]).forEach((cls) => routes.push(finalizeRoute('halt3', legs, cls, 1, 0.86, pax)))
    }
  }

  return routes
}

/* ------------------------------------------------------------------ */
/* Filtering, sorting, conflict resolution, summary                    */
/* ------------------------------------------------------------------ */

export function matchesTravelWindow(depMins: number, window: TravelWindow) {
  if (window === 'any') return true
  const hh = Math.floor(((depMins % 1440) + 1440) % 1440 / 60)
  if (window === 'morning') return hh >= 5 && hh < 12
  if (window === 'afternoon') return hh >= 12 && hh < 17
  if (window === 'evening') return hh >= 17 && hh < 21
  if (window === 'night') return hh >= 21 || hh < 5
  return true
}

export function matchesRoute(route: RouteOption, f: FiltersState, ignore: Partial<Record<keyof FiltersState, boolean>> = {}) {
  if (route.minSeats < route.passengerCount) return false
  if (!ignore.budget && route.fare > f.budget) return false
  if (!ignore.travelClass && f.travelClass !== 'ALL' && route.travelClass !== f.travelClass) return false
  if (!ignore.halts) {
    if (f.halts === 'direct' && route.halts !== 0) return false
    if (f.halts === '1' && route.halts > 1) return false
    if (f.halts === '2' && route.halts > 2) return false
  }
  if (!ignore.minBuffer && route.halts > 0 && route.minBuffer < f.minBuffer) return false
  if (!ignore.travelWindow && !matchesTravelWindow(route.dep, f.travelWindow)) return false
  return true
}

export function sortRoutes(routes: RouteOption[], sort: SortOption, via: string | null) {
  const list = [...routes]
  if (sort === 'fare') return list.sort((a, b) => a.fare - b.fare || a.duration - b.duration)
  if (sort === 'duration') return list.sort((a, b) => a.duration - b.duration || a.fare - b.fare)
  if (sort === 'buffer') return list.sort((a, b) => b.minBuffer - a.minBuffer || a.fare - b.fare)
  if (!list.length) return list
  const minFare = Math.min(...list.map((r) => r.fare))
  const minDur = Math.min(...list.map((r) => r.duration))
  const score = (r: RouteOption) =>
    r.fare / minFare + r.duration / minDur + r.halts * 0.12 - (via && r.via.includes(via) ? 0.6 : 0)
  return list.sort((a, b) => score(a) - score(b))
}

export function formatINR(value: number) {
  return `₹${Math.round(value).toLocaleString('en-IN')}`
}

export function formatDuration(mins: number) {
  if (!Number.isFinite(mins)) return '—'
  const h = Math.floor(mins / 60)
  const m = Math.round(mins % 60)
  if (!h) return `${m}m`
  return m ? `${h}h ${m}m` : `${h}h`
}

export function formatClock(absMins: number) {
  const day = Math.floor(absMins / 1440)
  const mins = ((absMins % 1440) + 1440) % 1440
  const hh = String(Math.floor(mins / 60)).padStart(2, '0')
  const mm = String(mins % 60).padStart(2, '0')
  return { time: `${hh}:${mm}`, dayOffset: day }
}

function clockLabel(absMins: number) {
  const { time, dayOffset } = formatClock(absMins)
  return dayOffset ? `${time} (+${dayOffset}d)` : time
}

const HALT_LABEL: Record<HaltsOption, string> = {
  direct: 'Direct only',
  '1': '1-Halt',
  '2': 'up to 2 halts',
  '3': 'up to 3 halts',
}
const CLASS_LABEL: Record<TravelClass, string> = {
  ALL: 'any class',
  SL: 'Sleeper (SL)',
  '3A': 'AC 3-Tier (3A)',
  '2A': 'AC 2-Tier (2A)',
  '1A': 'AC First Class (1A)',
  CC: 'AC Chair Car (CC)',
  '2S': 'Second Sitting (2S)',
}

export function computeConflict(rawRoutes: RouteOption[], filters: FiltersState) {
  const actions: Array<{ id: string; action: AllowedAction; label: string; patch: Partial<FiltersState> }> = []
  const relaxedBudget = rawRoutes.filter((r) => matchesRoute(r, filters, { budget: true }))
  if (relaxedBudget.length) {
    const needed = Math.ceil(Math.min(...relaxedBudget.map((r) => r.fare)) / 50) * 50
    if (needed > filters.budget && needed <= 10000) {
      actions.push({
        id: 'budget',
        action: 'REFINE_FILTERS',
        label: `Raise budget from ${formatINR(filters.budget)} to ${formatINR(needed)}`,
        patch: { budget: needed },
      })
    }
  }
  if (filters.halts !== 'direct') {
    const relaxedBuffer = rawRoutes.filter((r) => r.halts > 0 && matchesRoute(r, filters, { minBuffer: true }))
    if (relaxedBuffer.length) {
      const best = Math.floor(Math.max(...relaxedBuffer.map((r) => r.minBuffer)) / 5) * 5
      if (best < filters.minBuffer && best >= 15) {
        actions.push({
          id: 'buffer',
          action: 'REFINE_FILTERS',
          label: `Lower buffer from ${filters.minBuffer} to ${best} mins`,
          patch: { minBuffer: best },
        })
      }
    }
  }
  if (filters.travelClass !== 'ALL' && rawRoutes.some((r) => matchesRoute(r, filters, { travelClass: true }))) {
    actions.push({ id: 'class', action: 'REFINE_FILTERS', label: 'Allow any coach class', patch: { travelClass: 'ALL' } })
  }
  if (filters.halts !== '3' && rawRoutes.some((r) => matchesRoute(r, filters, { halts: true }))) {
    actions.push({ id: 'halts', action: 'REFINE_FILTERS', label: 'Allow up to 3 halts', patch: { halts: '3' } })
  }
  if (filters.travelWindow !== 'any' && rawRoutes.some((r) => matchesRoute(r, filters, { travelWindow: true }))) {
    actions.push({ id: 'window', action: 'REFINE_FILTERS', label: 'Any departure window', patch: { travelWindow: 'any' } })
  }
  if (!actions.length) {
    actions.push({ id: 'reset', action: 'RESET_FILTERS', label: 'Reset all filters', patch: { ...DEFAULT_FILTERS, sort: filters.sort } })
  }

  const parts = [`${formatINR(filters.budget)} budget`]
  if (filters.halts !== 'direct') parts.push(`${filters.minBuffer}m buffer`)
  if (filters.travelClass !== 'ALL') parts.push(CLASS_LABEL[filters.travelClass])
  if (filters.travelWindow !== 'any') parts.push(`${filters.travelWindow} departure`)
  return {
    title: `No trains match ${parts.join(' with ')}`,
    detail: `Searched ${rawRoutes.length} options (${HALT_LABEL[filters.halts]}). Pick a one-tap fix below to re-run the search.`,
    actions,
  }
}

export function buildSummary(routes: RouteOption[], filters: FiltersState, trip: TripState, language: Language) {
  const best = routes[0]
  if (!best) return null
  const hi = language === 'hi-IN'
  const o = trip.origin
  const d = trip.destination
  const pax = trip.passengerCount ?? best.passengerCount ?? 1
  const cheapest = routes.reduce((a, b) => (b.fare < a.fare ? b : a))
  const fastest = routes.reduce((a, b) => (b.duration < a.duration ? b : a))
  const trainLabel = best.legs.map((l) => l.trainNo).join(' + ')

  const routeType =
    best.halts === 0
      ? hi
        ? 'सीधी ट्रेन'
        : 'Direct'
      : hi
        ? `${best.halts}-हॉल्ट · ${best.via.join(', ')} होकर`
        : `${best.halts}-Halt via ${best.via.join(', ')}`

  const headroom = filters.budget - best.fare
  const budgetStatus = {
    tone: headroom >= 0 ? ('good' as const) : ('warn' as const),
    label:
      headroom >= 0
        ? hi
          ? `बजट से ${formatINR(headroom)} कम`
          : `${formatINR(headroom)} under budget`
        : hi
          ? 'बजट से अधिक'
          : 'Over budget',
  }

  const bufferSafety =
    best.halts === 0
      ? { tone: 'good' as const, label: hi ? 'कोई कनेक्शन नहीं' : 'No connections' }
      : best.minBuffer >= filters.minBuffer
        ? { tone: 'good' as const, label: hi ? `सुरक्षित · ${formatDuration(best.minBuffer)} बफर` : `Safe · ${formatDuration(best.minBuffer)} buffer` }
        : { tone: 'warn' as const, label: hi ? `तंग · ${formatDuration(best.minBuffer)} बफर` : `Tight · ${formatDuration(best.minBuffer)} buffer` }

  const delayedLegs = best.legs.filter((l) => l.delay > 0)
  const delayNote =
    best.arrivalDelay > 0
      ? hi
        ? `आगमन पर लगभग +${best.arrivalDelay} मिनट की देरी; प्रभावी आगमन ${clockLabel(best.effectiveArr)}।`
        : `Expect ~+${best.arrivalDelay}m delay at ${d}; effective arrival ${clockLabel(best.effectiveArr)}.`
      : delayedLegs.length
        ? hi
          ? `बीच के लेग में देरी संभव है, पर अंतिम आगमन समय पर अपेक्षित।`
          : `Earlier legs may run late, but final arrival is expected on time.`
        : hi
          ? 'सभी लेग समय पर चलने की उम्मीद।'
          : 'All legs expected to run on time.'

  let takeaway: string
  if (cheapest.id !== best.id && best.fare - cheapest.fare >= 100) {
    takeaway = hi
      ? `${formatINR(best.fare - cheapest.fare)} बचाना है तो ${cheapest.legs[0].trainNo} (${cheapest.travelClass}) ${formatINR(cheapest.fare)} में उपलब्ध है।`
      : `Want to save ${formatINR(best.fare - cheapest.fare)}? ${cheapest.legs.map((l) => l.trainNo).join(' + ')} in ${cheapest.travelClass} costs ${formatINR(cheapest.fare)}.`
  } else if (fastest.id !== best.id && best.duration - fastest.duration >= 60) {
    takeaway = hi
      ? `${fastest.legs[0].trainNo} ${formatDuration(best.duration - fastest.duration)} तेज़ है, किराया ${formatINR(fastest.fare)}।`
      : `${fastest.legs.map((l) => l.trainNo).join(' + ')} is ${formatDuration(best.duration - fastest.duration)} faster for ${formatINR(fastest.fare)}.`
  } else {
    takeaway = hi
      ? 'यह विकल्प किराया, समय और बफर का सबसे अच्छा संतुलन है।'
      : 'This option is the best balance of fare, time and connection safety.'
  }

  const paxLabel = hi ? `${pax} यात्री` : `${pax} ${pax === 1 ? 'passenger' : 'passengers'}`
  const dateLabel = trip.date ? ` · ${trip.date}` : ''

  const headline = hi
    ? `${o} → ${d}: ${trainLabel}, ${formatDuration(best.duration)} में ${formatINR(best.fare)} (${paxLabel})`
    : `${o} → ${d} on ${trainLabel} in ${formatDuration(best.duration)} for ${formatINR(best.fare)} (${paxLabel})`

  const speech = [headline, routeType, budgetStatus.label, bufferSafety.label, delayNote, takeaway].join('. ')
  return {
    id: `${best.id}-${trip.origin}-${trip.destination}`,
    headline,
    metaLine: `${best.travelClass} · ${paxLabel}${dateLabel} · ${formatINR(best.farePerPerson)}/person · ${best.minSeats} seats`,
    routeType,
    budgetStatus,
    bufferSafety,
    delayNote,
    takeaway,
    speech,
    best,
  }
}

export function buildPlanText(summary: ReturnType<typeof buildSummary>, trip: TripState) {
  if (!summary) return ''
  const r = summary.best
  const lines = [
    `Vani Yatra plan: ${trip.origin ? STATIONS[trip.origin]?.name : ''} → ${trip.destination ? STATIONS[trip.destination]?.name : ''}`,
    summary.headline,
    `${summary.metaLine} · ${summary.routeType} · ${summary.budgetStatus.label}`,
    '',
    ...r.legs.flatMap((leg, i) => {
      const row = `Leg ${i + 1}: ${leg.trainNo} ${leg.trainName} — ${leg.from} ${clockLabel(leg.dep)} → ${leg.to} ${clockLabel(leg.arr)}${leg.delay ? ` (+${leg.delay}m delay)` : ''}`
      const buf = r.buffers[i]
      return buf ? [row, `  Halt at ${buf.stationName}: ${formatDuration(buf.mins)} effective buffer`] : [row]
    }),
    '',
    `Delay note: ${summary.delayNote}`,
    `Takeaway: ${summary.takeaway}`,
    'Verify timings on the official IRCTC / NTES schedule before travel.',
  ]
  return lines.join('\n')
}
