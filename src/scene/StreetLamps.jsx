import { useMemo } from 'react'
import * as THREE from 'three'
import village from '../data/village.json'
import { LIGHTING } from '../config/lighting.js'
import { pathSampler } from '../lib/geo.js'
import { ball, box, cylinder, merge } from '../lib/parts.js'
import { glowTexture } from '../lib/rangoli.js'
import { useStore } from '../lib/store.js'
import Instances from './Instances.jsx'

const LIT = ['New Colony Road', 'Temple Lane', 'Colony lane', 'Street 6', 'Sivalayam Road', 'Street 4', 'Canal bridge road', 'Celebration road']

/** Poles along the main lanes. Pools of light are painted on the ground, which is far cheaper than real lamps. */
export default function StreetLamps() {
  const light = useStore((s) => s.light)
  const g = useMemo(() => {
    const pool = new THREE.PlaneGeometry(17, 17)
    pool.rotateX(-Math.PI / 2)
    return {
      pole: merge([cylinder(0.08, 0.13, 6.4, 6, '#a7a196', [0, 3.2, 0]), box(1.3, 0.09, 0.09, '#a7a196', [0.6, 6.3, 0])]),
      bulb: ball(0.24, '#ffffff', [1.2, 6.15, 0], [1.4, 0.7, 1]),
      pool,
    }
  }, [])
  const items = useMemo(() => {
    const out = []
    for (const road of village.roads.filter((r) => LIT.includes(r.name))) {
      const path = pathSampler(road.points)
      for (let s = 10; s < path.total; s += 34) {
        const p = path.at(s)
        const side = road.width / 2 + 0.3
        out.push({ p: [p.x + p.dz * side, 0, p.z - p.dx * side], yaw: Math.atan2(p.dx, p.dz) })
      }
    }
    return out
  }, [])
  const glow = useMemo(() => glowTexture(), [])
  const on = LIGHTING[light].glow
  return (
    <group>
      <Instances geometry={g.pole} items={items} />
      <Instances geometry={g.bulb} items={items}>
        <meshBasicMaterial color={on > 0.2 ? '#ffe2a0' : '#dcdcd4'} toneMapped={false} />
      </Instances>
      {on > 0.5 && (
        <Instances geometry={g.pool} items={items} renderOrder={-15}>
          <meshBasicMaterial map={glow} color="#ffb454" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
        </Instances>
      )}
    </group>
  )
}
