import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import village from '../data/village.json'
import { LIGHTING } from '../config/lighting.js'
import { polygons, ribbons } from '../lib/flat.js'
import { BRIDGES } from '../lib/bridges.js'
import { extend } from '../lib/geo.js'
import { box, merge } from '../lib/parts.js'
import { useStore } from '../lib/store.js'
import { Layer } from './Ground.jsx'

const canals = village.canals.map((c) => ({ ...c, points: extend(c.points, 1100) }))

function bridgeGeometry({ length, width }) {
  const posts = Math.max(3, Math.round(length / 4))
  return merge([
    box(width, 0.4, length, '#a9a294', [0, 0.1, 0]),
    [-1, 1].map((side) => [
      box(0.3, 0.25, length, '#e9e4d6', [(side * width) / 2, 1.25, 0]),
      Array.from({ length: posts + 1 }, (_, i) => box(0.3, 1.1, 0.35, i % 2 ? '#e9e4d6' : '#d9a520', [(side * width) / 2, 0.75, (i / posts - 0.5) * length])),
    ]),
  ])
}

export default function Waterways() {
  const light = useStore((s) => s.light)
  const water = useRef()
  const g = useMemo(
    () => ({
      banks: ribbons(canals.map((c) => ({ ...c, width: c.width + (c.width > 40 ? 16 : 9) }))),
      lining: ribbons(canals.map((c) => ({ ...c, width: c.width + 2.4 }))),
      shore: polygons(village.ponds.map((p) => grow(p, 1.09))),
      water: [ribbons(canals), polygons(village.ponds)],
      bridges: BRIDGES.map((b) => ({ ...b, geometry: bridgeGeometry(b) })),
    }),
    [],
  )
  const target = useMemo(() => new THREE.Color(LIGHTING[light].water), [light])
  useFrame((_, dt) => {
    water.current?.children.forEach((m) => m.material.color.lerp(target, 1 - Math.exp(-dt * 3)))
  })
  return (
    <group>
      <Layer geometry={g.banks} order={-45} color="#8f8657" />
      <Layer geometry={g.shore} order={-45} color="#bba87c" />
      <Layer geometry={g.lining} order={-44} color="#cfc6ae" />
      <group ref={water}>
        {g.water.map((geometry, i) => (
          <Layer key={i} geometry={geometry} order={-43}>
            <meshStandardMaterial color={LIGHTING.golden.water} roughness={0.28} metalness={0.1} depthWrite={false} />
          </Layer>
        ))}
      </group>
      {g.bridges.map((b, i) => (
        <mesh key={i} geometry={b.geometry} position={[b.x, 0, b.z]} rotation={[0, b.yaw, 0]} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
    </group>
  )
}

function grow(points, k) {
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length
  const cz = points.reduce((s, p) => s + p[1], 0) / points.length
  return points.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k])
}
