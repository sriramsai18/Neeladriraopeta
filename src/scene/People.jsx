import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { onBridge } from '../lib/bridges.js'
import { ball, box, cylinder, merge } from '../lib/parts.js'
import { seeded } from '../lib/random.js'

const SAREE = ['#c3123f', '#e88b1a', '#2f7d4f', '#8e3fa8', '#1c7c94', '#e5325a', '#f5b301', '#3a4fa3']
const SHIRT = ['#fbfcf7', '#fbfcf7', '#9cc3df', '#f3dfa8', '#d98a6a', '#7fae8c', '#e8e2d2']
const CLOTH = ['#fbfcf7', '#fbfcf7', '#4b5563', '#e9dfc4']

const o = new THREE.Object3D()
const m = new THREE.Matrix4()
const local = new THREE.Matrix4()
const place = { x: 0, z: 0, y: 0, yaw: 0, walking: false, hidden: false }

function along(track, s, hint) {
  const { p, at } = track
  let i = hint.i ?? 1
  if (i >= p.length || at[i - 1] > s) i = 1
  while (i < p.length - 1 && at[i] < s) i++
  hint.i = i
  const k = Math.min(1, Math.max(0, (s - at[i - 1]) / (at[i] - at[i - 1] || 1)))
  const [a, b] = [p[i - 1], p[i]]
  place.x = a[0] + (b[0] - a[0]) * k
  place.z = a[1] + (b[1] - a[1]) * k
  place.y = a[2] + (b[2] - a[2]) * k
  place.yaw = Math.atan2(b[0] - a[0], b[1] - a[1])
}

/** Where one person is at time t. Walkers go out, spend time indoors out of sight, and come home. */
function locate(agent, t) {
  place.y = 0
  place.walking = true
  place.hidden = false
  if (agent.kind === 'idle') {
    Object.assign(place, { x: agent.x, z: agent.z, yaw: agent.yaw + Math.sin(t * 0.4 + agent.beat) * 0.25, walking: false })
  } else if (agent.kind === 'loop') {
    const a = agent.phase + t * agent.pace
    Object.assign(place, { x: agent.c[0] + Math.cos(a) * agent.radius, z: agent.c[1] + Math.sin(a) * agent.radius, yaw: agent.pace > 0 ? -a : Math.PI - a })
  } else {
    let s = (t + agent.phase) % agent.cycle
    const out = agent.a.length / agent.speed
    if (s < out) along(agent.a, s * agent.speed, (agent.ha ??= {}))
    else if ((s -= out) < agent.rest[0]) {
      along(agent.a, agent.a.length, (agent.ha ??= {}))
      place.hidden = agent.hideEnd
      place.walking = false
    } else {
      s -= agent.rest[0]
      const length = agent.b.length
      along(agent.b, Math.min(length, s * agent.speed), (agent.hb ??= {}))
      if (s * agent.speed > length) {
        place.hidden = true
        place.walking = false
      }
    }
  }
}

const shadows = !window.matchMedia('(pointer: coarse)').matches

/** Everyone in the scene: four draw calls, moved every frame. */
export default function People({ agents }) {
  const refs = { lower: useRef(), upper: useRef(), head: useRef(), legs: useRef() }
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const count = agents.length
  const g = useMemo(() => ({
    lower: merge([cylinder(0.2, 0.3, 0.9, 8, '#ffffff', [0, -0.45, 0])]), // hangs from the waist
    upper: merge([cylinder(0.17, 0.22, 0.6, 8, '#ffffff', [0, 1.2, 0]), [-1, 1].map((k) => cylinder(0.05, 0.05, 0.55, 5, '#ffffff', [k * 0.26, 1.18, 0.04], [0.15, 0, k * 0.16]))]),
    head: merge([ball(0.145, '#8d5b3c', [0, 1.66, 0]), ball(0.155, '#211a17', [0, 1.71, -0.035], [1, 0.95, 1]), box(0.05, 0.05, 0.05, '#7a4b30', [0, 1.5, 0])]),
    leg: merge([cylinder(0.065, 0.05, 0.56, 6, '#8d5b3c', [0, -0.28, 0]), box(0.1, 0.06, 0.22, '#5b3a26', [0, -0.55, 0.05])]),
  }), [])
  const looks = useMemo(() => {
    const r = seeded(77)
    return Array.from({ length: count }, () => {
      const woman = r.next() < 0.5
      const cloth = r.pick(SAREE)
      return { size: r.next() < 0.2 ? r.range(0.62, 0.78) : r.range(0.95, 1.08), hem: woman ? 1 : 0.62, lower: woman ? cloth : r.pick(CLOTH), upper: woman ? cloth : r.pick(SHIRT) }
    })
  }, [count])
  useLayoutEffect(() => {
    const c = new THREE.Color()
    looks.forEach((l, i) => {
      refs.lower.current.setColorAt(i, c.set(l.lower))
      refs.upper.current.setColorAt(i, c.set(l.upper))
    })
    refs.lower.current.instanceColor.needsUpdate = refs.upper.current.instanceColor.needsUpdate = true
  }, [looks])

  useFrame(({ clock }) => {
    const { lower, upper, head, legs } = refs
    if (!legs.current) return
    const t = still ? 0 : clock.elapsedTime
    for (let i = 0; i < count; i++) {
      const agent = agents[i]
      const look = looks[i]
      locate(agent, t)
      const step = t * 6.4 + agent.beat
      const lift = place.walking ? Math.abs(Math.sin(step)) * 0.045 : Math.sin(t * 1.6 + agent.beat) * 0.012
      o.position.set(place.x, place.y + (onBridge(place.x, place.z) ? 0.3 : 0) + lift, place.z)
      o.rotation.set(0, place.yaw, place.walking ? Math.sin(step) * 0.045 : 0)
      o.scale.setScalar(place.hidden ? 0.0001 : look.size)
      o.updateMatrix()
      upper.current.setMatrixAt(i, o.matrix)
      head.current.setMatrixAt(i, o.matrix)
      local.makeScale(1, look.hem, 1).setPosition(0, 0.93, 0)
      lower.current.setMatrixAt(i, m.multiplyMatrices(o.matrix, local))
      for (const k of [0, 1]) {
        local.makeRotationX(place.walking ? Math.sin(step + k * Math.PI) * 0.5 : 0).setPosition(k ? 0.1 : -0.1, 0.58, 0)
        legs.current.setMatrixAt(i * 2 + k, m.multiplyMatrices(o.matrix, local))
      }
    }
    for (const ref of Object.values(refs)) ref.current.instanceMatrix.needsUpdate = true
  })
  const body = (ref, geometry, n = count) => (
    <instancedMesh ref={ref} args={[geometry, undefined, n]} castShadow={shadows} frustumCulled={false}><meshLambertMaterial vertexColors /></instancedMesh>
  )
  return (
    <group key={count}>
      {body(refs.lower, g.lower)}
      {body(refs.upper, g.upper)}
      {body(refs.head, g.head)}
      {body(refs.legs, g.leg, count * 2)}
    </group>
  )
}
