import { useMemo } from 'react'
import * as THREE from 'three'
import { ball, cylinder, merge } from '../../lib/parts.js'
import { rangoliTexture } from '../../lib/rangoli.js'

/** One large muggu with eight around it, dressed with gobbemmalu. */
export default function Muggulu({ position }) {
  const textures = useMemo(() => [0, 1, 2, 3].map((v) => rangoliTexture(v, v === 0 ? 1024 : 512)), [])
  const g = useMemo(() => {
    const plane = new THREE.PlaneGeometry(1, 1)
    plane.rotateX(-Math.PI / 2)
    const swept = new THREE.CircleGeometry(14, 40)
    swept.rotateX(-Math.PI / 2)
    return { plane, swept }
  }, [])
  const designs = useMemo(() => [{ x: 0, z: 0, size: 10.5, v: 0 }, ...Array.from({ length: 8 }, (_, i) => ({ x: Math.cos((i / 8) * 6.283) * 9.4, z: Math.sin((i / 8) * 6.283) * 9.4, size: 4.6, v: 1 + (i % 3) }))], [])
  const gobbemmalu = useMemo(() => {
    const parts = []
    designs.forEach(({ x, z, size }, i) => {
      const n = i === 0 ? 9 : 3
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283
        const r = i === 0 ? (k === 0 ? 0 : 1.05) : 0.42
        const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r]
        const s = size > 6 ? 0.3 : 0.2
        parts.push(ball(s, '#6b4f30', [px, s * 0.7, pz], [1, 0.8, 1], 0), ball(s * 0.55, k % 2 ? '#ff9f1c' : '#ffd23f', [px, s * 1.55, pz], [1.2, 0.6, 1.2], 0))
      }
    })
    // Pots of colour powder left beside the drawings
    ;['#e5325a', '#ffc21a', '#2f9e62', '#2f7fc1'].forEach((c, i) => parts.push(cylinder(0.3, 0.22, 0.28, 10, '#b7693c', [12.4, 0.14, -1.5 + i]), cylinder(0.26, 0.26, 0.06, 10, c, [12.4, 0.29, -1.5 + i])))
    return merge(parts)
  }, [designs])
  return (
    <group position={position}>
      <mesh geometry={g.swept} renderOrder={-28} receiveShadow><meshLambertMaterial color="#9c7a50" depthWrite={false} /></mesh>
      {designs.map((d, i) => (
        <mesh key={i} geometry={g.plane} position={[d.x, 0, d.z]} rotation={[0, i * 0.4, 0]} scale={[d.size, 1, d.size]} renderOrder={-13} receiveShadow>
          <meshLambertMaterial map={textures[d.v]} transparent depthWrite={false} />
        </mesh>
      ))}
      <mesh geometry={gobbemmalu} castShadow><meshLambertMaterial vertexColors /></mesh>
    </group>
  )
}
