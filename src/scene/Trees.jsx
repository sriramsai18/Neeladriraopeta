import { useMemo } from 'react'
import * as THREE from 'three'
import { CLEARINGS, TREES } from '../config/friends.js'
import village from '../data/village.json'
import { distanceToPolyline, extend, FESTIVAL, landmarkPosition } from '../lib/geo.js'
import { ball, cylinder, merge, triangles } from '../lib/parts.js'
import { seeded } from '../lib/random.js'
import { useStore } from '../lib/store.js'
import Instances from './Instances.jsx'

function palmGeometry() {
  const fronds = []
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    const lift = i % 3 === 0 ? 1.1 : 0.4
    const at = (r, y, side) => [Math.cos(a) * r - Math.sin(a) * side, 7.4 + y, Math.sin(a) * r + Math.cos(a) * side]
    const [root, l, r, tip] = [at(0, 0, 0), at(1.7, lift, 0.62), at(1.7, lift, -0.62), at(3.7, lift - 1.7, 0)]
    fronds.push(triangles([root, l, r, l, tip, r, root, r, l, l, r, tip], i % 2 ? '#5f8f3c' : '#4b7a36'))
  }
  return merge([
    cylinder(0.16, 0.26, 4, 5, '#8b7355', [0.12, 2, 0], [0, 0, -0.06]), cylinder(0.13, 0.17, 3.7, 5, '#947b5b', [0.14, 5.7, 0], [0, 0, 0.07]),
    ball(0.4, '#8a6a2c', [0, 7.15, 0], [1, 0.8, 1], 0), fronds,
  ])
}
const broadleafGeometry = () => merge([
  cylinder(0.2, 0.34, 2.8, 5, '#6d553c', [0, 1.4, 0]),
  ball(2.1, '#54803a', [0, 4, 0], [1.1, 0.85, 1.05]), ball(1.5, '#6a9544', [1.2, 4.7, 0.6], [1, 0.85, 1], 0), ball(1.4, '#466f33', [-1.2, 4.3, -0.7], [1, 0.85, 1], 0),
])
const scrubGeometry = () => merge([ball(1.3, '#66783c', [0, 0.8, 0], [1.2, 0.8, 1.1], 0), ball(0.9, '#7c8a48', [1, 0.6, 0.5], [1, 0.8, 1], 0)])

// Phones skip tree shadows, the costliest part of the shadow pass, and get fewer trees beyond the map.
const shadows = !window.matchMedia('(pointer: coarse)').matches

export default function Trees() {
  const landmarks = useStore((s) => s.landmarks)
  const g = useMemo(() => [palmGeometry(), broadleafGeometry(), scrubGeometry()], [])
  const items = useMemo(() => {
    const clear = landmarks.filter((l) => l.footprint).map((l) => [...landmarkPosition(l), l.footprint])
    clear.push([...FESTIVAL, 42], ...CLEARINGS)
    const r = seeded(8)
    const shade = ['#ffffff', '#f3f6dc', '#e2efd2', '#fff3d6', '#d8e6cc']
    const out = [[], [], []]
    for (const [x, z, kind, s] of village.trees) {
      const item = { p: [x, 0, z], yaw: r.range(0, 6.28), s: [s, s * r.range(0.85, 1.2), s], color: r.pick(shade) }
      if (clear.every(([a, b, radius]) => Math.hypot(a - x, b - z) > radius)) out[kind].push(item)
    }
    for (const [x, z, kind, s] of TREES) out[kind].push({ p: [x, 0, z], yaw: r.range(0, 6.28), s: [s, s, s], color: r.pick(shade) })
    // Beyond the edge of the map: a loose scatter, so the land does not end in bare ground.
    const lines = [[village.highway.points, 24], ...village.canals.map((c) => [c.points, c.width / 2 + 12])].map(([points, gap]) => [extend(points, 1100), gap])
    for (let i = 0; i < (shadows ? 1500 : 700); i++) {
      const [a, d] = [r.range(0, 6.2832), 380 + 1500 * r.next() ** 0.75]
      const [x, z] = [-83 + Math.cos(a) * d * 1.35, 21 + Math.sin(a) * d]
      if (Math.abs(x + 83) < 650 && Math.abs(z - 21) < 452) continue
      if (CLEARINGS.some(([a, b, radius]) => Math.hypot(a - x, b - z) < radius)) continue
      if (lines.some(([points, gap]) => distanceToPolyline(x, z, points) < gap)) continue
      const s = r.range(1, 1.9)
      out[r.next() < 0.3 ? 0 : 2].push({ p: [x, 0, z], yaw: r.range(0, 6.28), s: [s * 1.2, s * r.range(1, 1.7), s * 1.2], color: r.pick(shade) })
    }
    return out
  }, [landmarks])
  return (
    <group>
      <Instances geometry={g[0]} items={items[0]} castShadow={shadows}>
        <meshLambertMaterial vertexColors side={THREE.DoubleSide} />
      </Instances>
      <Instances geometry={g[1]} items={items[1]} castShadow={shadows} />
      <Instances geometry={g[2]} items={items[2]} />
    </group>
  )
}
