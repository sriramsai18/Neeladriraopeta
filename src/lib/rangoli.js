import * as THREE from 'three'

const texture = (canvas) => {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const POWDER = [
  ['#e5325a', '#ffc21a', '#2f9e62'],
  ['#ffc21a', '#e8551f', '#c2185b'],
  ['#2f7fc1', '#ffc21a', '#e5325a'],
  ['#8e3fa8', '#ff9f1c', '#2f9e62'],
]

/** Draws a muggu: a grid of dots, looping lines around it, and coloured petals. */
export function rangoliCanvas(variant = 0, size = 512) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const g = canvas.getContext('2d')
  const [a, b, c] = POWDER[variant % POWDER.length]
  const petals = [8, 6, 12, 10][variant % 4]
  g.translate(size / 2, size / 2)
  g.scale(size / 512, size / 512)
  g.lineJoin = g.lineCap = 'round'
  const ring = (n, draw) => {
    for (let i = 0; i < n; i++) {
      g.save()
      g.rotate((i / n) * Math.PI * 2)
      draw(i)
      g.restore()
    }
  }
  const petal = (r0, r1, w, fill, line = 5) => {
    g.beginPath()
    g.moveTo(0, -r0)
    g.bezierCurveTo(w, -r0 - (r1 - r0) * 0.35, w * 0.7, -r0 - (r1 - r0) * 0.8, 0, -r1)
    g.bezierCurveTo(-w * 0.7, -r0 - (r1 - r0) * 0.8, -w, -r0 - (r1 - r0) * 0.35, 0, -r0)
    if (fill) (g.fillStyle = fill), g.fill()
    g.strokeStyle = '#ffffff'
    g.lineWidth = line
    g.stroke()
  }
  ring(petals, (i) => petal(120, 236, 58, i % 2 ? a : c))
  ring(petals, () => petal(150, 205, 24, b, 3))
  ring(petals, () => { g.rotate(Math.PI / petals); petal(100, 178, 26, null, 5) })
  g.beginPath(); g.arc(0, 0, 122, 0, 7); g.fillStyle = b; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke()
  ring(8, () => petal(18, 112, 44, a, 5))
  ring(8, () => petal(30, 78, 18, '#fff4d0', 2))
  g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fillStyle = c; g.fill(); g.stroke()
  g.fillStyle = '#ffffff'
  ring(petals * 2, () => { g.beginPath(); g.arc(0, -246, 6, 0, 7); g.fill() })
  ring(petals, () => { g.rotate(Math.PI / petals); g.beginPath(); g.arc(0, -205, 6, 0, 7); g.fill() })
  return canvas
}
export const rangoliTexture = (variant, size) => texture(rangoliCanvas(variant, size))

/** Lettering for signs. Redrawn once the web font has arrived. */
export function textTexture(width, height, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const t = texture(canvas)
  const paint = () => {
    const g = canvas.getContext('2d')
    g.clearRect(0, 0, width, height)
    draw(g, width, height)
    t.needsUpdate = true
  }
  paint()
  document.fonts?.load('700 40px "Anek Telugu"', 'Aక').then(paint, () => {})
  return t
}

export function glowTexture(size = 128) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const g = canvas.getContext('2d')
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.35, 'rgba(255,255,255,.45)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, size, size)
  return texture(canvas)
}
