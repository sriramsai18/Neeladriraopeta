import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useStore } from '../../lib/store.js'
import { merge, triangles } from '../../lib/parts.js'

const SAG = 6 // straight pieces per string
const COLORS = ['#e5325a', '#ffc21a', '#2f9e62', '#2f7fc1', '#ff7a1a', '#8e3fa8', '#f6f3ea', '#17a2a2']
const o = new THREE.Object3D()
const v = new THREE.Vector3()

function kiteGeometry() {
  const both = (a, b, c) => [a, b, c, a, c, b]
  const [top, right, bottom, left, mid] = [[0, 1.25, 0], [1.05, 0.1, 0.12], [0, -1.15, 0], [-1.05, 0.1, 0.12], [0, 0.1, 0.02]]
  const tail = []
  for (let i = 0; i < 5; i++) {
    const [y, x] = [-1.15 - i * 0.62, Math.sin(i * 1.5) * 0.22]
    tail.push(...both([x, y, 0], [x + 0.14, y - 0.62, 0], [x - 0.14, y - 0.62, 0]))
  }
  return merge([triangles([...both(top, mid, right), ...both(bottom, left, mid)], '#ffffff'), triangles([...both(top, left, mid), ...both(bottom, mid, right)], '#fff3b8'), triangles(tail, '#ffffff')])
}

/** Kites over the celebrations: three even tiers, fanned out so no two strings cross. */
export function formation(flyers, [cx, cz]) {
  const tiers = [{ n: 7, height: 19, back: 4, span: 62 }, { n: 8, height: 30, back: 14, span: 84 }, { n: 7, height: 41, back: 26, span: 74 }]
  return tiers.flatMap(({ n, height, back, span }, t) =>
    Array.from({ length: n }, (_, i) => {
      const u = i / (n - 1)
      const from = flyers[Math.round(u * (flyers.length - 1))]
      return { from: [from[0], 1.5, from[1]], at: [cx - 6 + (u - 0.5) * span, height + Math.sin(u * Math.PI) * 4, cz - back], color: COLORS[(i * 3 + t * 2) % COLORS.length], phase: i * 0.8 + t * 2.1, size: 1.5 }
    }),
  )
}

/** A few more flown from rooftops, spaced on a regular pattern over the village. */
export function rooftops(houses) {
  const out = []
  ;[-190, -75, 40, 165, 290].forEach((x, i) =>
    [-70, 40, 150].forEach((z, j) => {
      const [gx, gz] = [x + (j % 2) * 50, z]
      const home = houses.reduce((a, b) => (Math.hypot(b.x - gx, b.z - gz) < Math.hypot(a.x - gx, a.z - gz) ? b : a))
      const roof = home.height * home.storeys + 1.5
      out.push({ from: [home.x, roof, home.z], at: [home.x - 13, roof + 24 + ((i + j) % 2) * 7, home.z - 6], color: COLORS[(i * 3 + j) % COLORS.length], phase: i * 1.7 + j, size: 1.6 })
    }),
  )
  return out
}

/** Paper kites on an easterly breeze. Each holds its own patch of sky and only sways within it. */
export default function Kites({ kites }) {
  const mesh = useRef()
  const evening = useStore((s) => s.light === 'evening')
  const count = kites.length
  const g = useMemo(() => {
    const strings = new THREE.BufferGeometry()
    strings.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * SAG * 6), 3))
    return { geometry: kiteGeometry(), strings }
  }, [count])
  useFrame(({ clock }) => {
    if (!mesh.current) return
    const t = clock.elapsedTime
    const { position } = g.strings.attributes
    kites.forEach((k, i) => {
      const a = t * 0.55 + k.phase
      v.set(k.at[0] + Math.sin(a) * 1.3, k.at[1] + Math.sin(a * 1.6) * 0.9, k.at[2] + Math.cos(a * 0.8) * 1.1)
      o.position.copy(v)
      o.rotation.set(-0.3 + Math.sin(a * 1.9) * 0.07, 0.45 + Math.sin(a * 0.9) * 0.2, 0.08 + Math.cos(a) * 0.14)
      o.scale.setScalar(k.size)
      o.updateMatrix()
      mesh.current.setMatrixAt(i, o.matrix)
      for (let j = 0; j < SAG; j++)
        for (let e = 0; e < 2; e++) {
          const s = (j + e) / SAG
          position.setXYZ((i * SAG + j) * 2 + e, k.from[0] + (v.x - k.from[0]) * s, k.from[1] + (v.y - k.from[1]) * s ** 1.35, k.from[2] + (v.z - k.from[2]) * s)
        }
    })
    mesh.current.instanceMatrix.needsUpdate = true
    position.needsUpdate = true
  })
  return (
    <group>
      <KiteMesh refTo={mesh} geometry={g.geometry} key={count} items={kites} shade={evening ? '#8f95c4' : '#ffffff'} />
      <lineSegments geometry={g.strings} frustumCulled={false}><lineBasicMaterial color="#fffdf2" transparent opacity={0.4} /></lineSegments>
    </group>
  )
}

function KiteMesh({ refTo, geometry, items, shade }) {
  const paint = (m) => {
    refTo.current = m
    if (!m || m.instanceColor) return
    items.forEach((item, i) => m.setColorAt(i, new THREE.Color(item.color)))
  }
  return (
    <instancedMesh ref={paint} args={[geometry, undefined, items.length]} frustumCulled={false} castShadow>
      <meshBasicMaterial vertexColors color={shade} side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  )
}
