import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import village from '../data/village.json'
import { ribbons } from '../lib/flat.js'
import { extend, pathSampler } from '../lib/geo.js'
import { ball, box, cylinder, merge } from '../lib/parts.js'
import { seeded } from '../lib/random.js'
import Instances from './Instances.jsx'
import { Layer } from './Ground.jsx'

const RUN_ON = 1100
const points = extend(village.highway.points, RUN_ON)
const path = pathSampler(points)
const at = (s, side) => {
  const p = path.at(s)
  return { x: p.x + p.dz * side, z: p.z - p.dx * side, yaw: Math.atan2(p.dx, p.dz) }
}

const wheels = (w, zs, r) => zs.map((z) => [-1, 1].map((k) => cylinder(r, r, 0.35, 10, '#23211f', [(k * w) / 2, r, z], [0, 0, Math.PI / 2])))
const VEHICLES = {
  lorry: () => merge([box(2.4, 2.3, 5.6, '#ffffff', [0, 2.1, -1]), box(2.4, 2.2, 1.9, '#e8a21c', [0, 1.95, 3]), box(2.1, 0.8, 0.1, '#26323b', [0, 2.45, 3.96]), box(2.2, 0.4, 7.4, '#3a322b', [0, 0.8, 0.2]), wheels(2.3, [-2.8, -1.7, 2.7], 0.55)]),
  bus: () => merge([box(2.5, 2.5, 10, '#ffffff', [0, 1.9, 0]), box(2.54, 0.85, 9, '#24303a', [0, 2.35, 0]), box(2.52, 0.3, 10.04, '#f2ead8', [0, 1.3, 0]), wheels(2.4, [-3.2, 3.2], 0.55)]),
  auto: () => merge([box(1.3, 0.9, 2.5, '#ffffff', [0, 0.85, 0]), box(1.34, 0.75, 1.9, '#2a2620', [0, 1.55, -0.2]), box(1.4, 0.12, 2.3, '#ffffff', [0, 1.98, -0.1]), wheels(1.2, [-0.8, 0.9], 0.3)]),
}
const PAINT = { lorry: ['#b5402b', '#2f6f8f', '#c98a22'], bus: ['#c0392b', '#2d7a55', '#3a62a8'], auto: ['#e9b824', '#e9b824', '#2d7a55'] }
const o = new THREE.Object3D()

function Traffic({ kind, count, seed }) {
  const ref = useRef()
  const geometry = useMemo(() => VEHICLES[kind](), [kind])
  const fleet = useMemo(() => {
    const r = seeded(seed)
    return Array.from({ length: count }, (_, i) => {
      const forward = i % 2 === 0
      return { s: r.range(0, path.total), speed: (kind === 'auto' ? 8 : 14) * r.range(0.85, 1.15) * (forward ? 1 : -1), side: (forward ? 1 : -1) * (kind === 'auto' ? 8.6 : 5.2) }
    })
  }, [kind, count, seed])
  const paint = useRef(false)
  useFrame((_, dt) => {
    const mesh = ref.current
    if (!mesh) return
    fleet.forEach((v, i) => {
      v.s = (v.s + v.speed * Math.min(dt, 0.1) + path.total) % path.total
      const p = at(v.s, v.side)
      o.position.set(p.x, 0, p.z)
      o.rotation.set(0, p.yaw + (v.speed < 0 ? Math.PI : 0), 0)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
      if (!paint.current) mesh.setColorAt(i, new THREE.Color(PAINT[kind][i % 3]))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (!paint.current) mesh.instanceColor.needsUpdate = true
    paint.current = true
  })
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]} castShadow frustumCulled={false}>
      <meshLambertMaterial vertexColors />
    </instancedMesh>
  )
}

export default function Highway() {
  const g = useMemo(() => {
    const dashes = []
    for (let s = 6; s < path.total; s += 14)
      for (const side of [-6.4, 6.4]) {
        const p = at(s, side)
        dashes.push({ p: [p.x, 0, p.z], yaw: p.yaw })
      }
    const shrubs = []
    const r = seeded(3)
    for (let s = 4; s < path.total; s += 6) {
      const p = at(s, r.range(-0.5, 0.5))
      shrubs.push({ p: [p.x, 0, p.z], s: r.range(0.7, 1.2), color: r.pick(['#ffffff', '#ffd9ea', '#e8ffd9']) })
    }
    const dash = new THREE.PlaneGeometry(0.22, 4)
    dash.rotateX(-Math.PI / 2)
    return {
      shoulder: ribbons([{ points, width: 30 }]),
      asphalt: ribbons([-6.4, 6.4].map((offset) => ({ points, width: 9.6, offset }))),
      median: ribbons([{ points, width: 3.2 }]),
      lines: ribbons([-10.8, -2, 2, 10.8].map((offset) => ({ points, width: 0.25, offset }))),
      dash, dashes, shrubs,
      shrub: merge([ball(0.75, '#5c8a45', [0, 0.6, 0], [1, 0.9, 1], 0), ball(0.35, '#d9608c', [0.2, 1.15, 0.1], [1, 0.6, 1], 0)]),
      sign: merge([
        [-1, 1].map((k) => cylinder(0.13, 0.13, 6, 6, '#8b8f92', [k * 3.2, 3, 0])),
        box(8, 2.6, 0.15, '#1c6b45', [0, 5.6, 0]), box(7.6, 2.2, 0.18, '#207a50', [0, 5.6, 0]),
        box(5, 0.32, 0.22, '#ffffff', [-0.6, 6.1, 0]), box(3.6, 0.32, 0.22, '#ffffff', [-1.3, 5.3, 0]), box(1, 1.1, 0.22, '#f1c232', [3, 5.7, 0]),
      ]),
    }
  }, [])
  const sign = at(RUN_ON + (path.total - 2 * RUN_ON) * 0.24, 15.5)
  return (
    <group>
      <Layer geometry={g.shoulder} order={-36} color="#b59b71" />
      <Layer geometry={g.asphalt} order={-35} color="#4b4a4c" />
      <Layer geometry={g.median} order={-34} color="#8a7a4e" />
      <Layer geometry={g.lines} order={-33} color="#f1eee2" />
      <Instances geometry={g.dash} items={g.dashes} renderOrder={-33}>
        <meshLambertMaterial color="#f1eee2" depthWrite={false} />
      </Instances>
      <Instances geometry={g.shrub} items={g.shrubs} castShadow />
      <mesh geometry={g.sign} position={[sign.x, 0, sign.z]} rotation={[0, sign.yaw + Math.PI, 0]} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <Traffic kind="lorry" count={16} seed={11} />
      <Traffic kind="bus" count={10} seed={12} />
      <Traffic kind="auto" count={16} seed={13} />
    </group>
  )
}
