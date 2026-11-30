'use client'

import { useEffect, useRef, useState } from 'react'
import { INDIAN_LANGUAGES } from '@/lib/indian-languages'
import {
  ArrowRight,
  ArrowUp,
  BookmarkCheck,
  BookmarkPlus,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  CircleStop,
  Clock,
  Compass,
  Copy,
  History,
  Info,
  KeyRound,
  Languages,
  Loader2,
  LogIn,
  LogOut,
  Mic,
  MicOff,
  Pin,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  TrainFront,
  Trash2,
  TriangleAlert,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'

/* ------------------------------------------------------------------ */
/* Shared helpers, scroll-reveal, scroll progress & ambient backdrop   */
/* ------------------------------------------------------------------ */

const cx = (...classes) => classes.filter(Boolean).join(' ')

const inr = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`

function duration(mins) {
  if (!Number.isFinite(mins)) return '—'
  const h = Math.floor(mins / 60)
  const m = Math.round(mins % 60)
  if (!h) return `${m}m`
  return m ? `${h}h ${m}m` : `${h}h`
}

function clock(absMins) {
  const dayOffset = Math.floor(absMins / 1440)
  const mins = ((absMins % 1440) + 1440) % 1440
  return {
    time: `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`,
    dayOffset,
  }
}

export function ScrollProgressAndTop() {
  const [progress, setProgress] = useState(0)
  const [showTop, setShowTop] = useState(false)

  useEffect(() => {
    let rafId = null
    const update = () => {
      rafId = null
      const y = window.scrollY || 0
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0
      setProgress(pct)
      setShowTop(y > 240)
    }
    const onScroll = () => {
      if (rafId === null) rafId = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1 bg-transparent">
        <div
          style={{ width: `${progress}%` }}
          className="h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-amber-400 transition-[width] duration-75"
        />
      </div>
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll back to top"
          className="btn-lift btn-shine reveal-visible fixed bottom-6 right-6 z-40 inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-gradient-to-r from-cyan-600 to-sky-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-cyan-700/20"
        >
          <ArrowUp className="size-4" aria-hidden="true" />
          Top
        </button>
      )}
    </>
  )
}

export function AmbientBackdrop() {
  const [offsetY, setOffsetY] = useState(0)

  useEffect(() => {
    let rafId = null
    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(() => {
          rafId = null
          setOffsetY(window.scrollY || 0)
        })
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        style={{ transform: `translate3d(0, ${Math.min(80, offsetY * 0.08)}px, 0)` }}
        className="animate-orb-slow absolute -left-24 -top-20 size-96 rounded-full bg-cyan-200/45 blur-3xl"
      />
      <div
        style={{ transform: `translate3d(0, ${Math.min(100, offsetY * 0.12)}px, 0)` }}
        className="animate-orb-slow absolute -right-24 top-16 size-[28rem] rounded-full bg-amber-100/75 blur-3xl"
      />
      <div
        style={{ transform: `translate3d(0, ${-Math.min(70, offsetY * 0.06)}px, 0)` }}
        className="animate-orb-slow absolute -bottom-24 left-1/3 size-96 rounded-full bg-sky-200/40 blur-3xl"
      />
    </div>
  )
}

export function RevealOnScroll({ children, delayMs = 0, className }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      style={visible && delayMs ? { animationDelay: `${delayMs}ms` } : undefined}
      className={cx(visible ? 'reveal-visible' : 'reveal-hidden', className)}
    >
      {children}
    </div>
  )
}

function Time({ value, className }) {
  const { time, dayOffset } = clock(value)
  return (
    <span className={cx('font-mono tabular-nums', className)}>
      {time}
      {dayOffset > 0 && <sup className="ml-0.5 text-[0.65em] font-sans font-medium text-muted-foreground">{`+${dayOffset}d`}</sup>}
    </span>
  )
}

const TONES = {
  neutral: 'bg-[#f6efe2] text-slate-700 border-[#e2d7c3]',
  indigo: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  good: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warn: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-rose-50 text-rose-800 border-rose-200',
}

function Badge({ tone = 'neutral', children, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium', TONES[tone], className)}>
      {children}
    </span>
  )
}

const CLASS_NAMES = {
  SL: 'Sleeper',
  '3A': 'AC 3-Tier',
  '2A': 'AC 2-Tier',
  '1A': 'AC First Class',
  CC: 'AC Chair Car',
  '2S': 'Second Sitting',
}

const PROVIDER_LABELS = {
  gemini: 'Gemini AI',
  openai: 'OpenAI Whisper + GPT',
  groq: 'Groq Whisper + Llama',
  local: 'Smart Voice AI',
}

const UI = {
  'en-IN': {
    idle: 'Tap mic to speak your route plan',
    listening: 'Listening… speak clearly',
    processing: 'Converting voice to text & checking details…',
    unsupported: 'Microphone capture is unavailable here. Use HTTPS / localhost or type your plan below.',
    transcript: 'Live transcript (what was heard)',
    transcriptPlaceholder: 'Your spoken route plan will appear here. You can edit it or ask follow-up answers.',
    planTranscript: 'Send to AI',
    inputLabel: 'Type your route plan or reply',
    inputPlaceholder: 'e.g. Bengaluru to New Delhi tomorrow in Sleeper for 2 under ₹2500',
    plan: 'Ask / Plan',
    try: 'Try',
    speak: 'Speak',
    stop: 'Stop',
    copy: 'Copy',
    copied: 'Copied',
    pin: 'Pin',
    pinned: 'Pinned',
    newTrip: 'New Trip',
    skipDefaults: 'Skip & use safe defaults',
    searchNow: 'Search Routes Now',
  },
  'hi-IN': {
    idle: 'माइक दबाएँ और अपनी यात्रा बताइए',
    listening: 'सुन रहा हूँ... स्पष्ट बोलिए',
    processing: 'आवाज़ को टेक्स्ट में बदल रहा हूँ और जानकारी जाँच रहा हूँ…',
    unsupported: 'यहाँ माइक्रोफ़ोन उपलब्ध नहीं है। localhost / HTTPS उपयोग करें या नीचे टाइप करें।',
    transcript: 'लाइव ट्रांसक्रिप्ट (जो सुना गया)',
    transcriptPlaceholder: 'आपकी बोली गई बात यहाँ दिखेगी। आप इसे बदल भी सकते हैं।',
    planTranscript: 'AI को भेजें',
    inputLabel: 'अपनी यात्रा या जवाब टाइप करें',
    inputPlaceholder: 'जैसे: बेंगलुरु से नई दिल्ली कल स्लीपर 2 यात्री 2500 रुपये से कम',
    plan: 'पूछें / खोजें',
    try: 'आज़माएँ',
    speak: 'सुनें',
    stop: 'रोकें',
    copy: 'कॉपी',
    copied: 'कॉपी हुआ',
    pin: 'पिन',
    pinned: 'पिन किया',
    newTrip: 'नई यात्रा',
    skipDefaults: 'स्किप करें (डिफ़ॉल्ट लागू)',
    searchNow: 'अभी ट्रेन खोजें',
  },
}

const isComposing = (e) => e.nativeEvent.isComposing || e.keyCode === 229

/* ------------------------------------------------------------------ */
/* Header + Navigation                                                 */
/* ------------------------------------------------------------------ */

export function AppHeader({
  language,
  onLanguageChange,
  source,
  activeProvider,
  onOpenSettings,
  activeTab,
  onTabChange,
  user,
  counts,
  onOpenAuth,
  onLogout,
}) {
  const navTabs = [
    { id: 'planner', label: 'Route Planner', icon: Compass, count: null },
    { id: 'planned', label: 'Planned Trains', icon: BookmarkCheck, count: counts.planned },
    { id: 'history', label: 'History', icon: History, count: counts.history },
    { id: 'previous', label: 'Previous Journeys', icon: CheckCircle2, count: counts.previous },
  ]

  return (
    <header className="sticky top-0 z-30 border-b border-cyan-200/70 bg-[#fffcf5]/85 shadow-2xs backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-600 to-sky-500 text-white shadow-sm shadow-cyan-600/20">
              <TrainFront className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="flex items-center gap-2 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900">
                Vani Yatra
                <span className="hidden rounded-md border border-cyan-200 bg-cyan-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-800 sm:inline">
                  Smart Rail AI
                </span>
              </span>
              <span className="hidden text-xs text-slate-500 sm:block">{'वाणी यात्रा · voice-first railway concierge'}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="btn-lift inline-flex items-center gap-1.5 rounded-full border border-[#e3d9c6] bg-[#faf4ea] px-3 py-1.5 text-xs font-medium text-slate-800 shadow-2xs hover:border-cyan-300 hover:bg-cyan-50"
              title="Configure AI Speech-to-Text provider"
            >
              <KeyRound className="size-3.5 text-cyan-700" aria-hidden="true" />
              <span className="hidden md:inline">{PROVIDER_LABELS[activeProvider] ?? 'AI Engine'}</span>
              <span className="md:hidden">{activeProvider === 'local' ? 'Smart AI' : activeProvider.toUpperCase()}</span>
            </button>

            {source && (
              <span className="hidden lg:block">
                <Badge tone={source === 'api' ? 'good' : 'warn'}>
                  <span className={cx('size-1.5 rounded-full', source === 'api' ? 'bg-emerald-500' : 'bg-amber-500')} aria-hidden="true" />
                  {source === 'api' ? 'Live API' : 'Offline data'}
                </Badge>
              </span>
            )}

            <div className="flex items-center gap-1 rounded-full border border-cyan-200/80 bg-cyan-50/70 px-2.5 py-1">
              <Languages className="size-3.5 shrink-0 text-cyan-700" aria-hidden="true" />
              <select
                aria-label="Speech and reply language"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value)}
                className="max-w-44 cursor-pointer bg-transparent text-xs font-semibold text-slate-800 outline-none"
              >
                {INDIAN_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.code === 'auto' ? l.nativeName : `${l.name} (${l.nativeName})`}
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <div className="flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50/80 py-1 pl-2.5 pr-1.5">
                <span className="flex size-6 items-center justify-center rounded-full bg-cyan-700 text-[11px] font-bold text-white">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-28 truncate text-xs font-semibold text-cyan-950 sm:inline">{user.name}</span>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="btn-lift flex size-6 items-center justify-center rounded-full text-cyan-800 hover:bg-cyan-200/70"
                >
                  <LogOut className="size-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="btn-lift btn-shine inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-600 to-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:from-cyan-700 hover:to-sky-700"
              >
                <LogIn className="size-3.5" aria-hidden="true" />
                Login Portal
              </button>
            )}
          </div>
        </div>

        {/* Navigation bar */}
        <nav aria-label="Workspace views" className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {navTabs.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={cx(
                  'btn-lift inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all',
                  active
                    ? 'bg-gradient-to-r from-cyan-600 to-sky-500 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-[#f3eadc] hover:text-slate-900',
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {tab.label}
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={cx(
                      'rounded-full px-1.5 py-0.2 font-mono text-[10px]',
                      active ? 'bg-white/25 text-white' : 'bg-cyan-100 text-cyan-900',
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}

/* ------------------------------------------------------------------ */
/* Login & Registration Portal Modal                                   */
/* ------------------------------------------------------------------ */

export function AuthPortalModal({ open, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  if (!open) return null

  const submitForm = async (e) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register'
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'login' ? { email, password } : { name, email, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Authentication failed')
      onAuthSuccess(data.user)
      onClose()
    } catch (err) {
      setError(err?.message || 'Could not authenticate')
    } finally {
      setSubmitting(false)
    }
  }

  const demoLogin = async () => {
    setError(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'demo@vaniyatra.in', password: 'Demo@1234' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Demo login failed')
      onAuthSuccess(data.user)
      onClose()
    } catch (err) {
      setError(err?.message || 'Demo login failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="auth-portal-title">
      <div className="reveal-visible w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-white/15">
                <TrainFront className="size-5" />
              </span>
              <div>
                <h2 id="auth-portal-title" className="text-lg font-bold">
                  Traveler Login Portal
                </h2>
                <p className="text-xs text-blue-100">Access saved trains, history &amp; previous journeys</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login portal"
              className="flex size-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError(null)
              }}
              className={cx(
                'rounded-lg py-2 text-xs font-semibold transition-all',
                mode === 'login' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900',
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError(null)
              }}
              className={cx(
                'rounded-lg py-2 text-xs font-semibold transition-all',
                mode === 'register' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900',
              )}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={submitForm} className="flex flex-col gap-3.5">
            {mode === 'register' && (
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
                Full Name
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya Nair"
                  className="h-11 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-sm font-normal text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
                />
              </label>
            )}

            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              Email Address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-sm font-normal text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              Password
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="h-11 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-sm font-normal text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              />
            </label>

            {error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-lift mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
              {mode === 'login' ? 'Sign In to Portal' : 'Create Traveler Account'}
            </button>
          </form>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={demoLogin}
              disabled={submitting}
              className="btn-lift flex w-full items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-semibold text-sky-900 hover:bg-sky-100"
            >
              <Sparkles className="size-3.5 text-sky-600" />
              1-Click Demo Login (Pre-loaded History &amp; Planned Trains)
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* AI Provider Settings Modal                                          */
/* ------------------------------------------------------------------ */

export function AISettingsModal({
  open,
  onClose,
  serverProviders,
  customProvider,
  customKey,
  onSaveCustomKey,
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="ai-settings-title">
      <div className="reveal-visible w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="ai-settings-title" className="text-lg font-bold text-slate-900">
            AI Voice &amp; Speech-to-Text Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex size-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="mt-2 text-sm text-slate-600">
          By default, Vani Yatra uses browser speech recognition plus an automatic <strong>on-device Whisper AI fallback</strong> if browser speech returns empty. For fastest multilingual accuracy, you can optionally configure a Gemini, OpenAI, or Groq key in{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">project/.env.local</code> or below.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone={serverProviders.gemini ? 'good' : 'neutral'}>.env Gemini: {serverProviders.gemini ? 'Configured' : 'Not set'}</Badge>
          <Badge tone={serverProviders.openai ? 'good' : 'neutral'}>.env OpenAI: {serverProviders.openai ? 'Configured' : 'Not set'}</Badge>
          <Badge tone={serverProviders.groq ? 'good' : 'neutral'}>.env Groq: {serverProviders.groq ? 'Configured' : 'Not set'}</Badge>
        </div>

        <form
          className="mt-5 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            const provider = String(form.get('provider') || 'gemini')
            const apiKey = String(form.get('apiKey') || '').trim()
            onSaveCustomKey(apiKey ? { provider, apiKey } : null)
            onClose()
          }}
        >
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            Session AI Provider (optional browser override)
            <select
              name="provider"
              defaultValue={customProvider || 'gemini'}
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-900 outline-none focus:border-blue-500"
            >
              <option value="gemini">Google Gemini (Native Audio + NLU)</option>
              <option value="openai">OpenAI (Whisper + GPT-4o-mini)</option>
              <option value="groq">Groq (Whisper Turbo + Llama 3.3)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            API Key (stored only in this tab&apos;s sessionStorage)
            <input
              name="apiKey"
              type="password"
              defaultValue={customKey}
              placeholder="Paste API key or leave blank to use built-in Speech + Whisper"
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-900 outline-none focus:border-blue-500"
            />
          </label>

          <div className="mt-2 flex justify-end gap-2">
            {customKey && (
              <button
                type="button"
                onClick={() => {
                  onSaveCustomKey(null)
                  onClose()
                }}
                className="btn-lift rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50"
              >
                Clear Key
              </button>
            )}
            <button type="submit" className="btn-lift rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Audio level meter                                                   */
/* ------------------------------------------------------------------ */

function AudioLevelMeter({ level, listening }) {
  const bars = [0.22, 0.38, 0.58, 0.8, 1, 0.8, 0.58, 0.38, 0.22]
  return (
    <div aria-hidden="true" className="flex h-7 items-center justify-center gap-1">
      {bars.map((weight, i) => {
        const activeHeight = listening ? Math.max(7, Math.min(26, 7 + level * 24 * weight)) : 6
        return (
          <span
            key={i}
            style={{ height: `${activeHeight}px` }}
            className={cx(
              'w-1 rounded-full transition-all duration-75',
              listening ? (level > 0.08 ? 'bg-rose-500' : 'bg-sky-500') : 'bg-slate-300/70',
            )}
          />
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Voice hero + Conversational slot assistant                          */
/* ------------------------------------------------------------------ */

export function VoiceHero({
  language,
  listening,
  processingVoice,
  processingLabel,
  speechSupported,
  speechError,
  securityNotice,
  lowConfidenceConfirmations,
  onConfirmStation,
  onDismissStationConf,
  micLevel,
  micDevices,
  selectedMicId,
  onSelectMic,
  autoVoiceLoop,
  onToggleAutoVoiceLoop,
  transcript,
  onTranscriptChange,
  onToggleMic,
  query,
  onQueryChange,
  onSubmit,
  onResetConversation,
  onSkipFollowUp,
  onQuickSearchNow,
  canQuickSearch,
  conversation,
  trip,
  filters,
  missingSlots,
  quickReplies,
  samples,
  loading,
}) {
  const t = UI[language] ?? UI['en-IN']
  const statusText = !speechSupported
    ? t.unsupported
    : processingVoice
      ? processingLabel || t.processing
      : listening
        ? t.listening
        : t.idle

  const slotChecks = [
    { key: 'origin', label: language === 'hi-IN' ? 'कहाँ से' : 'From', value: trip.origin },
    { key: 'destination', label: language === 'hi-IN' ? 'कहाँ तक' : 'To', value: trip.destination },
    { key: 'date', label: language === 'hi-IN' ? 'तारीख' : 'Date', value: trip.date },
    {
      key: 'travelClass',
      label: language === 'hi-IN' ? 'क्लास' : 'Class',
      value: !missingSlots.includes('travelClass') ? filters.travelClass : null,
    },
    {
      key: 'passengerCount',
      label: language === 'hi-IN' ? 'यात्री' : 'Passengers',
      value: trip.passengerCount ? `${trip.passengerCount}` : null,
    },
  ]

  return (
    <section
      aria-labelledby="hero-title"
      className="reveal-visible relative overflow-hidden rounded-3xl border border-cyan-200/75 bg-gradient-to-br from-[#fffdf9]/95 via-[#f4fbfd]/90 to-[#faf1e3]/95 px-4 py-8 shadow-sm backdrop-blur-md sm:px-10 sm:py-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-cyan-500 via-sky-400 to-amber-300"
      />
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
        <div className="flex flex-col gap-2">
          <span className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-800">
            <Sparkles className="size-3.5 text-cyan-600" aria-hidden="true" />
            {language === 'hi-IN' ? 'वॉइस-फर्स्ट AI रेलवे प्लानर' : 'Voice-First AI Railway Planner'}
          </span>
          <h1 id="hero-title" className="text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {language === 'hi-IN' ? 'बोलिए, और अपनी ट्रेन यात्रा प्लान कीजिए' : 'Speak your journey. AI collects the rest.'}
          </h1>
          <p className="text-pretty text-sm text-slate-600 sm:text-base">
            {language === 'hi-IN'
              ? 'English, Hindi या Hinglish में बोलें — अधूरी जानकारी AI आवाज़ से पूछेगा या स्किप पर सुरक्षित डिफ़ॉल्ट लागू करेगा।'
              : 'Speak in English, Hindi, or any Indian language — Vani Yatra replies in your language.'}
          </p>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleMic}
            disabled={!speechSupported || processingVoice}
            aria-pressed={listening}
            aria-label={listening ? 'Stop listening' : 'Start voice input'}
            className={cx(
              'btn-lift btn-shine relative flex size-28 items-center justify-center rounded-full text-white shadow-lg focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-cyan-500 disabled:cursor-not-allowed disabled:opacity-50 sm:size-32',
              listening
                ? 'mic-listening scale-105 bg-gradient-to-br from-rose-600 to-red-500'
                : 'mic-idle-float bg-gradient-to-br from-cyan-600 via-cyan-500 to-sky-500',
            )}
          >
            {!speechSupported ? (
              <MicOff className="size-11" aria-hidden="true" />
            ) : processingVoice ? (
              <Loader2 className="size-11 animate-spin" aria-hidden="true" />
            ) : listening ? (
              <CircleStop className="size-11" aria-hidden="true" />
            ) : (
              <Mic className="size-12" aria-hidden="true" />
            )}
          </button>

          <AudioLevelMeter level={micLevel} listening={listening} />

          <p role="status" aria-live="polite" className={cx('text-sm font-semibold', listening ? 'text-rose-600' : 'text-slate-600')}>
            {statusText}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            <button
              type="button"
              onClick={onToggleAutoVoiceLoop}
              className={cx(
                'btn-lift inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium',
                autoVoiceLoop
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900',
              )}
            >
              {autoVoiceLoop ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
              {language === 'hi-IN'
                ? `वॉइस संवाद: ${autoVoiceLoop ? 'चालू' : 'बंद'}`
                : `Voice dialogue: ${autoVoiceLoop ? 'ON' : 'OFF'}`}
            </button>

            {micDevices.length > 1 && (
              <select
                aria-label="Select microphone"
                value={selectedMicId}
                onChange={(e) => onSelectMic(e.target.value)}
                className="max-w-56 truncate rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700 outline-none focus:border-blue-500"
              >
                {micDevices.map((d, idx) => (
                  <option key={d.deviceId || idx} value={d.deviceId}>
                    {d.label || `Microphone ${idx + 1}`}
                  </option>
                ))}
              </select>
            )}
          </div>

          {speechError && (
            <p role="alert" className="max-w-lg rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
              {speechError}
            </p>
          )}

          {securityNotice && (
            <p role="status" className="inline-flex max-w-lg items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs text-blue-900">
              <ShieldCheck className="size-4 shrink-0 text-blue-700" aria-hidden="true" />
              {securityNotice}
            </p>
          )}
        </div>

        {/* Low-confidence fuzzy station one-tap confirmation */}
        {lowConfidenceConfirmations.length > 0 && (
          <div className="flex w-full flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-left text-xs text-amber-950">
            <p className="font-semibold">
              {language === 'hi-IN' ? 'कृपया स्टेशन की पुष्टि करें (कम स्पष्टता):' : 'Low-confidence station match — please confirm:'}
            </p>
            <div className="flex flex-wrap gap-2">
              {lowConfidenceConfirmations.map((c) => (
                <div key={`${c.field}-${c.candidateCode}`} className="flex flex-wrap items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 ring-1 ring-amber-200">
                  <span>
                    Heard <code className="font-mono font-semibold">&ldquo;{c.heard}&rdquo;</code> →{' '}
                    <strong>
                      {c.candidateName} ({c.candidateCode})
                    </strong>{' '}
                    ({Math.round(c.confidence * 100)}%)
                  </span>
                  <button
                    type="button"
                    onClick={() => onConfirmStation(c)}
                    className="btn-lift rounded-lg bg-emerald-600 px-2.5 py-0.5 font-semibold text-white hover:bg-emerald-700"
                  >
                    Confirm {c.candidateCode}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissStationConf(c.field)}
                    className="rounded-lg border border-slate-200 px-2 py-0.5 text-slate-600 hover:bg-slate-100"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Collected slots progress + Conversational Voice Thread */}
        {(conversation.length > 0 || trip.origin || trip.destination || trip.date || trip.passengerCount) && (
          <div className="flex w-full flex-col gap-3 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/70 to-sky-50/50 p-4 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {slotChecks.map((s) => (
                  <span
                    key={s.key}
                    className={cx(
                      'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
                      s.value
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-amber-200 bg-white text-slate-500',
                    )}
                  >
                    <span className="opacity-75">{s.label}:</span>
                    <span className="font-semibold">{s.value ?? '?'}</span>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canQuickSearch && missingSlots.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={onSkipFollowUp}
                      className="btn-lift inline-flex items-center gap-1 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50"
                    >
                      <SkipForward className="size-3" />
                      {t.skipDefaults}
                    </button>
                    <button
                      type="button"
                      onClick={onQuickSearchNow}
                      className="btn-lift inline-flex items-center gap-1 rounded-full bg-blue-700 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      <Search className="size-3" />
                      {t.searchNow}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={onResetConversation}
                  className="btn-lift inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  <RotateCcw className="size-3" />
                  {t.newTrip}
                </button>
              </div>
            </div>

            {conversation.length > 0 && (
              <div className="flex max-h-48 flex-col gap-2 overflow-y-auto pr-1">
                {conversation.slice(-6).map((msg, idx) => (
                  <div
                    key={idx}
                    className={cx(
                      'flex items-start gap-2 rounded-xl px-3 py-2 text-sm',
                      msg.role === 'assistant'
                        ? 'bg-white text-slate-800 shadow-2xs ring-1 ring-blue-100'
                        : 'ml-auto max-w-[85%] bg-blue-700 text-white shadow-2xs',
                    )}
                  >
                    {msg.role === 'assistant' ? (
                      <Bot className="mt-0.5 size-4 shrink-0 text-blue-600" aria-hidden="true" />
                    ) : (
                      <User className="mt-0.5 size-4 shrink-0 opacity-85" aria-hidden="true" />
                    )}
                    <span className="leading-snug">{msg.text}</span>
                  </div>
                ))}
              </div>
            )}

            {quickReplies.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {language === 'hi-IN' ? 'त्वरित उत्तर:' : 'Quick reply:'}
                </span>
                {quickReplies.map((reply) => (
                  <button
                    key={reply}
                    type="button"
                    onClick={() => onSubmit(reply, { conversational: true })}
                    className="btn-lift rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-medium text-blue-900 hover:bg-blue-50"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex w-full flex-col gap-2 text-left">
          <label htmlFor="transcript" className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className={cx('size-1.5 rounded-full', listening ? 'animate-pulse bg-rose-500' : 'bg-slate-300')} aria-hidden="true" />
              {t.transcript}
            </span>
            <span className="font-mono normal-case">{language}</span>
          </label>
          <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-cyan-300/80 bg-[#faf4ea]/75 p-3 sm:flex-row sm:items-end">
            <textarea
              id="transcript"
              rows={2}
              value={transcript}
              onChange={(e) => onTranscriptChange(e.target.value)}
              placeholder={t.transcriptPlaceholder}
              className="min-h-14 w-full resize-none bg-transparent text-base leading-relaxed text-slate-900 outline-none placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={() => onSubmit(transcript, { conversational: true })}
              disabled={!transcript.trim() || loading || processingVoice}
              className="btn-lift btn-shine inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-cyan-200 bg-white px-3.5 py-2 text-xs font-semibold text-cyan-900 shadow-2xs hover:bg-cyan-50 disabled:opacity-50"
            >
              <Sparkles className="size-3.5 text-cyan-600" aria-hidden="true" />
              {t.planTranscript}
            </button>
          </div>
        </div>

        <form
          className="flex w-full flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit(query, { conversational: true })
          }}
        >
          <label htmlFor="query" className="sr-only">
            {t.inputLabel}
          </label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="query"
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && isComposing(e)) e.preventDefault()
              }}
              placeholder={t.inputPlaceholder}
              className="h-12 w-full rounded-xl border border-cyan-200/80 bg-white/95 pl-10 pr-3 text-sm text-slate-900 shadow-2xs outline-none transition-shadow focus:border-cyan-500 focus:ring-3 focus:ring-cyan-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={!query.trim() || loading || processingVoice}
            className="btn-lift btn-shine inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-500 px-6 text-sm font-semibold text-white shadow-sm hover:from-cyan-700 hover:to-sky-600 disabled:opacity-50"
          >
            {loading || processingVoice ? 'Working…' : t.plan}
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </form>

        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          <span className="text-xs font-medium text-slate-500">{t.try}:</span>
          {samples.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                onQueryChange(sample)
                onSubmit(sample, { conversational: false })
              }}
              className="btn-lift rounded-full border border-[#e3d9c6] bg-[#faf4ea] px-3 py-1.5 text-left text-xs text-slate-700 hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-950"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Constraint pills                                                    */
/* ------------------------------------------------------------------ */

function Pill({ label, value, onClear }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 py-1 pl-3 pr-1 text-xs text-blue-950">
      <span className="text-blue-700/80">{label}</span>
      <span className="font-semibold">{value}</span>
      <button
        type="button"
        onClick={onClear}
        aria-label={`Remove ${label} constraint`}
        className="flex size-5 items-center justify-center rounded-full text-blue-700 transition-colors hover:bg-blue-200"
      >
        <X className="size-3" aria-hidden="true" />
      </button>
    </span>
  )
}

const HALTS_TEXT = { direct: 'Direct', '1': '1 halt', '2': 'Up to 2 halts', '3': 'Up to 3 halts' }

export function ConstraintPills({ trip, filters, defaults, stations, onClearTrip, onClearFilter, onReset }) {
  const pills = []
  if (trip.origin) pills.push({ key: 'origin', label: 'Origin', value: `${stations[trip.origin]?.city ?? trip.origin} (${trip.origin})`, clear: () => onClearTrip('origin') })
  if (trip.destination) pills.push({ key: 'destination', label: 'Destination', value: `${stations[trip.destination]?.city ?? trip.destination} (${trip.destination})`, clear: () => onClearTrip('destination') })
  if (trip.via) pills.push({ key: 'via', label: 'Halt at', value: trip.via, clear: () => onClearTrip('via') })
  if (trip.date) pills.push({ key: 'date', label: 'Date', value: trip.date, clear: () => onClearTrip('date') })
  if (trip.passengerCount) pills.push({ key: 'passengerCount', label: 'Passengers', value: `${trip.passengerCount}`, clear: () => onClearTrip('passengerCount') })
  if (filters.budget !== defaults.budget) pills.push({ key: 'budget', label: 'Budget cap', value: inr(filters.budget), clear: () => onClearFilter('budget') })
  if (filters.travelClass !== defaults.travelClass) pills.push({ key: 'class', label: 'Class', value: filters.travelClass, clear: () => onClearFilter('travelClass') })
  if (filters.halts !== defaults.halts) pills.push({ key: 'halts', label: 'Max halts', value: HALTS_TEXT[filters.halts], clear: () => onClearFilter('halts') })
  if (filters.minBuffer !== defaults.minBuffer) pills.push({ key: 'buffer', label: 'Min buffer', value: `${filters.minBuffer}m`, clear: () => onClearFilter('minBuffer') })
  if (filters.travelWindow !== defaults.travelWindow) pills.push({ key: 'travelWindow', label: 'Window', value: filters.travelWindow, clear: () => onClearFilter('travelWindow') })

  const filtersActive =
    filters.budget !== defaults.budget ||
    filters.travelClass !== defaults.travelClass ||
    filters.halts !== defaults.halts ||
    filters.minBuffer !== defaults.minBuffer ||
    filters.travelWindow !== defaults.travelWindow

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active constraints</span>
      {!filtersActive && <Badge tone="neutral">Unfiltered</Badge>}
      {pills.map((p) => (
        <Pill key={p.key} label={p.label} value={p.value} onClear={p.clear} />
      ))}
      {filtersActive && (
        <button
          type="button"
          onClick={onReset}
          className="btn-lift ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Reset Filters
        </button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Amazon-style Filter & Sort Dashboard                                */
/* ------------------------------------------------------------------ */

function FieldLabel({ htmlFor, children, id }) {
  return (
    <label htmlFor={htmlFor} id={id} className="text-xs font-semibold text-slate-600">
      {children}
    </label>
  )
}

const selectClass =
  'h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-3 focus:ring-blue-500/15'

export function FilterBar({ filters, onChange }) {
  return (
    <RevealOnScroll className="rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
        <SlidersHorizontal className="size-4 text-blue-600" aria-hidden="true" />
        Refine &amp; sort results
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="budget">Max total budget</FieldLabel>
            <span className="font-mono text-sm font-semibold tabular-nums text-blue-900">{inr(filters.budget)}</span>
          </div>
          <input
            id="budget"
            type="range"
            min={300}
            max={10000}
            step={50}
            value={filters.budget}
            onChange={(e) => onChange('budget', Number(e.target.value))}
            className="h-10 w-full cursor-pointer accent-blue-700"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-400">
            <span>₹300</span>
            <span>₹10,000</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="window">Time window</FieldLabel>
          <select id="window" value={filters.travelWindow} onChange={(e) => onChange('travelWindow', e.target.value)} className={selectClass}>
            <option value="any">Any time</option>
            <option value="morning">Morning (05–12)</option>
            <option value="afternoon">Afternoon (12–17)</option>
            <option value="evening">Evening (17–21)</option>
            <option value="night">Night (21–05)</option>
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="class">Coach class</FieldLabel>
          <select id="class" value={filters.travelClass} onChange={(e) => onChange('travelClass', e.target.value)} className={selectClass}>
            <option value="ALL">All classes</option>
            <option value="2S">2S · Second Sitting</option>
            <option value="SL">SL · Sleeper</option>
            <option value="CC">CC · Chair Car</option>
            <option value="3A">3A · AC 3-Tier</option>
            <option value="2A">2A · AC 2-Tier</option>
            <option value="1A">1A · First AC</option>
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <FieldLabel id="halts-label">Connections</FieldLabel>
          <div role="radiogroup" aria-labelledby="halts-label" className="grid h-10 grid-cols-4 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {[
              { value: 'direct', label: 'Direct' },
              { value: '1', label: '1H' },
              { value: '2', label: '2H' },
              { value: '3', label: '3H' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={filters.halts === opt.value}
                onClick={() => onChange('halts', opt.value)}
                className={cx(
                  'rounded-lg text-xs font-medium transition-all',
                  filters.halts === opt.value ? 'bg-blue-700 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="buffer">Min buffer (mins)</FieldLabel>
          <input
            id="buffer"
            type="number"
            min={0}
            max={600}
            step={15}
            value={filters.minBuffer}
            onChange={(e) => onChange('minBuffer', Math.max(0, Number(e.target.value) || 0))}
            className={cx(selectClass, 'font-mono tabular-nums')}
          />
        </div>

        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="sort">Sort by</FieldLabel>
          <select id="sort" value={filters.sort} onChange={(e) => onChange('sort', e.target.value)} className={selectClass}>
            <option value="recommended">Recommended</option>
            <option value="fare">Lowest Fare</option>
            <option value="duration">Shortest Duration</option>
            <option value="buffer">Safest Buffer</option>
          </select>
        </div>
      </div>
    </RevealOnScroll>
  )
}

/* ------------------------------------------------------------------ */
/* Light & Professional Visual Summary Flashcard                       */
/* ------------------------------------------------------------------ */

export function SummaryFlashcard({
  summary,
  language,
  speaking,
  copied,
  isPinned,
  isSaved,
  onSpeak,
  onCopy,
  onTogglePin,
  onSavePlan,
}) {
  const t = UI[language] ?? UI['en-IN']
  return (
    <RevealOnScroll>
      <article
        aria-labelledby="summary-headline"
        className="relative flex flex-col gap-5 overflow-hidden rounded-3xl border border-cyan-200/90 bg-gradient-to-br from-cyan-50/90 via-[#fffcf6] to-[#faf0df]/90 p-6 text-slate-900 shadow-lg shadow-cyan-900/5"
      >
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-cyan-500 via-sky-400 to-amber-300" />
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cyan-800">
            <Sparkles className="size-3.5 text-amber-500" aria-hidden="true" />
            {language === 'hi-IN' ? 'विज़ुअल सारांश फ्लैशकार्ड' : 'Visual Summary Flashcard'}
          </span>
          <TrainFront className="size-5 text-cyan-700" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 id="summary-headline" className="text-pretty text-xl font-bold leading-snug text-slate-900">
            {summary.headline}
          </h2>
          <p className="font-mono text-xs text-slate-600">{summary.metaLine}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge tone="indigo">{summary.routeType}</Badge>
          <Badge tone={summary.budgetStatus.tone}>{summary.budgetStatus.label}</Badge>
          <Badge tone={summary.bufferSafety.tone}>{summary.bufferSafety.label}</Badge>
        </div>

        <dl className="flex flex-col gap-3.5 border-t border-cyan-200/60 pt-4 text-sm">
          <div className="flex gap-3">
            <Clock className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{language === 'hi-IN' ? 'देरी नोट' : 'Delay note'}</dt>
              <dd className="mt-0.5 leading-relaxed text-slate-700">{summary.delayNote}</dd>
            </div>
          </div>
          <div className="flex gap-3">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-cyan-600" aria-hidden="true" />
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{language === 'hi-IN' ? 'मुख्य बात' : 'Key takeaway'}</dt>
              <dd className="mt-0.5 leading-relaxed text-slate-700">{summary.takeaway}</dd>
            </div>
          </div>
        </dl>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSpeak}
            aria-pressed={speaking}
            className="btn-lift btn-shine inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-500 px-3 text-xs font-semibold text-white shadow-xs hover:from-cyan-700 hover:to-sky-600"
          >
            {speaking ? <CircleStop className="size-4" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
            {speaking ? t.stop : t.speak}
          </button>
          <button
            type="button"
            onClick={onSavePlan}
            className={cx(
              'btn-lift btn-shine inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold shadow-2xs',
              isSaved
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border border-amber-300 bg-[#faf1e1] text-amber-950 hover:bg-amber-100',
            )}
          >
            {isSaved ? <BookmarkCheck className="size-4" /> : <BookmarkPlus className="size-4" />}
            {isSaved ? 'Saved Plan' : 'Save to Planned'}
          </button>
          <button
            type="button"
            onClick={onCopy}
            className="btn-lift inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#e3d9c6] bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-[#faf4ea]"
          >
            {copied ? <Check className="size-4 text-emerald-600" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? t.copied : t.copy}
          </button>
          <button
            type="button"
            onClick={onTogglePin}
            aria-pressed={isPinned}
            className={cx(
              'btn-lift inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold',
              isPinned
                ? 'border-cyan-300 bg-cyan-50 text-cyan-900'
                : 'border-[#e3d9c6] bg-white text-slate-700 hover:bg-cyan-50/50',
            )}
          >
            <Pin className="size-4" aria-hidden="true" />
            {isPinned ? t.pinned : t.pin}
          </button>
        </div>
      </article>
    </RevealOnScroll>
  )
}

export function PinnedFlashcards({ pinned, onUnpin }) {
  if (!pinned.length) return null
  return (
    <RevealOnScroll>
      <section aria-label="Pinned route summaries" className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <Pin className="size-3.5 text-blue-600" aria-hidden="true" />
          Pinned Flashcards ({pinned.length})
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pinned.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/50 p-3 text-xs">
              <div className="flex flex-col gap-1">
                <p className="font-semibold text-slate-900">{item.headline}</p>
                <p className="font-mono text-[11px] text-slate-600">{item.metaLine}</p>
              </div>
              <button
                type="button"
                onClick={() => onUnpin(item.id)}
                aria-label="Unpin flashcard"
                className="rounded-md p-1 text-blue-700 hover:bg-blue-100"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </RevealOnScroll>
  )
}

/* ------------------------------------------------------------------ */
/* Conflict banner                                                     */
/* ------------------------------------------------------------------ */

export function ConflictBanner({ conflict, onApply }) {
  return (
    <section role="alert" className="reveal-visible flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50/90 p-5 text-amber-950 sm:flex-row sm:items-start">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
        <TriangleAlert className="size-5" aria-hidden="true" />
      </span>
      <div className="flex flex-1 flex-col gap-3">
        <div>
          <h2 className="font-semibold">{conflict.title}</h2>
          <p className="mt-1 text-sm text-amber-900/80">{conflict.detail}</p>
        </div>
        {conflict.actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {conflict.actions.map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={() => onApply?.(action.patch)}
                className="btn-lift inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800"
              >
                {action.label}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Route cards                                                         */
/* ------------------------------------------------------------------ */

function HaltBadge({ halts }) {
  if (halts === 0) return <Badge tone="indigo">Direct</Badge>
  return <Badge tone="neutral">{`${halts}-Halt`}</Badge>
}

function BufferBadge({ mins, minBuffer }) {
  const safe = mins >= minBuffer
  return (
    <Badge tone={safe ? 'good' : 'warn'}>
      <Clock className="size-3" aria-hidden="true" />
      {`${duration(mins)} buffer`}
      <span className="sr-only">{safe ? '(safe)' : '(tight)'}</span>
    </Badge>
  )
}

function LegRow({ leg, index }) {
  return (
    <li className="relative flex gap-3 pb-4">
      <span className="relative z-10 mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-700 font-mono text-[10px] font-semibold text-white">
        {`L${index + 1}`}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate text-sm font-semibold text-slate-900">
          <span className="font-mono">{leg.trainNo}</span> {leg.trainName}
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span>
            <span className="font-semibold text-slate-800">{leg.from}</span> <Time value={leg.dep} />
          </span>
          <ArrowRight className="size-3" aria-hidden="true" />
          <span>
            <span className="font-semibold text-slate-800">{leg.to}</span> <Time value={leg.arr} />
          </span>
          <span>{`· ${duration(leg.arr - leg.dep)}`}</span>
          <span>{`· ${leg.seatsAvailable} seats`}</span>
          {leg.delay > 0 && <Badge tone="danger" className="py-0">{`+${leg.delay}m delay`}</Badge>}
        </div>
      </div>
    </li>
  )
}

function JunctionRow({ buffer, minBuffer }) {
  return (
    <li className="relative flex gap-3 pb-4">
      <span className="relative z-10 mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-amber-500 bg-white">
        <span className="size-2 rounded-full bg-amber-500" aria-hidden="true" />
      </span>
      <div className="flex flex-1 flex-wrap items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <span className="font-semibold text-slate-800">{`Halt at ${buffer.stationName}`}</span>
        <BufferBadge mins={buffer.mins} minBuffer={minBuffer} />
        {buffer.incomingDelay > 0 && (
          <span className="text-slate-500">{`${duration(buffer.scheduled)} scheduled − ${buffer.incomingDelay}m incoming delay`}</span>
        )}
      </div>
    </li>
  )
}

export function ConnectionTimeline({ route, minBuffer }) {
  const items = []
  route.legs.forEach((leg, i) => {
    items.push(<LegRow key={`leg-${i}`} leg={leg} index={i} />)
    if (route.buffers[i]) items.push(<JunctionRow key={`halt-${i}`} buffer={route.buffers[i]} minBuffer={minBuffer} />)
  })
  return (
    <ol aria-label="Connection timeline" className="relative before:absolute before:bottom-6 before:left-3 before:top-3 before:w-px before:-translate-x-1/2 before:bg-slate-200">
      {items}
    </ol>
  )
}

function RouteCard({ route, rank, filters, isSaved, onSavePlan }) {
  const first = route.legs[0]
  const title = route.halts === 0 ? `${first.trainName}` : route.legs.map((l) => l.trainName.split(' ')[0]).join(' → ') + ' connection'
  const numbers = route.legs.map((l) => l.trainNo).join(' + ')

  return (
    <RevealOnScroll delayMs={Math.min(rank * 60, 240)}>
      <article
        className={cx(
          'flex flex-col gap-4 rounded-2xl border bg-white/95 p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md',
          rank === 0 ? 'border-blue-300 ring-1 ring-blue-100' : 'border-slate-200/90',
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {rank === 0 && <Badge tone="warn">Top pick</Badge>}
              <HaltBadge halts={route.halts} />
              <Badge tone="neutral">
                <span className="font-mono">{route.travelClass}</span> {CLASS_NAMES[route.travelClass] ?? route.travelClass}
              </Badge>
              <Badge tone="good">{`${route.minSeats} seats`}</Badge>
            </div>
            <h3 className="text-pretty text-base font-bold text-slate-900">
              <span className="font-mono text-blue-700">{numbers}</span> <span>{title}</span>
            </h3>
          </div>
          <div className="text-right">
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900">{inr(route.fare)}</p>
            <p className="text-xs text-slate-500">
              {route.passengerCount > 1 ? `for ${route.passengerCount} (${inr(route.farePerPerson)}/ea)` : 'total fare'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-sm">
          <div>
            <p className="text-xs text-slate-500">Departs {route.legs[0].from}</p>
            <Time value={route.dep} className="text-lg font-bold text-slate-900" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Effective arrival {route.legs[route.legs.length - 1].to}</p>
            <div className="flex flex-wrap items-baseline gap-1.5">
              <Time value={route.effectiveArr} className="text-lg font-bold text-slate-900" />
              {route.arrivalDelay > 0 && (
                <>
                  <span className="font-mono text-xs text-slate-400 line-through">{clock(route.arr).time}</span>
                  <Badge tone="danger" className="py-0">{`+${route.arrivalDelay}m delay`}</Badge>
                </>
              )}
            </div>
          </div>
          <div>
            <p className="text-xs text-slate-500">Journey</p>
            <p className="text-lg font-bold text-slate-900">{duration(route.duration)}</p>
          </div>
        </div>

        {route.halts > 0 ? (
          <ConnectionTimeline route={route} minBuffer={filters.minBuffer} />
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-800">{first.fromName}</span>
            <ArrowRight className="size-3" aria-hidden="true" />
            <span className="font-semibold text-slate-800">{first.toName}</span>
            <span>{`· ${first.km.toLocaleString('en-IN')} km · no connections`}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap gap-2">
            {route.buffers.map((b) => (
              <BufferBadge key={b.station} mins={b.mins} minBuffer={filters.minBuffer} />
            ))}
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-500">
              <Info className="size-3" aria-hidden="true" />
              Read-only IRCTC Estimate
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSavePlan(route)}
            className={cx(
              'btn-lift inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold',
              isSaved
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100',
            )}
          >
            {isSaved ? <BookmarkCheck className="size-3.5" /> : <BookmarkPlus className="size-3.5" />}
            {isSaved ? 'Saved in Planned' : 'Save Train Plan'}
          </button>
        </div>
      </article>
    </RevealOnScroll>
  )
}

export function RouteList({ routes, filters, trip, rawCount, savedRouteIds, onSavePlan }) {
  return (
    <section aria-labelledby="results-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="results-title" className="text-lg font-bold text-slate-900">
          {`${routes.length} route${routes.length === 1 ? '' : 's'} · ${trip.origin} → ${trip.destination}`}
        </h2>
        <p className="text-xs text-slate-500">{`${rawCount - routes.length} hidden by filters`}</p>
      </div>
      {routes.map((route, i) => (
        <RouteCard
          key={route.id}
          route={route}
          rank={i}
          filters={filters}
          isSaved={savedRouteIds.has(route.id)}
          onSavePlan={onSavePlan}
        />
      ))}
      <p className="text-xs leading-relaxed text-slate-500">
        Timings, fares and delays are indicative planning estimates. Always confirm on the official IRCTC / NTES schedule — Vani Yatra is read-only and does not sell tickets.
      </p>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* User Journey Hub: Planned Trains, History, Previous Journeys        */
/* ------------------------------------------------------------------ */

export function JourneyHubSection({
  tab,
  user,
  onOpenAuth,
  history,
  plannedTrains,
  previousJourneys,
  onRerunHistory,
  onDeleteHistory,
  onCompletePlan,
  onDeletePlan,
  onRepeatPrevious,
  onAddPrevious,
}) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [formState, setFormState] = useState({
    origin: 'SBC',
    destination: 'NDLS',
    journeyDate: '2026-11-15',
    trainNo: '12627',
    trainName: 'Karnataka Express',
    travelClass: '3A',
    fare: 2150,
    passengerCount: 1,
  })

  if (!user) {
    return (
      <RevealOnScroll className="rounded-3xl border border-slate-200 bg-white/95 p-8 text-center shadow-sm">
        <div className="mx-auto flex max-w-md flex-col items-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <LogIn className="size-7" />
          </span>
          <h2 className="text-xl font-bold text-slate-900">Sign in to view your Journey Portal</h2>
          <p className="text-sm text-slate-600">
            Save planned trains, browse your voice/text search history, and track previous journeys across sessions. You can also try the 1-click Demo Traveler account.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="btn-lift inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"
          >
            <LogIn className="size-4" />
            Open Login Portal
          </button>
        </div>
      </RevealOnScroll>
    )
  }

  if (tab === 'planned') {
    return (
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Planned Trains</h2>
            <p className="text-xs text-slate-500">Upcoming journeys you saved from recommendations</p>
          </div>
          <Badge tone="indigo">{plannedTrains.length} saved</Badge>
        </div>

        {plannedTrains.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center text-sm text-slate-500">
            No planned trains saved yet. Search a route and click &ldquo;Save Train Plan&rdquo; on any route card.
          </div>
        ) : (
          <div className="grid gap-4">
            {plannedTrains.map((item, idx) => (
              <RevealOnScroll key={item.id} delayMs={idx * 50}>
                <article className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="indigo">
                          <Calendar className="size-3" />
                          {item.journeyDate}
                        </Badge>
                        <Badge tone="neutral">{item.route.travelClass}</Badge>
                        <Badge tone={item.route.halts === 0 ? 'good' : 'warn'}>
                          {item.route.halts === 0 ? 'Direct' : `${item.route.halts}-Halt`}
                        </Badge>
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-slate-900">
                        {item.origin} → {item.destination}{' '}
                        <span className="font-mono text-sm font-semibold text-blue-700">
                          ({item.route.legs.map((l) => l.trainNo).join(' + ')})
                        </span>
                      </h3>
                      {item.notes && <p className="text-xs text-slate-500">{item.notes}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-2xl font-bold text-slate-900">{inr(item.route.fare)}</p>
                      <p className="text-xs text-slate-500">
                        {duration(item.route.duration)} · {item.route.passengerCount} pax
                      </p>
                    </div>
                  </div>

                  {item.route.halts > 0 && <ConnectionTimeline route={item.route} minBuffer={90} />}

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onCompletePlan(item.id)}
                      className="btn-lift inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="size-3.5" />
                      Mark Journey Completed
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlan(item.id)}
                      className="btn-lift inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="size-3.5" />
                      Remove
                    </button>
                  </div>
                </article>
              </RevealOnScroll>
            ))}
          </div>
        )}
      </section>
    )
  }

  if (tab === 'history') {
    return (
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Search History</h2>
            <p className="text-xs text-slate-500">Your recent voice &amp; text route queries</p>
          </div>
          <Badge tone="indigo">{history.length} searches</Badge>
        </div>

        {history.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center text-sm text-slate-500">
            No search history recorded yet. Plan a train route to populate your history.
          </div>
        ) : (
          <div className="grid gap-3">
            {history.map((item, idx) => (
              <RevealOnScroll key={item.id} delayMs={idx * 40}>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xs">
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {item.origin} → {item.destination}
                      </span>
                      <Badge tone="neutral">{item.date}</Badge>
                      <Badge tone="indigo">{item.travelClass}</Badge>
                      <Badge tone="good">{inr(item.budget)} cap</Badge>
                    </div>
                    <p className="truncate text-xs text-slate-500">&ldquo;{item.query}&rdquo;</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRerunHistory(item)}
                      className="btn-lift inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      <Search className="size-3.5" />
                      Re-run Search
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHistory(item.id)}
                      aria-label="Delete history item"
                      className="btn-lift rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        )}
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Previous Journeys</h2>
          <p className="text-xs text-slate-500">Completed trips &amp; one-tap repeat planning</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="btn-lift inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"
        >
          <Plus className="size-3.5" />
          Log Past Journey
        </button>
      </div>

      {showAddForm && (
        <form
          className="reveal-visible grid gap-3 rounded-2xl border border-blue-200 bg-white p-4 shadow-xs sm:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault()
            onAddPrevious({
              ...formState,
              fare: Number(formState.fare) || 1000,
              passengerCount: Number(formState.passengerCount) || 1,
              halts: 0,
              duration: 720,
            })
            setShowAddForm(false)
          }}
        >
          <input
            value={formState.origin}
            onChange={(e) => setFormState((s) => ({ ...s, origin: e.target.value.toUpperCase() }))}
            placeholder="Origin (e.g. SBC)"
            className={selectClass}
            required
          />
          <input
            value={formState.destination}
            onChange={(e) => setFormState((s) => ({ ...s, destination: e.target.value.toUpperCase() }))}
            placeholder="Dest (e.g. NDLS)"
            className={selectClass}
            required
          />
          <input
            value={formState.trainNo}
            onChange={(e) => setFormState((s) => ({ ...s, trainNo: e.target.value }))}
            placeholder="Train No"
            className={selectClass}
            required
          />
          <input
            value={formState.trainName}
            onChange={(e) => setFormState((s) => ({ ...s, trainName: e.target.value }))}
            placeholder="Train Name"
            className={selectClass}
            required
          />
          <input
            type="date"
            value={formState.journeyDate}
            onChange={(e) => setFormState((s) => ({ ...s, journeyDate: e.target.value }))}
            className={selectClass}
            required
          />
          <select
            value={formState.travelClass}
            onChange={(e) => setFormState((s) => ({ ...s, travelClass: e.target.value }))}
            className={selectClass}
          >
            <option value="SL">SL</option>
            <option value="3A">3A</option>
            <option value="2A">2A</option>
            <option value="CC">CC</option>
          </select>
          <input
            type="number"
            min={100}
            value={formState.fare}
            onChange={(e) => setFormState((s) => ({ ...s, fare: Number(e.target.value) }))}
            placeholder="Fare INR"
            className={selectClass}
          />
          <button type="submit" className="btn-lift rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800">
            Save Journey
          </button>
        </form>
      )}

      {previousJourneys.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center text-sm text-slate-500">
          No previous journeys yet. Complete a planned train or log a past journey above.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {previousJourneys.map((item, idx) => (
            <RevealOnScroll key={item.id} delayMs={idx * 50}>
              <article className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="good">Completed</Badge>
                      <Badge tone="neutral">{item.journeyDate}</Badge>
                      <Badge tone="indigo">{item.travelClass}</Badge>
                    </div>
                    <h3 className="mt-2 font-bold text-slate-900">
                      {item.origin} → {item.destination}
                    </h3>
                    <p className="text-xs text-slate-600">
                      <span className="font-mono font-semibold text-blue-700">{item.trainNo}</span> · {item.trainName}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-lg font-bold text-slate-900">{inr(item.fare)}</p>
                    <p className="text-[11px] text-slate-500">{item.passengerCount} pax</p>
                  </div>
                </div>
                <div className="flex justify-end border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => onRepeatPrevious(item)}
                    className="btn-lift inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                  >
                    <RotateCcw className="size-3.5" />
                    Plan This Trip Again
                  </button>
                </div>
              </article>
            </RevealOnScroll>
          ))}
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Loading + empty states                                              */
/* ------------------------------------------------------------------ */

export function ResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Planning routes" className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <div className="h-80 animate-pulse rounded-3xl border border-cyan-100 bg-cyan-50/70" />
      <div className="flex flex-col gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl border border-[#e3d9c6] bg-[#fffdf9]" />
        ))}
      </div>
    </div>
  )
}

export function EmptyState({ language }) {
  const items =
    language === 'hi-IN'
      ? [
          { title: 'बोलें और AI से बात करें', body: 'English, Hindi या किसी भी भारतीय भाषा में बोलें — AI उसी भाषा में जवाब देगा।' },
          { title: 'मल्टी-हॉल्ट कनेक्शन', body: 'जंक्शन पर बफर समय के साथ 3 हॉल्ट तक के विकल्प।' },
          { title: 'यात्रा पोर्टल और फ्लैशकार्ड', body: 'अपनी योजनाएँ सेव करें, इतिहास देखें और सारांश पिन करें या सुनें।' },
        ]
      : [
          { title: 'Conversational AI Voice', body: 'Speak in English, Hindi, or any of the 22 Indian languages — Vani Yatra replies in your language.' },
          { title: 'Multi-halt connections', body: 'Up to 3 junction halts with delay-aware layover buffers.' },
          { title: 'Traveler Portal & Flashcard', body: 'Save planned trains, revisit search history, track past journeys, and pin visual summaries.' },
        ]
  return (
    <section aria-label="How it works" className="grid gap-4 sm:grid-cols-3">
      {items.map((item, i) => (
        <RevealOnScroll key={item.title} delayMs={i * 80}>
          <div className="flex h-full flex-col gap-2 rounded-2xl border border-cyan-200/75 bg-gradient-to-br from-[#fffdf9]/95 to-[#f5fbfd]/90 p-5 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300 hover:shadow-md hover:shadow-cyan-900/5">
            <span className="font-mono text-xs font-bold text-cyan-700">{`0${i + 1}`}</span>
            <h2 className="font-bold text-slate-900">{item.title}</h2>
            <p className="text-sm leading-relaxed text-slate-600">{item.body}</p>
          </div>
        </RevealOnScroll>
      ))}
    </section>
  )
}
