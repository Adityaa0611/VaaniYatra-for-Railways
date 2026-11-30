'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { prepareWavForUpload, transcribeAudioInBrowser } from '@/lib/browser-whisper'
import { getLanguageInfo } from '@/lib/indian-languages'
import {
  applySafeDefaults,
  buildPlanText,
  buildSummary,
  computeConflict,
  DEFAULT_FILTERS,
  EMPTY_TRIP,
  generateRoutes,
  matchesRoute,
  SAMPLE_QUERIES,
  sortRoutes,
  STATIONS,
} from '@/lib/rail-engine'
import {
  AISettingsModal,
  AmbientBackdrop,
  AppHeader,
  AuthPortalModal,
  ConflictBanner,
  ConstraintPills,
  EmptyState,
  FilterBar,
  JourneyHubSection,
  PinnedFlashcards,
  ResultsSkeleton,
  RouteList,
  ScrollProgressAndTop,
  SummaryFlashcard,
  VoiceHero,
} from './components'

const PLAN_API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/plan'
const VOICE_API_URL = '/api/voice-agent'
const HEALTH_API_URL = '/api/health'
const API_TIMEOUT_MS = 4500

export default function App() {
  const [activeTab, setActiveTab] = useState('planner')
  const [language, setLanguage] = useState('auto')
  const [replyLanguage, setReplyLanguage] = useState('en-IN')
  const [localizedSummary, setLocalizedSummary] = useState(null)
  const [query, setQuery] = useState('')
  const [transcript, setTranscript] = useState('')
  const [listening, setListening] = useState(false)
  const [processingVoice, setProcessingVoice] = useState(false)
  const [processingLabel, setProcessingLabel] = useState('')
  const [speechSupported, setSpeechSupported] = useState(true)
  const [speechError, setSpeechError] = useState(null)
  const [securityNotice, setSecurityNotice] = useState(null)
  const [lowConfidenceConfirmations, setLowConfidenceConfirmations] = useState([])
  const [micLevel, setMicLevel] = useState(0)
  const [micDevices, setMicDevices] = useState([])
  const [selectedMicId, setSelectedMicId] = useState('')
  const [autoVoiceLoop, setAutoVoiceLoop] = useState(true)

  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [trip, setTrip] = useState(EMPTY_TRIP)
  const [confirmed, setConfirmed] = useState({})
  const [missingSlots, setMissingSlots] = useState([])
  const [expectedSlot, setExpectedSlot] = useState(null)
  const [quickReplies, setQuickReplies] = useState([])
  const [conversation, setConversation] = useState([])

  const [rawRoutes, setRawRoutes] = useState([])
  const [status, setStatus] = useState('idle')
  const [source, setSource] = useState(null)
  const [parseError, setParseError] = useState(null)
  const [speaking, setSpeaking] = useState(false)
  const [copied, setCopied] = useState(false)
  const [pinnedSummaries, setPinnedSummaries] = useState([])

  // Auth & Traveler Journey Hub state
  const [user, setUser] = useState(null)
  const [history, setHistory] = useState([])
  const [plannedTrains, setPlannedTrains] = useState([])
  const [previousJourneys, setPreviousJourneys] = useState([])
  const [authOpen, setAuthOpen] = useState(false)

  const [serverProviders, setServerProviders] = useState({
    gemini: false,
    openai: false,
    groq: false,
    activeProvider: 'local',
  })
  const [customOverride, setCustomOverride] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const recognitionRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const mediaStreamRef = useRef(null)
  const audioContextRef = useRef(null)
  const rafRef = useRef(null)
  const srPulseTimerRef = useRef(null)
  const audioChunksRef = useRef([])
  const latestTranscriptRef = useRef('')
  const webSpeechErrorRef = useRef(null)
  const forceRecorderModeRef = useRef(false)
  const isStoppingRef = useRef(false)
  const autoListenTimerRef = useRef(null)
  const isFollowUpListenRef = useRef(false)
  const mountedRef = useRef(true)

  const effectiveProvider = customOverride?.apiKey ? customOverride.provider : serverProviders.activeProvider

  const stateRef = useRef({
    trip,
    filters,
    confirmed,
    expectedSlot,
    conversation,
    language,
    replyLanguage,
    autoVoiceLoop,
    customOverride,
    effectiveProvider,
    user,
  })
  stateRef.current = {
    trip,
    filters,
    confirmed,
    expectedSlot,
    conversation,
    language,
    replyLanguage,
    autoVoiceLoop,
    customOverride,
    effectiveProvider,
    user,
  }

  const syncUserAccount = useCallback((u) => {
    setUser(u)
    setHistory(u?.history || [])
    setPlannedTrains(u?.plannedTrains || [])
    setPreviousJourneys(u?.previousJourneys || [])
  }, [])

  useEffect(() => {
    mountedRef.current = true
    const hasMedia = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
    const hasSR = typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
    setSpeechSupported(hasMedia || hasSR)

    try {
      const saved = sessionStorage.getItem('vani_ai_override')
      if (saved) setCustomOverride(JSON.parse(saved))
    } catch {
      // ignore storage errors
    }

    fetch(HEALTH_API_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && mountedRef.current) {
          setServerProviders({
            gemini: Boolean(data.gemini),
            openai: Boolean(data.openai),
            groq: Boolean(data.groq),
            activeProvider: data.activeProvider || 'local',
          })
        }
      })
      .catch(() => {})

    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user && mountedRef.current) syncUserAccount(data.user)
      })
      .catch(() => {})

    if (navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          if (!mountedRef.current) return
          setMicDevices(devices.filter((d) => d.kind === 'audioinput'))
        })
        .catch(() => {})
    }

    return () => {
      mountedRef.current = false
      clearTimeout(autoListenTimerRef.current)
      clearInterval(srPulseTimerRef.current)
      cancelAnimationFrame(rafRef.current)
      recognitionRef.current?.abort()
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop())
      audioContextRef.current?.close().catch(() => {})
      window.speechSynthesis?.cancel()
    }
  }, [syncUserAccount])

  const saveCustomKey = useCallback((next) => {
    setCustomOverride(next)
    try {
      if (next) sessionStorage.setItem('vani_ai_override', JSON.stringify(next))
      else sessionStorage.removeItem('vani_ai_override')
    } catch {
      // ignore
    }
  }, [])

  const speakText = useCallback((text, lang, onDone) => {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
    if (!synth || !text) {
      onDone?.()
      return
    }
    synth.cancel()
    let finished = false
    let watchdog = null
    const finish = () => {
      if (finished) return
      finished = true
      clearTimeout(watchdog)
      if (mountedRef.current) setSpeaking(false)
      onDone?.()
    }

    setTimeout(() => {
      if (!mountedRef.current) return
      const utterance = new SpeechSynthesisUtterance(text)
      const langInfo = getLanguageInfo(lang)
      const candidates = [lang, ...langInfo.ttsFallbackCodes].filter((c) => c && c !== 'auto')
      const voices = synth.getVoices()
      let chosenVoice = null
      for (const code of candidates) {
        chosenVoice =
          voices.find((v) => v.lang.toLowerCase() === code.toLowerCase()) ??
          voices.find((v) => v.lang.toLowerCase().startsWith(code.slice(0, 2).toLowerCase()))
        if (chosenVoice) break
      }
      utterance.lang = chosenVoice?.lang || (lang === 'auto' ? 'hi-IN' : lang)
      utterance.rate = 0.98
      if (chosenVoice) utterance.voice = chosenVoice
      utterance.onend = finish
      utterance.onerror = finish
      // Watchdog in case Chromium drops utterance.onend
      watchdog = setTimeout(finish, Math.max(4500, text.length * 90))
      setSpeaking(true)
      synth.speak(utterance)
    }, 60)
  }, [])

  const recordSearchHistory = useCallback(async (nextTrip, nextFilters, text) => {
    if (!stateRef.current.user || !nextTrip.origin || !nextTrip.destination) return
    try {
      const res = await fetch('/api/user/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          op: 'ADD_HISTORY',
          entry: {
            query: text || `${nextTrip.origin} to ${nextTrip.destination}`,
            origin: nextTrip.origin,
            destination: nextTrip.destination,
            date: nextTrip.date || 'tomorrow',
            travelClass: nextFilters.travelClass || 'ALL',
            passengerCount: nextTrip.passengerCount || 1,
            budget: nextFilters.budget || 5000,
          },
        }),
      })
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.history) && mountedRef.current) setHistory(data.history)
      }
    } catch {
      // ignore history sync errors
    }
  }, [])

  const executeSearch = useCallback(
    async (nextTrip, nextFilters, text = '', action = 'SEARCH_ROUTES') => {
      setTrip(nextTrip)
      setFilters(nextFilters)
      if (!nextTrip.origin || !nextTrip.destination) {
        setRawRoutes([])
        setStatus('done')
        setSource(null)
        setParseError(
          stateRef.current.language === 'hi-IN'
            ? 'कहाँ से और कहाँ तक जाना है, यह समझ नहीं आया। जैसे: "बेंगलुरु से दिल्ली"।'
            : 'Could not detect both an origin and destination. Try e.g. "Bengaluru to New Delhi".',
        )
        return []
      }

      setParseError(null)
      setStatus('loading')
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS)

      let routes = []
      let usedSource = 'api'
      try {
        const res = await fetch(PLAN_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action,
            query: text,
            trip: nextTrip,
            filters: {
              ...nextFilters,
              origin: nextTrip.origin,
              destination: nextTrip.destination,
              via: nextTrip.via,
              date: nextTrip.date,
              passengerCount: nextTrip.passengerCount ?? 1,
            },
            language: stateRef.current.language,
          }),
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`Backend responded ${res.status}`)
        const data = await res.json()
        if (!Array.isArray(data?.routes)) throw new Error('Backend response missing routes[]')
        routes = data.routes
        usedSource = data.source || 'api'
      } catch {
        routes = generateRoutes(nextTrip)
        usedSource = 'mock'
      } finally {
        clearTimeout(timer)
        if (mountedRef.current) {
          setRawRoutes(routes)
          setSource(usedSource)
          setStatus('done')
          recordSearchHistory(nextTrip, nextFilters, text)
        }
      }
      return routes
    },
    [recordSearchHistory],
  )

  const skipFollowUpRef = useRef(null)

  const cleanupAudioHardware = useCallback(() => {
    clearInterval(srPulseTimerRef.current)
    srPulseTimerRef.current = null
    cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    setMicLevel(0)

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null
        recognitionRef.current.onerror = null
        recognitionRef.current.onresult = null
        recognitionRef.current.abort()
      } catch {
        // ignore
      }
      recognitionRef.current = null
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop())
      mediaStreamRef.current = null
    }

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
  }, [])

  const processVoiceTurnRef = useRef(null)

  const startRecorderCapture = useCallback(
    async (streamAlreadyOpen) => {
      const hasMedia = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
      if (!hasMedia) {
        setSpeechError('Microphone capture is not available in this browser.')
        setListening(false)
        return
      }

      let stream = streamAlreadyOpen
      if (!stream) {
        try {
          const audioConstraints = selectedMicId
            ? { deviceId: { exact: selectedMicId }, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
            : { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
          stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints })
          mediaStreamRef.current = stream
          navigator.mediaDevices
            .enumerateDevices()
            .then((devices) => {
              if (mountedRef.current) setMicDevices(devices.filter((d) => d.kind === 'audioinput'))
            })
            .catch(() => {})
        } catch (err) {
          const name = err?.name || ''
          if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
            setSpeechError('Microphone permission was blocked. Allow mic access in the browser address bar.')
          } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
            setSpeechError('No microphone device found. Check your Windows Sound input device.')
          } else {
            setSpeechError(`Could not access microphone (${err?.message || name || 'error'}).`)
          }
          setListening(false)
          return
        }
      }

      setListening(true)
      const startTimestamp = Date.now()
      let hadSpeech = false
      let lastSpeechAt = Date.now()
      let warnedLowInput = false

      if (typeof AudioContext !== 'undefined') {
        try {
          const audioCtx = new AudioContext()
          if (audioCtx.state === 'suspended') {
            await audioCtx.resume()
          }
          audioContextRef.current = audioCtx
          const sourceNode = audioCtx.createMediaStreamSource(stream)
          const analyser = audioCtx.createAnalyser()
          analyser.fftSize = 256
          sourceNode.connect(analyser)
          const dataArray = new Uint8Array(analyser.frequencyBinCount)

          const tick = () => {
            if (!mountedRef.current || isStoppingRef.current) return
            analyser.getByteTimeDomainData(dataArray)
            let sumSq = 0
            for (let i = 0; i < dataArray.length; i++) {
              const norm = (dataArray[i] - 128) / 128
              sumSq += norm * norm
            }
            const rms = Math.sqrt(sumSq / dataArray.length)
            setMicLevel(Math.min(1, rms * 8))

            const now = Date.now()
            if (rms > 0.01) {
              hadSpeech = true
              lastSpeechAt = now
              setSpeechError(null)
            }

            if (!hadSpeech && !warnedLowInput && now - startTimestamp > 4000 && rms < 0.0012) {
              warnedLowInput = true
              setSpeechError('Mic is connected, but no sound is detected — check if your mic is muted or choose another mic above.')
            }

            if (
              isFollowUpListenRef.current &&
              !hadSpeech &&
              stateRef.current.trip.origin &&
              stateRef.current.trip.destination &&
              now - startTimestamp > 5000
            ) {
              isStoppingRef.current = true
              setListening(false)
              cleanupAudioHardware()
              skipFollowUpRef.current?.()
              return
            }

            if (hadSpeech && now - startTimestamp > 1600 && now - lastSpeechAt > 2100) {
              stopListeningRef.current?.()
              return
            }

            rafRef.current = requestAnimationFrame(tick)
          }
          rafRef.current = requestAnimationFrame(tick)
        } catch {
          // ignore
        }
      }

      if (typeof MediaRecorder !== 'undefined') {
        try {
          const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
          const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m))
          const recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream)
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data)
          }
          mediaRecorderRef.current = recorder
          recorder.start(250)
        } catch {
          mediaRecorderRef.current = null
        }
      }
    },
    [cleanupAudioHardware, selectedMicId],
  )

  const startListening = useCallback(
    async (isFollowUp = false) => {
      clearTimeout(autoListenTimerRef.current)
      window.speechSynthesis?.cancel()
      setSpeaking(false)
      setSpeechError(null)
      latestTranscriptRef.current = ''
      webSpeechErrorRef.current = null
      audioChunksRef.current = []
      isStoppingRef.current = false
      isFollowUpListenRef.current = isFollowUp
      setTranscript('')

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setSpeechError('Microphone requires a secure origin. Open http://localhost:3000 or HTTPS.')
        return
      }

      const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
      const useCloudOrForcedRecorder = stateRef.current.effectiveProvider !== 'local' || forceRecorderModeRef.current || !SR

      if (useCloudOrForcedRecorder) {
        await startRecorderCapture(null)
        return
      }

      // Dedicated SpeechRecognition path in Chrome/Edge (without holding a competing getUserMedia lock!)
      setListening(true)
      let hadResult = false
      let srFinished = false
      const srStartAt = Date.now()

      srPulseTimerRef.current = setInterval(() => {
        if (!mountedRef.current || isStoppingRef.current) return
        setMicLevel((prev) => (hadResult ? 0.35 + Math.random() * 0.45 : 0.14 + Math.random() * 0.14))
        if (
          isFollowUpListenRef.current &&
          !hadResult &&
          stateRef.current.trip.origin &&
          stateRef.current.trip.destination &&
          Date.now() - srStartAt > 4800
        ) {
          isStoppingRef.current = true
          setListening(false)
          cleanupAudioHardware()
          skipFollowUpRef.current?.()
        }
      }, 150)

      const recognition = new SR()
      recognition.lang = stateRef.current.language === 'auto' ? 'en-IN' : stateRef.current.language
      recognition.interimResults = true
      recognition.continuous = true
      recognition.maxAlternatives = 1

      recognition.onsoundstart = () => {
        hadResult = true
      }
      recognition.onspeechstart = () => {
        hadResult = true
      }

      recognition.onresult = (event) => {
        let finalText = ''
        let interim = ''
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i]
          if (res.isFinal) finalText += res[0].transcript + ' '
          else interim += res[0].transcript
        }
        const combined = (finalText + interim).trim()
        latestTranscriptRef.current = combined
        setTranscript(combined)
        if (combined) {
          hadResult = true
          setSpeechError(null)
        }
      }

      recognition.onerror = async (event) => {
        webSpeechErrorRef.current = event.error
        if (event.error === 'not-allowed') {
          isStoppingRef.current = true
          setListening(false)
          cleanupAudioHardware()
          setSpeechError('Microphone permission was blocked. Allow mic access in the browser address bar.')
          return
        }

        // If browser SpeechRecognition fails (network/service-not-allowed/audio-capture),
        // seamlessly switch to MediaRecorder + on-device Whisper AI!
        if (!isStoppingRef.current && ['network', 'service-not-allowed', 'audio-capture', 'not-found'].includes(event.error)) {
          forceRecorderModeRef.current = true
          srFinished = true
          clearInterval(srPulseTimerRef.current)
          srPulseTimerRef.current = null
          try {
            recognition.onend = null
            recognition.abort()
          } catch {
            // ignore
          }
          recognitionRef.current = null
          await startRecorderCapture(null)
        }
      }

      recognition.onend = () => {
        if (srFinished) return
        srFinished = true
        clearInterval(srPulseTimerRef.current)
        srPulseTimerRef.current = null
        setMicLevel(0)
        recognitionRef.current = null
        const captured = latestTranscriptRef.current.trim()

        if (isStoppingRef.current) {
          setListening(false)
          if (captured) {
            processVoiceTurnRef.current?.({ audioBlob: null, text: captured })
          } else {
            // If browser SpeechRecognition ended with empty text, switch to MediaRecorder + Whisper AI for next tap
            forceRecorderModeRef.current = true
            setSpeechError('Browser SpeechRecognition returned empty text — switched mic to On-Device Whisper AI mode. Tap the mic and speak again.')
          }
        } else {
          // SR timed out naturally on pause
          isStoppingRef.current = true
          setListening(false)
          if (captured) {
            processVoiceTurnRef.current?.({ audioBlob: null, text: captured })
          } else if (isFollowUpListenRef.current && stateRef.current.trip.origin && stateRef.current.trip.destination) {
            skipFollowUpRef.current?.()
          } else {
            forceRecorderModeRef.current = true
            setSpeechError('No speech text received from browser recognizer — switched mic to On-Device Whisper AI mode. Tap the mic and speak again.')
          }
        }
      }

      recognitionRef.current = recognition
      try {
        recognition.start()
      } catch {
        forceRecorderModeRef.current = true
        clearInterval(srPulseTimerRef.current)
        await startRecorderCapture(null)
      }
    },
    [cleanupAudioHardware, startRecorderCapture],
  )

  const stopListening = useCallback(() => {
    if (isStoppingRef.current) return
    isStoppingRef.current = true
    setListening(false)

    // Path A: MediaRecorder is active
    const recorder = mediaRecorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      const capturedText = latestTranscriptRef.current.trim()
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm'
        const blob = audioChunksRef.current.length ? new Blob(audioChunksRef.current, { type: mime }) : null
        mediaRecorderRef.current = null
        cleanupAudioHardware()
        processVoiceTurnRef.current?.({ audioBlob: blob, text: capturedText })
      }
      try {
        recorder.stop()
      } catch {
        mediaRecorderRef.current = null
        cleanupAudioHardware()
        processVoiceTurnRef.current?.({ audioBlob: null, text: capturedText })
      }
      return
    }

    // Path B: SpeechRecognition is active — call stop() and let onend flush final result!
    const sr = recognitionRef.current
    if (sr) {
      try {
        sr.stop()
      } catch {
        const capturedText = latestTranscriptRef.current.trim()
        cleanupAudioHardware()
        if (capturedText) processVoiceTurnRef.current?.({ audioBlob: null, text: capturedText })
      }
      // Safety fallback in case browser never fires onend within 900ms
      setTimeout(() => {
        if (recognitionRef.current === sr) {
          const captured = latestTranscriptRef.current.trim()
          cleanupAudioHardware()
          if (captured) processVoiceTurnRef.current?.({ audioBlob: null, text: captured })
        }
      }, 900)
      return
    }

    cleanupAudioHardware()
  }, [cleanupAudioHardware])

  const stopListeningRef = useRef(stopListening)
  stopListeningRef.current = stopListening

  const submitVoiceOrTextTurn = useCallback(
    async ({ audioBlob = null, text = '', conversational = true }) => {
      let cleanText = text.trim()

      // If we have an audioBlob, no live transcript yet, and no cloud API key,
      // transcribe locally in the browser using On-Device Whisper AI!
      if (audioBlob && audioBlob.size > 0 && !cleanText && stateRef.current.effectiveProvider === 'local') {
        setProcessingVoice(true)
        setSpeechError(null)
        try {
          cleanText = await transcribeAudioInBrowser(audioBlob, stateRef.current.language, setProcessingLabel)
          setProcessingLabel('')
          if (cleanText) {
            setTranscript(cleanText)
          }
        } catch (err) {
          setProcessingLabel('')
          setProcessingVoice(false)
          setSpeechError(
            `Local Whisper transcription failed (${err?.message || 'network/audio error'}). Check internet for initial model load, add a Gemini/Groq key, or type below.`,
          )
          return
        }
      }

      if (!audioBlob && !cleanText) {
        setSpeechError('No speech was captured. Tap the mic, speak clearly, and tap Stop.')
        return
      }

      setSpeechError(null)
      setSecurityNotice(null)
      setParseError(null)
      setProcessingVoice(true)
      setProcessingLabel('Analyzing route details with AI…')

      const s = stateRef.current
      const baseTrip = conversational ? s.trip : EMPTY_TRIP
      const baseFilters = conversational ? s.filters : { ...DEFAULT_FILTERS, sort: s.filters.sort }
      const baseConfirmed = conversational ? s.confirmed : {}
      const nextExpected = conversational ? s.expectedSlot : null

      let result = null
      try {
        let res
        if (audioBlob && audioBlob.size > 0 && s.effectiveProvider !== 'local') {
          setProcessingLabel('Converting voice to text with AI…')
          const { wavBlob, peak } = await prepareWavForUpload(audioBlob)
          if (peak < 0.003 && !cleanText) {
            setProcessingVoice(false)
            setProcessingLabel('')
            setSpeechError('Microphone recorded near-silence — please unmute your mic, speak closer, or pick another microphone above.')
            return
          }
          const form = new FormData()
          const uploadName = wavBlob.type.includes('wav') ? 'voice.wav' : 'voice.webm'
          form.append('audio', wavBlob, uploadName)
          form.append(
            'meta',
            JSON.stringify({
              transcript: cleanText,
              language: s.language,
              previousLanguage: conversational ? s.replyLanguage : undefined,
              trip: baseTrip,
              filters: baseFilters,
              confirmed: baseConfirmed,
              expectedSlot: nextExpected,
              history: s.conversation,
              overrideApiKey: s.customOverride,
            }),
          )
          res = await fetch(VOICE_API_URL, { method: 'POST', body: form })
        } else {
          res = await fetch(VOICE_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              transcript: cleanText,
              language: s.language,
              previousLanguage: conversational ? s.replyLanguage : undefined,
              trip: baseTrip,
              filters: baseFilters,
              confirmed: baseConfirmed,
              expectedSlot: nextExpected,
              history: s.conversation,
              overrideApiKey: s.customOverride,
            }),
          })
        }
        if (!res.ok) throw new Error(`Voice API returned ${res.status}`)
        result = await res.json()
      } catch (err) {
        setSpeechError(err?.message || 'Failed to process voice input.')
        setProcessingVoice(false)
        setProcessingLabel('')
        return
      }

      if (!mountedRef.current) return
      setProcessingVoice(false)
      setProcessingLabel('')

      const flags = result?.securityFlags || {}
      const notices = []
      if (flags.injectionDetected) notices.push('Prompt/speech injection pattern stripped')
      if (flags.piiRedacted) notices.push('Sensitive PII redacted')
      if (flags.bookingBlocked) notices.push('Booking/payment request blocked (read-only planner)')
      if (notices.length) setSecurityNotice(`Guardrail active: ${notices.join(' · ')}.`)

      const finalTranscript = (result?.transcript || cleanText).trim()
      if (!finalTranscript) {
        setSpeechError('Could not detect clear words in your audio. Speak closer to the mic or type below.')
        return
      }

      if (result.warning) setSpeechError(result.warning)

      const targetLang = result.detectedLanguage || (s.language === 'auto' ? 'en-IN' : s.language)
      setReplyLanguage(targetLang)
      setTranscript(finalTranscript)
      setQuery(finalTranscript)
      setLowConfidenceConfirmations(result.lowConfidenceConfirmations || [])

      if (!conversational && result.trip.origin && result.trip.destination) {
        const sampleTrip = {
          ...result.trip,
          date: result.trip.date || 'tomorrow',
          passengerCount: result.trip.passengerCount || 1,
        }
        setConfirmed({ travelClass: true })
        setMissingSlots([])
        setExpectedSlot(null)
        setQuickReplies([])
        setConversation([
          { role: 'user', text: finalTranscript },
          { role: 'assistant', text: result.assistantMessage },
        ])
        await executeSearch(sampleTrip, result.filters, finalTranscript, 'SEARCH_ROUTES')
        return
      }

      setTrip(result.trip)
      setFilters(result.filters)
      setConfirmed(result.confirmed || {})
      setMissingSlots(result.missingSlots || [])
      setExpectedSlot(result.nextSlot || null)
      setQuickReplies(result.quickReplies || [])
      setConversation((prev) => [
        ...(conversational ? prev : []),
        { role: 'user', text: finalTranscript },
        { role: 'assistant', text: result.assistantMessage },
      ])

      const hasLowConf = (result.lowConfidenceConfirmations || []).length > 0
      if (result.readyToSearch && !hasLowConf) {
        const routes = await executeSearch(result.trip, result.filters, finalTranscript, 'SEARCH_ROUTES')
        if (s.autoVoiceLoop && routes.length > 0) {
          const visible = sortRoutes(
            routes.filter((r) => matchesRoute(r, result.filters)),
            result.filters.sort,
            result.trip.via,
          )
          let sum = buildSummary(visible, result.filters, result.trip, targetLang)
          if (sum && targetLang !== 'en-IN' && targetLang !== 'hi-IN') {
            try {
              const locRes = await fetch('/api/localize-summary', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ summary: sum, language: targetLang, overrideApiKey: s.customOverride }),
              })
              if (locRes.ok) {
                const locData = await locRes.json()
                if (locData?.localized) {
                  sum = locData.localized
                  setLocalizedSummary(sum)
                }
              }
            } catch {
              // keep default summary
            }
          }
          if (sum) speakText(sum.speech, targetLang)
        } else if (s.autoVoiceLoop) {
          speakText(result.assistantMessage, targetLang)
        }
      } else if (s.autoVoiceLoop && !hasLowConf) {
        speakText(result.assistantMessage, targetLang, () => {
          if (mountedRef.current && stateRef.current.autoVoiceLoop) {
            autoListenTimerRef.current = setTimeout(() => {
              if (mountedRef.current && stateRef.current.autoVoiceLoop) startListening(true)
            }, 350)
          }
        })
      }
    },
    [executeSearch, speakText, startListening],
  )

  processVoiceTurnRef.current = ({ audioBlob, text }) => {
    submitVoiceOrTextTurn({ audioBlob, text, conversational: true })
  }

  const submitText = useCallback(
    (text, opts = { conversational: true }) => {
      clearTimeout(autoListenTimerRef.current)
      window.speechSynthesis?.cancel()
      setSpeaking(false)
      submitVoiceOrTextTurn({ text, conversational: opts.conversational ?? true })
    },
    [submitVoiceOrTextTurn],
  )

  const toggleListening = useCallback(() => {
    clearTimeout(autoListenTimerRef.current)
    if (listening) stopListening()
    else startListening(false)
  }, [listening, startListening, stopListening])

  const resetConversation = useCallback(() => {
    clearTimeout(autoListenTimerRef.current)
    if (listening) stopListening()
    window.speechSynthesis?.cancel()
    setSpeaking(false)
    setTrip(EMPTY_TRIP)
    setFilters(DEFAULT_FILTERS)
    setConfirmed({})
    setMissingSlots([])
    setExpectedSlot(null)
    setQuickReplies([])
    setConversation([])
    setLowConfidenceConfirmations([])
    setSecurityNotice(null)
    setQuery('')
    setTranscript('')
    setSpeechError(null)
    setParseError(null)
    setRawRoutes([])
    setStatus('idle')
    setSource(null)
  }, [listening, stopListening])

  const skipFollowUpWithDefaults = useCallback(async () => {
    clearTimeout(autoListenTimerRef.current)
    window.speechSynthesis?.cancel()
    setSpeaking(false)
    const s = stateRef.current
    if (!s.trip.origin || !s.trip.destination) return
    const defaulted = applySafeDefaults(s.trip, s.filters)
    setTrip(defaulted.trip)
    setFilters(defaulted.filters)
    setConfirmed(defaulted.confirmed)
    setMissingSlots([])
    setExpectedSlot(null)
    setQuickReplies([])
    setConversation((prev) => [
      ...prev,
      {
        role: 'assistant',
        text:
          s.language === 'hi-IN'
            ? 'सुरक्षित डिफ़ॉल्ट लागू किए गए (कल, कोई भी क्लास, 1 यात्री, 90m बफर) — ट्रेनें खोज रहा हूँ।'
            : 'Applied safe defaults (tomorrow, any class, 1 passenger, 90m buffer, multi-halt allowed) — searching routes.',
      },
    ])
    await executeSearch(defaulted.trip, defaulted.filters, query, 'SKIP_FOLLOWUP')
  }, [executeSearch, query])

  skipFollowUpRef.current = skipFollowUpWithDefaults

  const quickSearchNow = useCallback(async () => {
    await skipFollowUpWithDefaults()
  }, [skipFollowUpWithDefaults])

  const confirmStation = useCallback(
    async (conf) => {
      const updatedTrip = { ...trip, [conf.field]: conf.candidateCode }
      setTrip(updatedTrip)
      setLowConfidenceConfirmations((prev) => prev.filter((c) => c.field !== conf.field))
      if (updatedTrip.origin && updatedTrip.destination && missingSlots.length === 0) {
        await executeSearch(updatedTrip, filters, query, 'SEARCH_ROUTES')
      }
    },
    [trip, missingSlots.length, executeSearch, filters, query],
  )

  const dismissStationConf = useCallback((field) => {
    setTrip((prev) => ({ ...prev, [field]: null }))
    setLowConfidenceConfirmations((prev) => prev.filter((c) => c.field !== field))
  }, [])

  const changeLanguage = useCallback(
    (lang) => {
      clearTimeout(autoListenTimerRef.current)
      if (listening) stopListening()
      window.speechSynthesis?.cancel()
      setSpeaking(false)
      setLanguage(lang)
    },
    [listening, stopListening],
  )

  const updateFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }, [])

  const resetFilters = useCallback(() => {
    setFilters((prev) => ({ ...DEFAULT_FILTERS, sort: prev.sort }))
  }, [])

  const clearTripField = useCallback((key) => {
    setTrip((prev) => ({ ...prev, [key]: null }))
  }, [])

  const applyFix = useCallback(
    (patch) => {
      executeSearch(trip, { ...filters, ...patch }, query, 'REFINE_FILTERS')
    },
    [executeSearch, trip, filters, query],
  )

  const visibleRoutes = useMemo(
    () => sortRoutes(rawRoutes.filter((r) => matchesRoute(r, filters)), filters.sort, trip.via),
    [rawRoutes, filters, trip.via],
  )

  const conflict = useMemo(
    () => (status === 'done' && rawRoutes.length > 0 && visibleRoutes.length === 0 ? computeConflict(rawRoutes, filters) : null),
    [status, rawRoutes, visibleRoutes.length, filters],
  )

  const effectiveReplyLang = language !== 'auto' ? language : replyLanguage

  const summary = useMemo(
    () => buildSummary(visibleRoutes, filters, trip, effectiveReplyLang),
    [visibleRoutes, filters, trip, effectiveReplyLang],
  )

  useEffect(() => {
    setLocalizedSummary(null)
    if (!summary || effectiveReplyLang === 'en-IN' || effectiveReplyLang === 'hi-IN') return
    let cancelled = false
    fetch('/api/localize-summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        summary,
        language: effectiveReplyLang,
        overrideApiKey: customOverride,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.localized) setLocalizedSummary(data.localized)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [summary, effectiveReplyLang, customOverride])

  const displaySummary = localizedSummary || summary

  const isPinned = Boolean(displaySummary && pinnedSummaries.some((p) => p.id === displaySummary.id))

  const savedRouteIds = useMemo(() => new Set(plannedTrains.map((p) => p.route.id)), [plannedTrains])

  const handleSavePlan = useCallback(
    async (route) => {
      if (!route || !trip.origin || !trip.destination) return
      if (!user) {
        setAuthOpen(true)
        return
      }
      try {
        const res = await fetch('/api/user/trips', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            op: 'SAVE_PLAN',
            plan: {
              origin: trip.origin,
              destination: trip.destination,
              journeyDate: trip.date || 'tomorrow',
              route,
              notes: trip.via ? `Via ${trip.via}` : undefined,
            },
          }),
        })
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data.plannedTrains)) setPlannedTrains(data.plannedTrains)
        }
      } catch {
        // ignore
      }
    },
    [trip, user],
  )

  const handleLogout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    syncUserAccount(null)
  }, [syncUserAccount])

  const handleDeleteHistory = useCallback(async (id) => {
    const res = await fetch('/api/user/trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'DELETE_HISTORY', id }),
    })
    if (res.ok) {
      const data = await res.json()
      setHistory(data.history || [])
    }
  }, [])

  const handleCompletePlan = useCallback(async (id) => {
    const res = await fetch('/api/user/trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'COMPLETE_PLAN', id }),
    })
    if (res.ok) {
      const data = await res.json()
      setPlannedTrains(data.plannedTrains || [])
      setPreviousJourneys(data.previousJourneys || [])
    }
  }, [])

  const handleDeletePlan = useCallback(async (id) => {
    const res = await fetch('/api/user/trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'DELETE_PLAN', id }),
    })
    if (res.ok) {
      const data = await res.json()
      setPlannedTrains(data.plannedTrains || [])
    }
  }, [])

  const handleAddPrevious = useCallback(async (journey) => {
    const res = await fetch('/api/user/trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'ADD_PREVIOUS', journey }),
    })
    if (res.ok) {
      const data = await res.json()
      setPreviousJourneys(data.previousJourneys || [])
    }
  }, [])

  const handleRerunHistory = useCallback(
    async (item) => {
      setActiveTab('planner')
      setQuery(item.query)
      setTranscript(item.query)
      const nextTrip = {
        origin: item.origin,
        destination: item.destination,
        via: null,
        date: item.date,
        passengerCount: item.passengerCount,
      }
      const nextFilters = {
        ...DEFAULT_FILTERS,
        travelClass: item.travelClass,
        budget: item.budget,
      }
      setConfirmed({ travelClass: true })
      await executeSearch(nextTrip, nextFilters, item.query, 'SEARCH_ROUTES')
    },
    [executeSearch],
  )

  const handleRepeatPrevious = useCallback(
    async (item) => {
      setActiveTab('planner')
      const nextQuery = `${item.origin} to ${item.destination} tomorrow in ${item.travelClass} for ${item.passengerCount}`
      setQuery(nextQuery)
      setTranscript(nextQuery)
      const nextTrip = {
        origin: item.origin,
        destination: item.destination,
        via: null,
        date: 'tomorrow',
        passengerCount: item.passengerCount,
      }
      const nextFilters = {
        ...DEFAULT_FILTERS,
        travelClass: item.travelClass,
      }
      setConfirmed({ travelClass: true })
      await executeSearch(nextTrip, nextFilters, nextQuery, 'SEARCH_ROUTES')
    },
    [executeSearch],
  )

  const togglePinSummary = useCallback(() => {
    if (!displaySummary) return
    setPinnedSummaries((prev) =>
      prev.some((p) => p.id === displaySummary.id)
        ? prev.filter((p) => p.id !== displaySummary.id)
        : [{ id: displaySummary.id, headline: displaySummary.headline, metaLine: displaySummary.metaLine }, ...prev],
    )
  }, [displaySummary])

  const speakSummary = useCallback(() => {
    const synth = window.speechSynthesis
    if (!synth || !displaySummary) return
    if (speaking) {
      synth.cancel()
      setSpeaking(false)
      return
    }
    speakText(displaySummary.speech, effectiveReplyLang)
  }, [displaySummary, effectiveReplyLang, speaking, speakText])

  const copyPlan = useCallback(async () => {
    const text = buildPlanText(displaySummary, trip)
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }, [displaySummary, trip])

  const hasSearched = status !== 'idle'
  const canQuickSearch = Boolean(trip.origin && trip.destination)

  return (
    <div className="relative min-h-dvh">
      <AmbientBackdrop />
      <ScrollProgressAndTop />
      <AppHeader
        language={language}
        onLanguageChange={changeLanguage}
        source={source}
        activeProvider={effectiveProvider}
        onOpenSettings={() => setSettingsOpen(true)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        user={user}
        counts={{
          planned: plannedTrains.length,
          history: history.length,
          previous: previousJourneys.length,
        }}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
      />

      <AuthPortalModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthSuccess={syncUserAccount} />

      <AISettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        serverProviders={serverProviders}
        customProvider={customOverride?.provider || 'gemini'}
        customKey={customOverride?.apiKey || ''}
        onSaveCustomKey={saveCustomKey}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-20 pt-6 sm:px-6">
        {activeTab !== 'planner' ? (
          <JourneyHubSection
            tab={activeTab}
            user={user}
            onOpenAuth={() => setAuthOpen(true)}
            history={history}
            plannedTrains={plannedTrains}
            previousJourneys={previousJourneys}
            onRerunHistory={handleRerunHistory}
            onDeleteHistory={handleDeleteHistory}
            onCompletePlan={handleCompletePlan}
            onDeletePlan={handleDeletePlan}
            onRepeatPrevious={handleRepeatPrevious}
            onAddPrevious={handleAddPrevious}
          />
        ) : (
          <>
            <VoiceHero
              language={effectiveReplyLang}
              listening={listening}
              processingVoice={processingVoice}
              processingLabel={processingLabel}
              speechSupported={speechSupported}
              speechError={speechError}
              securityNotice={securityNotice}
              lowConfidenceConfirmations={lowConfidenceConfirmations}
              onConfirmStation={confirmStation}
              onDismissStationConf={dismissStationConf}
              micLevel={micLevel}
              micDevices={micDevices}
              selectedMicId={selectedMicId}
              onSelectMic={setSelectedMicId}
              autoVoiceLoop={autoVoiceLoop}
              onToggleAutoVoiceLoop={() => {
                clearTimeout(autoListenTimerRef.current)
                setAutoVoiceLoop((v) => !v)
              }}
              transcript={transcript}
              onTranscriptChange={setTranscript}
              onToggleMic={toggleListening}
              query={query}
              onQueryChange={setQuery}
              onSubmit={submitText}
              onResetConversation={resetConversation}
              onSkipFollowUp={skipFollowUpWithDefaults}
              onQuickSearchNow={quickSearchNow}
              canQuickSearch={canQuickSearch}
              conversation={conversation}
              trip={trip}
              filters={filters}
              missingSlots={missingSlots}
              quickReplies={quickReplies}
              samples={SAMPLE_QUERIES[effectiveReplyLang] ?? SAMPLE_QUERIES['en-IN']}
              loading={status === 'loading'}
            />

            <PinnedFlashcards
              pinned={pinnedSummaries}
              onUnpin={(id) => setPinnedSummaries((prev) => prev.filter((p) => p.id !== id))}
            />

            {hasSearched && (
              <section aria-label="Search constraints and filters" className="flex flex-col gap-4">
                <ConstraintPills
                  trip={trip}
                  filters={filters}
                  defaults={DEFAULT_FILTERS}
                  stations={STATIONS}
                  onClearTrip={clearTripField}
                  onClearFilter={(key) => updateFilter(key, DEFAULT_FILTERS[key])}
                  onReset={resetFilters}
                />
                <FilterBar filters={filters} onChange={updateFilter} />
              </section>
            )}

            {parseError && <ConflictBanner conflict={{ title: parseError, detail: 'Speak or tap a quick reply above to set both stations.', actions: [] }} />}

            {status === 'loading' && <ResultsSkeleton />}

            {status === 'done' && !parseError && conflict && <ConflictBanner conflict={conflict} onApply={applyFix} />}

            {status === 'done' && !parseError && displaySummary && (
              <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
                <div className="lg:sticky lg:top-28">
                  <SummaryFlashcard
                    summary={displaySummary}
                    language={effectiveReplyLang}
                    speaking={speaking}
                    copied={copied}
                    isPinned={isPinned}
                    isSaved={savedRouteIds.has(displaySummary.best.id)}
                    onSpeak={speakSummary}
                    onCopy={copyPlan}
                    onTogglePin={togglePinSummary}
                    onSavePlan={() => handleSavePlan(displaySummary.best)}
                  />
                </div>
                <RouteList
                  routes={visibleRoutes}
                  filters={filters}
                  trip={trip}
                  rawCount={rawRoutes.length}
                  savedRouteIds={savedRouteIds}
                  onSavePlan={handleSavePlan}
                />
              </div>
            )}

            {status === 'idle' && <EmptyState language={language} />}
          </>
        )}
      </main>
    </div>
  )
}
