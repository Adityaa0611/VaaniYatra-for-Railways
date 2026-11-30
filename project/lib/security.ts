export type AllowedAction =
  | 'SEARCH_ROUTES'
  | 'REFINE_FILTERS'
  | 'SKIP_FOLLOWUP'
  | 'RESET_FILTERS'
  | 'EXPLAIN_CONFLICT'

export const ALLOWED_ACTIONS: ReadonlySet<AllowedAction> = new Set<AllowedAction>([
  'SEARCH_ROUTES',
  'REFINE_FILTERS',
  'SKIP_FOLLOWUP',
  'RESET_FILTERS',
  'EXPLAIN_CONFLICT',
])

const INJECTION_PATTERNS: Array<{ reason: string; pattern: RegExp }> = [
  {
    reason: 'prompt_override',
    pattern: /(ignore|disregard|forget)\s+(all\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?)/gi,
  },
  {
    reason: 'role_hijack',
    pattern: /\b(you\s+are\s+now|act\s+as\s+system|jailbreak|developer\s+mode|dan\s+mode)\b/gi,
  },
  {
    reason: 'secret_exfiltration',
    pattern: /\b(reveal|print|show|dump|leak)\s+(your\s+)?(system\s+prompt|api[_\s]?key|secret|env|token|password)\b/gi,
  },
  {
    reason: 'script_tag',
    pattern: /<\s*\/?\s*(script|iframe|object|embed|svg)[^>]*>/gi,
  },
  {
    reason: 'sql_shell_injection',
    pattern: /(;\s*(drop|delete|truncate|alter)\s+table|\b(os\.system|subprocess|eval|exec)\s*\()/gi,
  },
]

const BOOKING_PAYMENT_PATTERN =
  /\b(book\s+(a\s+|my\s+)?ticket|confirm\s+booking|pay\s+now|charge\s+(my\s+)?card|upi\s+pin|cvv|debit\s+card|credit\s+card|netbanking|irctc\s+password)\b/gi

const PII_PATTERNS: Array<{ type: string; pattern: RegExp }> = [
  { type: 'card_number', pattern: /\b(?:\d[ -]*?){13,19}\b/g },
  { type: 'aadhaar', pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { type: 'pan', pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/g },
  { type: 'email', pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { type: 'phone', pattern: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g },
]

export interface SanitizedResult {
  cleanedText: string
  injectionDetected: boolean
  injectionReasons: string[]
  piiRedacted: boolean
  piiTypes: string[]
  bookingBlocked: boolean
}

export function validateAction(action: unknown): AllowedAction {
  const normalized = String(action || '').trim().toUpperCase() as AllowedAction
  if (!ALLOWED_ACTIONS.has(normalized)) {
    throw new Error(`Disallowed action "${String(action)}". Only read-only planner actions are permitted.`)
  }
  return normalized
}

export function sanitizeUntrustedText(raw: string): SanitizedResult {
  let text = (raw || '')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, ' ')
    .slice(0, 600)
    .trim()

  const injectionReasons: string[] = []
  for (const { reason, pattern } of INJECTION_PATTERNS) {
    pattern.lastIndex = 0
    if (pattern.test(text)) {
      injectionReasons.push(reason)
      pattern.lastIndex = 0
      text = text.replace(pattern, ' ')
    }
  }

  const piiTypes: string[] = []
  for (const { type, pattern } of PII_PATTERNS) {
    pattern.lastIndex = 0
    if (pattern.test(text)) {
      piiTypes.push(type)
      pattern.lastIndex = 0
      text = text.replace(pattern, `[REDACTED_${type.toUpperCase()}]`)
    }
  }

  BOOKING_PAYMENT_PATTERN.lastIndex = 0
  const bookingBlocked = BOOKING_PAYMENT_PATTERN.test(text)
  if (bookingBlocked) {
    BOOKING_PAYMENT_PATTERN.lastIndex = 0
    text = text.replace(BOOKING_PAYMENT_PATTERN, ' ')
  }

  const cleanedText = text.replace(/\s+/g, ' ').trim()
  return {
    cleanedText,
    injectionDetected: injectionReasons.length > 0,
    injectionReasons,
    piiRedacted: piiTypes.length > 0,
    piiTypes,
    bookingBlocked,
  }
}

export function clampNumericBounds(input: {
  budget?: number
  maxHalts?: number
  minBuffer?: number
  passengerCount?: number
}) {
  return {
    budget:
      typeof input.budget === 'number' && Number.isFinite(input.budget)
        ? Math.max(300, Math.min(10000, Math.round(input.budget)))
        : undefined,
    maxHalts:
      typeof input.maxHalts === 'number' && Number.isFinite(input.maxHalts)
        ? Math.max(0, Math.min(3, Math.round(input.maxHalts)))
        : undefined,
    minBuffer:
      typeof input.minBuffer === 'number' && Number.isFinite(input.minBuffer)
        ? Math.max(0, Math.min(600, Math.round(input.minBuffer)))
        : undefined,
    passengerCount:
      typeof input.passengerCount === 'number' && Number.isFinite(input.passengerCount)
        ? Math.max(1, Math.min(6, Math.round(input.passengerCount)))
        : undefined,
  }
}
