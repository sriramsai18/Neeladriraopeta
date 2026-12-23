import { useMemo } from 'react'
import * as THREE from 'three'
import { LIGHTING } from '../../config/lighting.js'
import { ball, box, cone, cylinder, merge, triangles } from '../../lib/parts.js'
import { useStore } from '../../lib/store.js'
import Instances from '../Instances.jsx'

const RADIUS = 13
const GATE = Math.PI // the entrance faces west, towards the rest of the ground
const BAMBOO = ['#c9a54e', '#b8913f', '#d6b765']
const FLAGS = ['#e5325a', '#ffc21a', '#2f9e62', '#2f7fc1', '#ff7a1a', '#ffffff']
const polar = (a, r, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r]
const away = (a) => Math.abs(Math.atan2(Math.sin(a - GATE), Math.cos(a - GATE)))

function rail(a0, a1, r, y, color) {
  const [p, q] = [polar(a0, r), polar(a1, r)]
  const length = Math.hypot(q[0] - p[0], q[2] - p[2]) + 0.3
  return cylinder(0.055, 0.055, length, 5, color, [(p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2], [Math.PI / 2, 0, -Math.atan2(q[0] - p[0], q[2] - p[2])])
}

function fence() {
  const parts = []
  const n = 44
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const next = ((i + 1) / n) * Math.PI * 2
    if (away(a) < 0.16) continue
    parts.push(cylinder(0.07, 0.085, 1.65 + (i % 3) * 0.1, 6, BAMBOO[i % 3], polar(a, RADIUS, 0.85)))
    if (away(next) >= 0.16) [0.55, 1, 1.42].forEach((y, k) => parts.push(rail(a, next, RADIUS, y, BAMBOO[(i + k) % 3])))
  }
  // Gate: tall bamboo, banana plants and a mango-leaf toranam
  for (const k of [-1, 1]) {
    const [x, , z] = polar(GATE + k * 0.17, RADIUS)
    parts.push(cylinder(0.11, 0.13, 4.6, 7, BAMBOO[0], [x, 2.3, z]), cylinder(0.16, 0.2, 2.6, 7, '#8fae54', [x - 0.35, 1.3, z]))
    for (let i = 0; i < 6; i++) {
      const b = (i / 6) * 6.28
      const at = (r, y, s) => [x - 0.35 + Math.cos(b) * r - Math.sin(b) * s, y, z + Math.sin(b) * r + Math.cos(b) * s]
      parts.push(triangles([at(0, 2.5, 0), at(0.8, 3.4, 0.3), at(0.8, 3.4, -0.3), at(0.8, 3.4, 0.3), at(1.7, 2.9, 0), at(0.8, 3.4, -0.3), at(0, 2.5, 0), at(0.8, 3.4, -0.3), at(0.8, 3.4, 0.3), at(0.8, 3.4, 0.3), at(0.8, 3.4, -0.3), at(1.7, 2.9, 0)], i % 2 ? '#5d9a3e' : '#79b34b'))
    }
  }
  const [gx, , gz] = polar(GATE, RADIUS)
  parts.push(box(0.12, 0.12, 5, BAMBOO[1], [gx + 0.18, 4.45, gz]), box(0.08, 0.85, 3.6, '#c3123f', [gx + 0.1, 3.95, gz]), box(0.12, 0.14, 2.6, '#ffe08a', [gx + 0.08, 3.95, gz]))
  for (let i = 0; i < 17; i++) parts.push(ball(0.12, i % 2 ? '#ff9f1c' : '#ffd23f', [gx + 0.05, 3.42 - Math.sin((i / 16) * Math.PI) * 0.3, gz + (i / 16 - 0.5) * 4.2], [1, 1, 1], 0))
  return merge(parts)
}

const rooster = (x, z, yaw, body, tail) => {
  const turn = (px, pz) => [x + px * Math.cos(yaw) + pz * Math.sin(yaw), z - px * Math.sin(yaw) + pz * Math.cos(yaw)]
  const put = (px, y, pz) => { const [a, b] = turn(px, pz); return [a, y, b] }
  return [
    ball(0.3, body, put(0, 0.52, 0), [0.9, 0.85, 1.25]), ball(0.15, body, put(0, 0.88, 0.33), [1, 1.5, 1], 0), ball(0.07, '#d81e2c', put(0, 1.1, 0.36), [0.6, 1.2, 1.6], 0),
    cone(0.05, 0.14, 4, '#e8b23a', put(0, 0.9, 0.53), [Math.PI / 2, 0, -yaw]), ball(0.24, tail, put(0, 0.86, -0.42), [0.45, 1.5, 0.9], 0), [-0.1, 0.1].map((k) => cylinder(0.025, 0.025, 0.32, 4, '#d9a02e', put(k, 0.16, 0))),
  ]
}

/** Kodi Pandhalu bari, shown as festival architecture: birds stand on display, apart, beside their baskets. */
function display() {
  const parts = [rooster(-3.4, -1.5, 1.2, '#b5482a', '#1f3d36'), rooster(4, 2.4, -1.9, '#f0ead9', '#7a2c22')]
  for (let i = 0; i < 5; i++) {
    const [x, , z] = polar(-0.9 + i * 0.22, RADIUS - 2)
    parts.push(cone(0.75, 0.9, 10, '#a9793a', [x, 0.45, z]), cylinder(0.77, 0.77, 0.1, 10, '#7d5424', [x, 0.08, z]))
    if (i % 2 === 0) parts.push(rooster(x - 1.3, z, i, ['#8c3b22', '#e6b04a', '#3b332d'][i / 2], '#1f3d36'))
  }
  return merge(parts)
}

export default function Arena({ position }) {
  const light = useStore((s) => s.light)
  const g = useMemo(() => {
    const flag = triangles([[-0.24, 0, 0], [0, -0.62, 0], [0.24, 0, 0], [0.24, 0, 0], [0, -0.62, 0], [-0.24, 0, 0]], '#ffffff')
    const poles = Array.from({ length: 12 }, (_, i) => polar((i / 12) * Math.PI * 2 + 0.26, RADIUS + 2.6, 6.4))
    const ropes = [...poles.map((p, i) => [p, poles[(i + 1) % 12]]), ...poles.filter((_, i) => i % 2 === 0).map((p) => [p, [0, 10.5, 0]])]
    const flags = []
    const bulbs = []
    const lines = []
    ropes.forEach(([p, q], r) => {
      const length = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
      const n = Math.round(length / 0.75)
      const at = (t) => [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t - (k === 1 ? Math.sin(t * Math.PI) * length * 0.09 : 0))
      const yaw = -Math.atan2(q[2] - p[2], q[0] - p[0])
      for (let i = 0; i < n; i++) {
        flags.push({ p: at((i + 0.5) / n), yaw, color: FLAGS[(i + r) % FLAGS.length] })
        if (i % 2 === 0) bulbs.push({ p: at((i + 1) / n) })
        lines.push(...at(i / n), ...at((i + 1) / n))
      }
    })
    const rope = new THREE.BufferGeometry()
    rope.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lines), 3))
    const sand = new THREE.CircleGeometry(RADIUS + 0.4, 48)
    sand.rotateX(-Math.PI / 2)
    const apron = new THREE.CircleGeometry(RADIUS + 9, 48)
    apron.rotateX(-Math.PI / 2)
    const pole = cylinder(0.1, 0.13, 6.6, 6, BAMBOO[0], [0, -3.2, 0])
    const mast = merge([cylinder(0.12, 0.17, 10.8, 7, BAMBOO[2], [0, 5.4, 0]), box(1.8, 1, 0.05, '#ff7a1a', [0.95, 11, 0]), cylinder(0.05, 0.05, 1.6, 5, BAMBOO[1], [0, 11.2, 0])])
    return { flag, flags, bulbs, rope, sand, apron, pole, poles: poles.map((p) => ({ p })), mast, fence: fence(), display: display(), bulb: ball(0.09, '#ffffff', [0, -0.1, 0], [1, 1, 1], 0) }
  }, [])
  const lit = LIGHTING[light].glow > 0.2
  return (
    <group position={position}>
      <mesh geometry={g.apron} renderOrder={-30} receiveShadow><meshLambertMaterial color="#c2a068" depthWrite={false} /></mesh>
      <mesh geometry={g.sand} renderOrder={-29} receiveShadow><meshLambertMaterial color="#e6cf9c" depthWrite={false} /></mesh>
      {[g.fence, g.display, g.mast].map((geometry, i) => (
        <mesh key={i} geometry={geometry} castShadow receiveShadow><meshLambertMaterial vertexColors /></mesh>
      ))}
      <Instances geometry={g.pole} items={g.poles} castShadow />
      <Instances geometry={g.flag} items={g.flags}><meshLambertMaterial side={THREE.DoubleSide} emissive="#ffffff" emissiveIntensity={0.06} /></Instances>
      <lineSegments geometry={g.rope}><lineBasicMaterial color="#6b5a3a" /></lineSegments>
      {lit && <Instances geometry={g.bulb} items={g.bulbs}><meshBasicMaterial color="#ffe3a3" toneMapped={false} /></Instances>}
      {lit && <pointLight position={[0, 9, 0]} color="#ffc37a" intensity={light === 'evening' ? 420 : 90} distance={48} decay={1.7} />}
    </group>
  )
}
