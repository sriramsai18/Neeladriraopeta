import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { LIGHTING } from '../../config/lighting.js'
import { ball, box, cylinder, merge } from '../../lib/parts.js'
import { glowTexture } from '../../lib/rangoli.js'
import { seeded } from '../../lib/random.js'
import { useStore } from '../../lib/store.js'

const EMBERS = 60
const o = new THREE.Object3D()
const FLAMES = [
  { r: 1.55, h: 6.2, color: '#e8420c', p: [0, 0], w: 5 }, { r: 1.2, h: 5, color: '#ff7a14', p: [0.55, 0.2], w: 7 }, { r: 1.15, h: 4.6, color: '#ff7a14', p: [-0.5, -0.3], w: 6.2 },
  { r: 0.85, h: 4.1, color: '#ffb52e', p: [0.1, 0.35], w: 8 }, { r: 0.55, h: 3, color: '#fff0a8', p: [0, 0.1], w: 9.5 },
]

export default function Bonfire({ position, scale = 1 }) {
  const light = useStore((s) => s.light)
  const { glow } = LIGHTING[light]
  const flames = useRef()
  const embers = useRef()
  const g = useMemo(() => {
    const r = seeded(4)
    const logs = Array.from({ length: 15 }, (_, i) => {
      const a = (i / 15) * Math.PI * 2
      const lean = 0.52
      return cylinder(0.12, 0.17, 3.5, 6, r.pick(['#6a4326', '#7d5230', '#54341d']), [Math.cos(a) * 0.95, 1.5, Math.sin(a) * 0.95], [Math.sin(a) * -lean, 0, Math.cos(a) * lean])
    })
    const stones = Array.from({ length: 22 }, (_, i) => ball(0.34, i % 2 ? '#8d857a' : '#a39a8c', [Math.cos((i / 22) * 6.283) * 2.7, 0.18, Math.sin((i / 22) * 6.283) * 2.7], [1.2, 0.8, 1], 0))
    // Old household wood waiting to go on, and strings of bhogi pidakalu
    const pile = Array.from({ length: 12 }, (_, i) => box(0.22, 0.2, 2.6, r.pick(['#8a6238', '#6f4a28', '#a27a4b']), [4.8 + (i % 4) * 0.3, 0.12 + Math.floor(i / 4) * 0.21, r.range(-0.2, 0.2)], [0, r.range(-0.12, 0.12), 0]))
    const cakes = Array.from({ length: 16 }, (_, i) => cylinder(0.17, 0.17, 0.06, 8, '#5b452c', [-4.4 + Math.cos(i * 0.39) * 0.75, 0.05, Math.sin(i * 0.39) * 0.75]))
    const ash = new THREE.CircleGeometry(2.6, 28)
    ash.rotateX(-Math.PI / 2)
    const pool = new THREE.PlaneGeometry(34, 34)
    pool.rotateX(-Math.PI / 2)
    return {
      wood: merge([logs, stones, pile, cakes]), ash, pool,
      flames: FLAMES.map((f) => { const c = new THREE.ConeGeometry(f.r, f.h, 9, 3, true); c.translate(0, f.h / 2, 0); return c }),
      ember: new THREE.IcosahedronGeometry(0.055, 0),
      seeds: Array.from({ length: EMBERS }, () => ({ a: r.range(0, 6.28), r: r.range(0.1, 1.1), v: r.range(1.4, 3.4), t: r.range(0, 5), sway: r.range(0.3, 1.2) })),
    }
  }, [])
  const halo = useMemo(() => glowTexture(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    flames.current?.children.forEach((m, i) => {
      const { w } = FLAMES[i]
      m.scale.set(1 + Math.sin(t * w + i) * 0.1, 1 + Math.sin(t * w * 1.3 + i * 2) * 0.16 + Math.sin(t * w * 0.6) * 0.1, 1 + Math.cos(t * w + i) * 0.1)
      m.rotation.set(Math.sin(t * 2.1 + i) * 0.07, t * (i % 2 ? 0.8 : -0.6), Math.cos(t * 1.7 + i) * 0.07)
    })
    if (embers.current) {
      g.seeds.forEach((e, i) => {
        const age = (t * 0.55 + e.t) % 5
        o.position.set(Math.cos(e.a) * e.r + Math.sin(t + e.a) * e.sway * age * 0.3, 1.5 + age * e.v, Math.sin(e.a) * e.r + Math.cos(t * 0.8 + e.a) * e.sway * age * 0.25)
        o.scale.setScalar(Math.max(0.01, 1 - age / 5))
        o.updateMatrix()
        embers.current.setMatrixAt(i, o.matrix)
      })
      embers.current.instanceMatrix.needsUpdate = true
    }
  })
  return (
    <group position={position} scale={scale}>
      <mesh geometry={g.ash} renderOrder={-28}><meshLambertMaterial color="#6d6258" depthWrite={false} /></mesh>
      <mesh geometry={g.pool} renderOrder={-14}><meshBasicMaterial map={halo} color="#ff8a2a" transparent opacity={glow * 0.6} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <mesh geometry={g.wood} castShadow><meshLambertMaterial vertexColors /></mesh>
      <group ref={flames} position={[0, 0.3, 0]}>
        {FLAMES.map((f, i) => (
          <mesh key={i} geometry={g.flames[i]} position={[f.p[0], 0, f.p[1]]} renderOrder={10 + i}>
            <meshBasicMaterial color={f.color} transparent opacity={0.8} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <instancedMesh ref={embers} args={[g.ember, undefined, EMBERS]} frustumCulled={false}><meshBasicMaterial color="#ffb347" toneMapped={false} /></instancedMesh>
    </group>
  )
}
