import * as THREE from 'three'
import { toLatLon } from './geo.js'

/** A survey-style grid over the village: a line every 25 m, and a labelled one every 100 m. */
export function gridCanvas() {
  const [w, h] = [1266, 875]
  const k = 2
  const canvas = Object.assign(document.createElement('canvas'), { width: w * k, height: h * k })
  const g = canvas.getContext('2d')
  g.fillStyle = 'rgba(35,48,107,.1)'
  g.fillRect(0, 0, w * k, h * k)
  g.font = '500 20px "Anek Telugu", sans-serif'
  const [cx, cz] = [-82.9, 21.1]
  for (let m = -900; m <= 900; m += 25) {
    const major = m % 100 === 0
    g.strokeStyle = major ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.4)'
    g.lineWidth = major ? 2.5 : 1
    const x = (m - cx + w / 2) * k
    const y = (m - cz + h / 2) * k
    g.beginPath()
    g.moveTo(x, 0); g.lineTo(x, h * k)
    g.moveTo(0, y); g.lineTo(w * k, y)
    g.stroke()
    if (major) {
      g.fillStyle = '#fff'
      g.fillText(`${toLatLon(m, 0).lon.toFixed(4)}°E`, x + 6, 24)
      g.fillText(`${toLatLon(0, m).lat.toFixed(4)}°N`, 8, y - 7)
    }
  }
  return canvas
}

export function toTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
