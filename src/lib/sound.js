// All sounds are made in the browser from noise and tones: nothing to download and nothing to license.
const RATE = 22050

function random(seed) {
  let a = seed
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0
    return a / 4294967296
  }
}
/** Folds the tail over the start so a loop has no seam. */
function seamless(data, fade) {
  const n = data.length - fade
  const out = data.slice(0, n)
  for (let i = 0; i < fade; i++) out[i] = data[i] * (i / fade) + data[n + i] * (1 - i / fade)
  return out
}
function level(data, peak) {
  let top = 0
  for (const v of data) top = Math.max(top, Math.abs(v))
  return data.map((v) => (v / (top || 1)) * peak)
}

/** A wood fire: a low breathing roar with snaps and pops over it. */
export function fireSound(seconds = 11) {
  const r = random(7)
  const n = Math.floor((seconds + 1) * RATE)
  const out = new Float32Array(n)
  let brown = 0
  let soft = 0
  let rumble = 0
  let hiss = 0
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1
    brown = (brown + w * 0.06) * 0.96
    soft += (brown - soft) * 0.2
    rumble += (soft - rumble) * 0.045 // taken back out: phone speakers cannot play it
    hiss += (w - hiss) * 0.35
    const t = i / RATE
    out[i] = ((soft - rumble * 0.85) * 1.7 + hiss * 0.022) * (0.75 + 0.25 * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1))
  }
  for (let t = 0; t < seconds + 0.9; t += -Math.log(1 - r()) / 17) {
    const start = Math.floor(t * RATE)
    const loud = 0.08 + r() ** 5 * 0.95
    const length = 40 + Math.floor(r() * 260 * loud + r() * 60)
    let last = 0
    for (let i = 0; i < length && start + i < n; i++) {
      const w = r() * 2 - 1
      out[start + i] += (w - last * 0.7) * loud * Math.exp((-i / length) * 5)
      last = w
    }
  }
  return level(seamless(out, RATE), 0.85)
}

/** Small birds in the trees: quick chirps and chatter with gaps between. Every note is short and falls in pitch, with no long whistles. */
export function birdSound(seconds = 13) {
  const r = random(21)
  const n = Math.floor((seconds + 1) * RATE)
  const out = new Float32Array(n)
  const chirp = (at, length, from, to, loud) => {
    const start = Math.floor(at * RATE)
    const count = Math.floor(length * RATE)
    let phase = 0
    for (let i = 0; i < count && start + i < n; i++) {
      const k = i / count
      phase += (2 * Math.PI * (from + (to - from) * k ** 0.7)) / RATE
      out[start + i] += (Math.sin(phase) + Math.sin(phase * 2) * 0.1) * Math.sin(Math.PI * k ** 0.6) * loud
    }
  }
  // Three birds at different distances, each with its own pitch and habits.
  for (const [pitch, loud, gap, most, first] of [[3500, 0.34, 1.5, 4, 0.15], [4500, 0.2, 1.1, 6, 0.7], [2900, 0.26, 2.3, 3, 1.6]]) {
    for (let t = first; t < seconds; t += gap * (0.5 + r() * 1.1)) {
      const calls = 1 + Math.floor(r() * most)
      for (let k = 0; k < calls; k++, t += 0.075 + r() * 0.08) {
        const f = pitch * (0.9 + r() * 0.24)
        chirp(t, 0.035 + r() * 0.035, f, f * (0.68 + r() * 0.16), loud * (0.6 + r() * 0.4))
      }
    }
  }
  const echo = Math.floor(0.11 * RATE)
  for (let i = n - 1; i >= echo; i--) out[i] += out[i - echo] * 0.12
  return level(seamless(out, RATE), 0.5)
}

/** Festival crackers: rattling strings and a few big single bangs, with an echo off the houses. */
export function crackerSound(seconds = 15) {
  const r = random(63)
  const n = Math.floor((seconds + 1) * RATE)
  const out = new Float32Array(n)
  const bang = (at, loud, decay, dull) => {
    const start = Math.floor(at * RATE)
    let low = 0
    for (let i = 0; i < decay * RATE * 5 && start + i < n; i++) {
      const w = r() * 2 - 1
      low += (w - low) * dull
      out[start + i] += (low * 1.8 + (i < 60 ? w * 0.8 : 0)) * loud * Math.exp(-i / (decay * RATE))
    }
  }
  for (const [start, count] of [[0.6, 34], [6.2, 22], [10.9, 40]]) {
    let t = start
    for (let k = 0; k < count; k++, t += 0.022 + r() * 0.055) bang(t, 0.22 + r() * 0.4, 0.012 + r() * 0.012, 0.65)
  }
  for (const t of [3.4, 4.9, 8.8, 9.5, 14.2]) bang(t, 0.95, 0.07, 0.16)
  for (const [delay, part] of [[0.13, 0.3], [0.29, 0.16]]) {
    const d = Math.floor(delay * RATE)
    for (let i = n - 1; i >= d; i--) out[i] += out[i - d] * part
  }
  return level(seamless(out, RATE), 0.9)
}

const SOURCES = { fire: [fireSound, 0.75], birds: [birdSound, 0.5], crackers: [crackerSound, 0.6] }
const made = {}
const data = (name) => (made[name] ??= SOURCES[name][0]())

/** Makes the sounds one at a time while the opening screen is up, so nothing stutters later. */
export function prepareSound() {
  const timers = Object.keys(SOURCES).map((name, i) => setTimeout(() => data(name), 500 + i * 350))
  return () => timers.forEach(clearTimeout)
}

let context = null
let output = null
const buffers = {}
const live = {} // what is sounding now: name -> { source, gain, level }

/** Browsers only allow sound after a tap or a key press, so this is called from the first one. */
export function startSound() {
  if (context) return void (context.state === 'suspended' && context.resume())
  const Context = window.AudioContext ?? window.webkitAudioContext
  if (!Context) return
  try {
    context = new Context()
  } catch {
    return
  }
  output = context.createDynamicsCompressor()
  output.connect(context.destination)
  context.resume()
  document.addEventListener('visibilitychange', () => (document.hidden ? context.suspend() : context.resume()))
}

function begin(name) {
  if (!buffers[name]) {
    const samples = data(name)
    buffers[name] = context.createBuffer(1, samples.length, RATE)
    buffers[name].getChannelData(0).set(samples)
  }
  const source = context.createBufferSource()
  Object.assign(source, { buffer: buffers[name], loop: true })
  const gain = context.createGain()
  gain.gain.value = 0
  source.connect(gain).connect(output)
  source.start()
  return { source, gain, level: 0 }
}

/** Only the sounds named here play. Any other fades out in half a second and is stopped for good, not left running silently. */
export function setSounds(levels) {
  if (!context) return
  const now = context.currentTime
  for (const [name, [, volume]] of Object.entries(SOURCES)) {
    const wanted = levels[name] ?? 0
    if (wanted > 0) {
      const sound = (live[name] ??= begin(name))
      if (Math.abs(sound.level - wanted) < 0.03) continue
      sound.level = wanted
      sound.gain.gain.setTargetAtTime(wanted * volume, now, 0.3)
    } else if (live[name]) {
      const { source, gain } = live[name]
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(0, now, 0.13)
      source.stop(now + 0.7)
      delete live[name]
    }
  }
}
