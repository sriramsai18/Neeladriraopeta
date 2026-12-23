import { useEffect, useRef, useState } from 'react'
import { rangoliCanvas } from '../lib/rangoli.js'
import { prepareSound } from '../lib/sound.js'
import { setState, useStore } from '../lib/store.js'
import './splash.css'

/* ---------- Marigold and mango-leaf garland, drawn to fit any width ---------- */
function marigold(size, deep, bright) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const g = c.getContext('2d')
  g.translate(size / 2, size / 2)
  ;[[0.48, 15, 0.13, deep], [0.38, 13, 0.125, bright], [0.27, 10, 0.12, deep], [0.17, 7, 0.1, bright]].forEach(([r, n, petal, color], ring) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.35
      g.beginPath()
      g.ellipse(Math.cos(a) * (r - petal) * size, Math.sin(a) * (r - petal) * size, petal * 1.15 * size, petal * size, a, 0, 7)
      g.fillStyle = color
      g.fill()
      g.lineWidth = size * 0.012
      g.strokeStyle = 'rgba(150,50,0,.35)'
      g.stroke()
    }
  })
  return c
}
function leaf(g, x, y, length, angle) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  const w = length * 0.17
  const fill = g.createLinearGradient(-w, 0, w, 0)
  fill.addColorStop(0, '#2f7d2c')
  fill.addColorStop(0.5, '#5fae3c')
  fill.addColorStop(1, '#256a26')
  g.beginPath()
  g.moveTo(0, 0)
  g.bezierCurveTo(w * 1.5, length * 0.25, w * 1.2, length * 0.7, 0, length)
  g.bezierCurveTo(-w * 1.2, length * 0.7, -w * 1.5, length * 0.25, 0, 0)
  g.fillStyle = fill
  g.fill()
  g.strokeStyle = '#1d5520'
  g.lineWidth = Math.max(0.7, length * 0.012)
  g.stroke()
  g.beginPath()
  g.moveTo(0, length * 0.04)
  g.lineTo(0, length * 0.92)
  g.strokeStyle = 'rgba(205,235,150,.75)'
  g.stroke()
  g.restore()
}
function bell(g, x, y, s) {
  const gold = g.createLinearGradient(x - s, 0, x + s, 0)
  ;[[0, '#a8690f'], [0.35, '#ffe08a'], [0.6, '#e0a52a'], [1, '#8f560a']].forEach(([at, c]) => gold.addColorStop(at, c))
  g.fillStyle = gold
  g.beginPath()
  g.moveTo(x - s * 0.3, y)
  g.bezierCurveTo(x - s * 0.75, y + s * 0.3, x - s * 0.6, y + s * 1.1, x - s, y + s * 1.5)
  g.lineTo(x + s, y + s * 1.5)
  g.bezierCurveTo(x + s * 0.6, y + s * 1.1, x + s * 0.75, y + s * 0.3, x + s * 0.3, y)
  g.fill()
  g.beginPath()
  g.arc(x, y + s * 1.68, s * 0.24, 0, 7)
  g.fill()
}
function drawGarland(canvas) {
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  const k = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = w * k
  canvas.height = h * k
  const g = canvas.getContext('2d')
  g.scale(k, k)
  const s = Math.max(h < 110 ? 12 : 17, Math.min(34, w / 38, h / 7)) // one flower
  const sprites = [marigold(Math.ceil(s * k * 1.15), '#f39a06', '#ffd21f'), marigold(Math.ceil(s * k * 1.15), '#dd4a08', '#ff8a1c')]
  let turn = 0
  const flower = (x, y, z = 1) => g.drawImage(sprites[turn++ % 2], x - (s * z * 1.15) / 2, y - (s * z * 1.15) / 2, s * z * 1.15, s * z * 1.15)
  for (let x = s * 0.6; x < w; x += s * 0.92) leaf(g, x, s * 0.5, s * (2.35 + 0.35 * Math.sin(x)), Math.sin(x * 1.7) * 0.16)
  const swags = Math.max(2, Math.round(w / (s * 9.5)))
  const span = w / swags
  for (const depth of [3.7, 2.55])
    for (let i = 0; i < swags; i++) {
      const n = Math.round((span / s) * 1.18 + depth * 0.7)
      for (let j = 0; j <= n; j++) flower((i + j / n) * span, s * 0.75 + Math.sin((j / n) * Math.PI) * depth * s, 0.94)
    }
  const drop = (x, count, ring = true) => {
    for (let i = 0; i < count; i++) flower(x, s * (1.1 + i * 0.93))
    const y = s * (0.75 + count * 0.93)
    leaf(g, x, y, s * 1.2, 0.5)
    leaf(g, x, y, s * 1.2, -0.5)
    if (ring) bell(g, x, y + s * 0.35, s * 0.52)
  }
  const long = Math.max(4, Math.floor(h / s - 3.4))
  for (let i = 1; i < swags; i++) drop(i * span, Math.min(5, long), i % 2 === 0)
  for (const [i, x] of [s * 0.7, s * 1.95].entries()) for (const at of [x, w - x]) drop(at, i ? Math.max(3, Math.round(long * 0.66)) : long)
  for (let x = s * 0.4; x < w + s; x += s * 0.8) flower(x, s * 0.5, 1.06)
}
function Garland() {
  const ref = useRef()
  useEffect(() => {
    const draw = () => ref.current && drawGarland(ref.current)
    draw()
    const watch = new ResizeObserver(draw)
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [])
  return <canvas ref={ref} className="garland" aria-hidden="true" />
}

/* ---------- Sugarcane, pots, lamp, kites ---------- */
const STALKS = [{ x: 88, lean: 9, top: 214 }, { x: 128, lean: -3, top: 176 }, { x: 160, lean: -13, top: 226 }]
const LEAVES = [
  'M0 0C-14-70-62-120-132-128C-78-104-34-66-10 0Z', 'M0 0C-4-90-34-150-86-186C-46-140-20-84-10 0Z', 'M0 0C6-92 20-160 56-206C34-140 24-80 12 0Z', 'M0 0C18-72 66-116 138-116C84-94 40-56 12 0Z',
  'M0 0C-30-30-88-34-128 6C-86-10-40-4-8 8Z', 'M0 0C32-26 92-22 126 24C86 2 42 0 8 8Z', 'M0 0C-2-100-6-160-22-214C6-160 12-90 8 0Z',
]
function Cane({ side }) {
  return (
    <svg className={`cane ${side}`} viewBox="0 0 260 640" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id={`stem-${side}`}><stop offset="0" stopColor="#4a1838" /><stop offset=".35" stopColor="#a4527c" /><stop offset=".6" stopColor="#7c2f56" /><stop offset="1" stopColor="#3d122e" /></linearGradient>
        <linearGradient id={`blade-${side}`} x2="1" y2="1"><stop offset="0" stopColor="#9acb45" /><stop offset="1" stopColor="#2f7a2b" /></linearGradient>
      </defs>
      {STALKS.map(({ x, lean, top }, i) => (
        <g key={i} transform={`rotate(${lean} ${x} 640)`}>
          <g transform={`translate(${x} ${top})`} fill={`url(#blade-${side})`} stroke="#2a6426" strokeWidth="1.6" strokeLinejoin="round">{LEAVES.map((d, j) => (j + i) % 4 !== 3 && <path key={j} d={d} />)}</g>
          <rect x={x - 11} y={top - 4} width="22" height={640 - top} rx="4" fill={`url(#stem-${side})`} />
          {Array.from({ length: 8 }, (_, j) => top + 40 + j * 54).filter((y) => y < 632).map((y) => <path key={y} d={`M${x - 12.5} ${y}q12.5 5 25 0v6q-12.5 5-25 0z`} fill="#ecd9a6" stroke="#7a5a2a" strokeWidth=".8" />)}
        </g>
      ))}
      <path d="M78 470q44 16 92 0M76 480q46 17 95 0M78 490q44 16 92 0" fill="none" stroke="#e23a1c" strokeWidth="6" strokeLinecap="round" />
      <path d="M164 480q18 10 14 36M168 482q26 4 28 28" fill="none" stroke="#ffc21a" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
function Pot({ side }) {
  const id = `clay-${side}`
  return (
    <svg className={`pot ${side}`} viewBox="0 0 250 200" aria-hidden="true">
      <defs><linearGradient id={id}><stop offset="0" stopColor="#7c3514" /><stop offset=".4" stopColor="#d27a3c" /><stop offset="1" stopColor="#6d2c10" /></linearGradient></defs>
      <ellipse cx="112" cy="188" rx="104" ry="10" fill="rgba(110,30,0,.28)" />
      <path d="M58 62C20 92 26 176 84 186H122C180 176 186 92 148 62Z" fill={`url(#${id})`} stroke="#5a230b" strokeWidth="2" />
      <path d="M42 100q61 20 122 0M34 134q69 24 138 0" fill="none" stroke="#ffd45a" strokeWidth="3.5" />
      <path d="M38 118l11 9 11-6 12 9 12-6 12 8 12-6 12 6 12-8 12 5 12-9 11 4 10-9" fill="none" stroke="#fff3c9" strokeWidth="3" strokeLinejoin="round" />
      {[52, 78, 104, 130, 154].map((x) => <circle key={x} cx={x} cy={150 + Math.abs(104 - x) * -0.05} r="4.5" fill="#3f9a4a" />)}
      <path d="M54 62q49 15 98 0l-5-15q-44 12-88 0z" fill={`url(#${id})`} stroke="#5a230b" strokeWidth="2" />
      <path d="M56 48C60 24 76 26 84 18C98 6 112 14 120 18C138 20 148 32 150 48C146 56 146 70 140 76C134 70 136 60 130 57C106 62 78 60 56 48Z" fill="#fffdf4" stroke="#e8dcc0" strokeWidth="1.5" />
      <g>
        <path d="M206 186h34l-10-9h-14zM219 118h8v60h-8zM198 108q25 20 50 0l-6 14q-19 10-38 0z" fill="#e6ab2e" stroke="#8a570c" strokeWidth="1.5" />
        {[202, 223, 244].map((x, i) => <path key={x} className="flame" style={{ animationDelay: `${i * -0.35}s` }} d={`M${x} ${i === 1 ? 74 : 86}q9 13 0 ${i === 1 ? 32 : 22}q-9-9 0-${i === 1 ? 32 : 22}z`} fill="#fff0a0" stroke="#ff8a1c" strokeWidth="2.5" />)}
      </g>
      <path d="M150 170h44q-3 18-22 18t-22-18z" fill="#a4562a" stroke="#5a230b" strokeWidth="1.5" /><path d="M151 170q21-24 42 0z" fill={side === 'left' ? '#ffc21a' : '#d3122e'} />
    </svg>
  )
}
const Kite = ({ side, a, b }) => (
  <svg className={`skite ${side}`} viewBox="0 0 80 130" aria-hidden="true">
    <path d="M40 4 74 40 40 80 6 40Z" fill={a} /><path d="M40 4 74 40H40ZM40 80 6 40H40Z" fill={b} /><path d="M40 4V80M6 40Q40 18 74 40" fill="none" stroke="#5a1a08" strokeWidth="1.6" />
    <path d="M40 80q14 12 0 24t6 24M40 80q-16 14-8 30" fill="none" stroke={a} strokeWidth="2.6" strokeLinecap="round" />
  </svg>
)
const Flourish = () => (
  <svg className="flourish" viewBox="0 0 300 30" aria-hidden="true"><path d="M4 15H96M204 15H296M150 4l5 9-5 9-5-9zM142 14c-8-14-26-12-26 0s16 11 15 2M158 14c8-14 26-12 26 0s-16 11-15 2" fill="none" stroke="#b5301a" strokeWidth="3" strokeLinecap="round" /></svg>
)
function Rangoli() {
  const ref = useRef()
  useEffect(() => {
    const art = rangoliCanvas(0, 640)
    ref.current.getContext('2d').drawImage(art, 0, 0)
  }, [])
  return <div className="floor" aria-hidden="true"><canvas ref={ref} width="640" height="640" /></div>
}

/** The Telugu title is as big as the screen allows, whatever its font turns out to measure. */
function Title() {
  const telugu = useRef()
  useEffect(() => {
    const el = telugu.current
    const fit = () => {
      el.style.setProperty('--fit', 1)
      el.style.setProperty('--fit', Math.min(1, (el.parentElement.parentElement.clientWidth - 36) / el.offsetWidth))
    }
    fit()
    document.fonts?.ready.then(fit)
    document.fonts?.addEventListener?.('loadingdone', fit)
    window.addEventListener('resize', fit)
    return () => {
      document.fonts?.removeEventListener?.('loadingdone', fit)
      window.removeEventListener('resize', fit)
    }
  }, [])
  return (
    <h1>
      <span ref={telugu} className="te" lang="te"><b data-t="నీలాద్రిరావుపేట">నీలాద్రిరావుపేట</b> <b data-t="సంక్రాంతి సంబరాలు">సంక్రాంతి సంబరాలు</b></span>
      <span className="en"><b data-t="Neeladriraopeta">Neeladriraopeta</b> <b data-t="Sankranti Sambaralu">Sankranti Sambaralu</b></span>
    </h1>
  )
}

const STAYS = 3500 // milliseconds before it fades into the village
const FADES = 1000 // matches splash.css

/** The opening screen: a Sankranti banner that fades into the overview by itself. A tap goes in sooner. */
export default function Splash() {
  const entered = useStore((s) => s.entered)
  const [gone, setGone] = useState(false)
  const enter = () => setState({ entered: true })
  useEffect(prepareSound, [])
  useEffect(() => {
    const timer = setTimeout(entered ? () => setGone(true) : enter, entered ? FADES : STAYS)
    return () => clearTimeout(timer)
  }, [entered])
  if (gone) return null
  return (
    <section className="splash" data-leaving={entered} aria-label="Welcome" onClick={enter}>
      <div className="rays" aria-hidden="true" />
      <Kite side="left" a="#d8401f" b="#ffc21a" />
      <Kite side="right" a="#2f86b8" b="#ffd55a" />
      <Rangoli />
      <Cane side="left" />
      <Cane side="right" />
      <Pot side="left" />
      <Pot side="right" />
      <Garland />
      <div className="welcome">
        <Flourish />
        <Title />
        <Flourish />
      </div>
    </section>
  )
}
