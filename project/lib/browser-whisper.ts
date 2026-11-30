'use client'

let cachedTranscriber: ((audio: Float32Array, options?: Record<string, unknown>) => Promise<{ text?: string }>) | null = null
let loadingPromise: Promise<(audio: Float32Array, options?: Record<string, unknown>) => Promise<{ text?: string }>> | null = null

export async function decodeAudioTo16kHz(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer()
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new AudioCtx()
  try {
    if (ctx.state === 'suspended') await ctx.resume()
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0))
    const targetRate = 16000
    const targetLength = Math.max(1, Math.ceil(decoded.duration * targetRate))
    const offline = new OfflineAudioContext(1, targetLength, targetRate)
    const src = offline.createBufferSource()
    src.buffer = decoded
    src.connect(offline.destination)
    src.start(0)
    const rendered = await offline.startRendering()
    return rendered.getChannelData(0)
  } finally {
    await ctx.close().catch(() => {})
  }
}

function encodeFloat32ToWavBlob(samples: Float32Array, sampleRate = 16000): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true) // PCM
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, samples.length * 2, true)

  let offset = 44
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

export async function prepareWavForUpload(blob: Blob): Promise<{ wavBlob: Blob; peak: number; durationSec: number }> {
  try {
    const pcm = await decodeAudioTo16kHz(blob)
    let peak = 0
    for (let i = 0; i < pcm.length; i++) {
      const a = Math.abs(pcm[i])
      if (a > peak) peak = a
    }
    return {
      wavBlob: encodeFloat32ToWavBlob(pcm, 16000),
      peak,
      durationSec: pcm.length / 16000,
    }
  } catch {
    // Fallback to raw recorded blob if decodeAudioData isn't supported for this codec
    return { wavBlob: blob, peak: 1, durationSec: 1 }
  }
}

async function getWhisperPipeline(onStatus?: (msg: string) => void) {
  if (cachedTranscriber) return cachedTranscriber
  if (!loadingPromise) {
    loadingPromise = (async () => {
      onStatus?.('Loading on-device Whisper AI speech model (first run only)…')
      const dynamicImport = new Function('url', 'return import(url)') as (url: string) => Promise<{
        pipeline: (task: string, model: string, opts?: Record<string, unknown>) => Promise<
          (audio: Float32Array, options?: Record<string, unknown>) => Promise<{ text?: string }>
        >
        env: { allowLocalModels: boolean }
      }>
      const mod = await dynamicImport('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0/dist/transformers.min.js')
      mod.env.allowLocalModels = false
      const pipe = await mod.pipeline('automatic-speech-recognition', 'onnx-community/whisper-tiny', {
        dtype: 'q8',
      })
      cachedTranscriber = pipe
      return pipe
    })().catch((err) => {
      loadingPromise = null
      throw err
    })
  }
  return loadingPromise
}

export async function transcribeAudioInBrowser(
  blob: Blob,
  language: 'en-IN' | 'hi-IN',
  onStatus?: (msg: string) => void,
): Promise<string> {
  const pcm = await decodeAudioTo16kHz(blob)
  const pipe = await getWhisperPipeline(onStatus)
  onStatus?.('Transcribing recorded audio with local Whisper AI…')
  const lang = language === 'hi-IN' ? 'hindi' : 'english'
  const out = await pipe(pcm, { language: lang, task: 'transcribe' })
  return (out?.text ?? '').trim()
}
