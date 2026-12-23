import { useMemo } from 'react'
import * as THREE from 'three'
import { ball, box, cone, cylinder, merge, triangles } from '../../lib/parts.js'
import { seeded } from '../../lib/random.js'
import Instances from '../Instances.jsx'

function sugarcane() {
  const parts = []
  for (let i = 0; i < 6; i++) parts.push(cylinder(0.045, 0.05, 0.56, 6, i % 2 ? '#7d4a63' : '#95607a', [0, 0.28 + i * 0.58, 0]), cylinder(0.06, 0.06, 0.05, 6, '#d9c08a', [0, 0.57 + i * 0.58, 0]))
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4
    const at = (r, y, s) => [Math.cos(a) * r - Math.sin(a) * s, y, Math.sin(a) * r + Math.cos(a) * s]
    const [p, l, r, q] = [at(0, 3.3 + i * 0.05, 0), at(0.5, 4.2, 0.06), at(0.5, 4.2, -0.06), at(1.35, 3.6 + (i % 3) * 0.3, 0)]
    parts.push(triangles([p, l, r, l, q, r, p, r, l, l, r, q], i % 2 ? '#7fae45' : '#5f9438'))
  }
  return merge(parts)
}

function pongalPot(x, z) {
  return [
    [0, 2.1, 4.2].map((a) => box(0.42, 0.3, 0.26, '#8a4b32', [x + Math.cos(a) * 0.42, 0.15, z + Math.sin(a) * 0.42], [0, -a, 0])), ball(0.12, '#ff7a14', [x, 0.16, z], [2, 0.8, 2], 0),
    ball(0.5, '#b8652f', [x, 0.72, z], [1, 0.85, 1]), cylinder(0.32, 0.27, 0.2, 12, '#c97a42', [x, 1.16, z]), cylinder(0.27, 0.27, 0.06, 12, '#fffbe9', [x, 1.27, z]), ball(0.2, '#fffbe9', [x, 1.28, z], [1.2, 0.6, 1.2], 0), cylinder(0.43, 0.43, 0.09, 12, '#f5b301', [x, 0.98, z]),
  ]
}

/** Decorated ox. Facing +z at the origin. */
function ox(cloth, hide = '#efe8da') {
  return [
    ball(0.62, hide, [0, 1.35, 0], [0.85, 0.85, 1.75]), ball(0.32, hide, [0, 2, 0.55], [0.8, 1, 1.1], 0), cylinder(0.26, 0.36, 0.8, 8, hide, [0, 1.75, 1.15], [0.9, 0, 0]), ball(0.28, hide, [0, 2.02, 1.6], [0.8, 0.85, 1.5]),
    [[-0.32, 0.75], [0.32, 0.75], [-0.32, -0.75], [0.32, -0.75]].map(([x, z]) => cylinder(0.09, 0.08, 1.05, 6, hide, [x, 0.52, z])),
    [-1, 1].map((k) => [cone(0.07, 0.75, 6, '#c3123f', [k * 0.26, 2.55, 1.45], [0.15, 0, -k * 0.35]), ball(0.08, '#ffd23f', [k * 0.4, 2.93, 1.5], [1, 1, 1], 0)]),
    box(1.12, 0.06, 1.5, cloth, [0, 1.9, -0.15]), [-1, 1].map((k) => [box(0.05, 0.75, 1.5, cloth, [k * 0.56, 1.55, -0.15]), box(0.06, 0.12, 1.5, '#ffd23f', [k * 0.57, 1.2, -0.15])]), cylinder(0.04, 0.03, 0.9, 5, hide, [0, 1.2, -1.1]),
    Array.from({ length: 9 }, (_, i) => ball(0.08, i % 2 ? '#ff9f1c' : '#ffd23f', [Math.cos((i / 8) * Math.PI) * 0.36, 1.45 - Math.sin((i / 8) * Math.PI) * 0.22, 1.12], [1, 1, 1], 0)),
  ]
}
/** Moves a finished model without repainting it. */
function moved(parts, x, z, yaw) {
  const g = merge(parts)
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z))
  return g
}

function cart() {
  const spokes = (k) => [cylinder(0.95, 0.95, 0.12, 18, '#6d4a2a', [k * 1.05, 0.95, 0], [0, 0, Math.PI / 2]), cylinder(0.74, 0.74, 0.14, 18, '#c98f4c', [k * 1.05, 0.95, 0], [0, 0, Math.PI / 2]), cylinder(0.17, 0.17, 0.3, 10, '#c3123f', [k * 1.08, 0.95, 0], [0, 0, Math.PI / 2])]
  const cane = Array.from({ length: 16 }, (_, i) => cylinder(0.05, 0.05, 3.6, 5, i % 2 ? '#7d4a63' : '#95607a', [-0.7 + (i % 8) * 0.2, 1.55 + Math.floor(i / 8) * 0.11, -0.1], [Math.PI / 2, 0, 0]))
  return [spokes(-1), spokes(1), box(1.8, 0.12, 3.2, '#8f6236', [0, 1.35, 0]), [-1, 1].map((k) => box(0.08, 0.5, 3.2, '#b98345', [k * 0.88, 1.65, 0])), box(0.13, 0.13, 3.6, '#8f6236', [0, 1.35, 3.2]), box(2.6, 0.14, 0.14, '#8f6236', [0, 1.75, 4.6]), cane, moved(ox('#c3123f'), -0.75, 4, 0), moved(ox('#2f7d4f', '#d9cdb8'), 0.75, 4, 0)]
}

function pandal() {
  const posts = [-6, -2, 2, 6].map((x) => [-2.6, 2.6].map((z) => cylinder(0.1, 0.12, 3.6, 6, '#c9a54e', [x, 1.8, z])))
  const drapes = Array.from({ length: 12 }, (_, i) => box(1.02, 0.7, 0.05, ['#c3123f', '#f5b301', '#fbfcf7'][i % 3], [-5.6 + i * 1.02, 3.35, 2.72]))
  return [box(13, 0.5, 6, '#a5814f', [0, 0.25, 0]), posts, [0, 1, 2].map((i) => box(14 - i * 0.6, 0.22, 7.4 - i * 1.5, ['#b7974f', '#c4a660', '#a98945'][i], [0, 3.75 + i * 0.22, 0])), drapes, box(12.4, 2.7, 0.08, '#23306b', [0, 2, -2.6]), box(7, 0.35, 0.1, '#ffe08a', [0, 2.6, -2.54]), box(5, 0.22, 0.1, '#ffffff', [0, 2, -2.54])]
}
const stall = (a, b) => [
  [-1.4, 1.4].map((x) => [-1, 1].map((z) => cylinder(0.05, 0.05, 2.5, 5, '#b8913f', [x, 1.25, z]))), box(2.9, 0.9, 0.7, '#9b6b3b', [0, 0.45, 0.9]), Array.from({ length: 6 }, (_, i) => box(0.52, 0.06, 2.7, i % 2 ? a : b, [-1.3 + i * 0.52, 2.6, 0], [0.16, 0, 0])),
  [-0.9, -0.3, 0.3, 0.9].map((x, i) => ball(0.2, ['#ff9f1c', '#e5325a', '#ffd23f', '#7fae45'][i], [x, 1.02, 0.9], [1, 0.8, 1], 0)),
]

export default function Harvest() {
  const g = useMemo(() => {
    const r = seeded(17)
    const canes = []
    // Sheaves tied over each pongal hearth, and a stand of cut cane by the entrance
    const pots = [[35, -14], [41, -17], [47, -20], [53, -23]]
    for (const [x, z] of pots) for (let k = 0; k < 3; k++) canes.push({ p: [x + Math.cos(k * 2.09) * 1.1, 0, z + Math.sin(k * 2.09) * 1.1], r: [-Math.sin(k * 2.09) * 0.3, 0, Math.cos(k * 2.09) * 0.3], s: r.range(0.92, 1.05) })
    for (const [x, z, n] of [[-35, 31, 16], [-37, 20, 16], [57, -13, 24], [30, -56, 20]]) for (let i = 0; i < n; i++) canes.push({ p: [x + r.range(-1.1, 1.1), 0, z + r.range(-1.1, 1.1)], r: [r.range(-0.12, 0.12), r.range(0, 6.2), r.range(-0.12, 0.12)], s: r.range(0.85, 1.2) })
    const hay = (x, z, s) => [cylinder(2 * s, 2.3 * s, 2 * s, 14, '#d9b45a', [x, s, z]), cone(2.5 * s, 2.2 * s, 14, '#c79f45', [x, 3.05 * s, z])]
    const pumpkins = Array.from({ length: 16 }, () => ball(r.range(0.25, 0.45), r.pick(['#e88b1a', '#d96f12', '#8aa04a']), [52 + r.range(-2, 2), 0.25, -31 + r.range(-1.4, 1.4)], [1.15, 0.75, 1.15]))
    return {
      cane: sugarcane(), canes,
      props: merge([
        pots.map(([x, z]) => pongalPot(x, z)), moved(pandal(), 41, -44, -0.7), moved(cart(), 57, -36, -2.2), moved(ox('#8e3fa8'), -31, 22, -2.4), hay(54, -52, 1.2), hay(49, -56, 0.9), pumpkins,
        [['#c3123f', '#ffffff'], ['#2f7fc1', '#ffffff'], ['#2f7d4f', '#ffe08a'], ['#f5b301', '#ffffff'], ['#c3123f', '#ffe08a']].map(([a, b], i) => moved(stall(a, b), -25 + i * 4.6, -27 + i * 0.3, 0)),
      ]),
    }
  }, [])
  return (
    <group>
      <mesh geometry={g.props} castShadow receiveShadow><meshLambertMaterial vertexColors /></mesh>
      <Instances geometry={g.cane} items={g.canes} castShadow />
    </group>
  )
}
