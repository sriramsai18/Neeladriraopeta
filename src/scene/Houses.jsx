import { useMemo } from 'react'
import * as THREE from 'three'
import { NEIGHBOURS } from '../config/friends.js'
import village from '../data/village.json'
import { LIGHTING } from '../config/lighting.js'
import { distanceToPolyline, landmarkPosition } from '../lib/geo.js'
import { box, cylinder, gable, merge } from '../lib/parts.js'
import { seeded } from '../lib/random.js'
import { rangoliTexture } from '../lib/rangoli.js'
import { useStore } from '../lib/store.js'
import Instances from './Instances.jsx'

// Unit-sized pieces, stretched to each traced footprint. +z is the street side.
const wallGeometry = () => merge([
  box(1, 1, 1, '#ffffff', [0, 0.5, 0]),
  box(1.02, 0.1, 1.02, '#a89c8b', [0, 0.04, 0]),
  box(0.15, 0.66, 0.02, '#6b4326', [0, 0.38, 0.505]),
])
const windowGeometry = () => merge([[-0.32, 0.32].map((x) => box(0.17, 0.3, 0.02, '#ffffff', [x, 0.56, 0.506])), [-0.2, 0.25].map((z) => [-1, 1].map((k) => box(0.02, 0.28, 0.14, '#ffffff', [k * 0.506, 0.56, z])))])
const terraceGeometry = () => merge([
  box(1.06, 0.18, 1.06, '#ffffff', [0, 0.09, 0]),
  [-1, 1].map((k) => [box(1.06, 0.7, 0.03, '#f4efe4', [0, 0.5, k * 0.515]), box(0.03, 0.7, 1.06, '#f4efe4', [k * 0.515, 0.5, 0])]),
  box(0.32, 2.1, 0.34, '#ece6d8', [0.3, 1.1, -0.28]), box(0.38, 0.14, 0.4, '#ffffff', [0.3, 2.2, -0.28]),
  cylinder(0.09, 0.09, 1.2, 10, '#33363a', [-0.3, 0.8, -0.3]),
])
const pitchedGeometry = () => merge([gable(1.2, 1, 1.24, '#ffffff'), box(1.22, 0.07, 0.06, '#e9d2c2', [0, 0.99, 0]), box(1.05, 0.05, 0.36, '#e2cbb8', [0, -0.12, 0.66], [0.3, 0, 0])])
const compoundGeometry = () => merge([
  box(1, 1, 0.02, '#ffffff', [0, 0.5, -0.49]), [-1, 1].map((k) => [box(0.02, 1, 1, '#ffffff', [k * 0.49, 0.5, 0]), box(0.36, 1, 0.02, '#ffffff', [k * 0.32, 0.5, 0.49]), box(0.04, 1.3, 0.04, '#d8b25a', [k * 0.14, 0.65, 0.49])]),
])

const PAINT = ['#f4efe2', '#f3dfa8', '#bfdcc0', '#b9d7e6', '#efc3b4', '#e8c98d', '#f7f4ec', '#d6cfe3', '#a9d0c5', '#f2d9c7']
const TINT = [['#dcd6c6', 0.62], ['#b4532f', 0.68], ['#6f9cc4', 0.5]]

export function useHouses() {
  const landmarks = useStore((s) => s.landmarks)
  return useMemo(() => {
    const clearings = landmarks.filter((l) => l.footprint).map((l) => [...landmarkPosition(l), l.footprint])
    const family = landmarks.filter((l) => l.profile).map(landmarkPosition)
    const r = seeded(21)
    const traced = village.houses.length
    const all = [...village.houses, ...NEIGHBOURS]
    const centres = all.map((h) => [h[0], h[1]])
    return all
      .map(([x, z, w, d, yaw, roof, storeys, tone], i) => {
        const wall = r.pick(PAINT)
        const height = r.range(2.9, 3.4)
        const [tint, k] = TINT[roof]
        const roofColor = `#${new THREE.Color(`#${tone}`).lerp(new THREE.Color(tint), k).getHexString()}`
        const luck = r.next()
        let gap = Infinity
        centres.forEach(([a, b], j) => { if (j !== i) gap = Math.min(gap, Math.hypot(a - x, b - z)) })
        // Close neighbours stay single-storey, so the family house stands out on its street.
        const low = family.some(([a, b]) => Math.hypot(a - x, b - z) < 30)
        return { x, z, w, d, yaw, roof, storeys: low ? 1 : storeys, wall, height, roofColor, walled: gap > 11.8 && luck < 0.75, luck, placed: i >= traced }
      })
      .filter((h) => h.placed || clearings.every(([x, z, radius]) => Math.hypot(h.x - x, h.z - z) > radius))
  }, [landmarks])
}

const laneNames = ['Temple Lane', 'New Colony Road', 'Street 6']
export default function Houses() {
  const houses = useHouses()
  const light = useStore((s) => s.light)
  const g = useMemo(() => {
    const plane = new THREE.PlaneGeometry(1, 1)
    plane.rotateX(-Math.PI / 2)
    return { walls: wallGeometry(), windows: windowGeometry(), terrace: terraceGeometry(), pitched: pitchedGeometry(), compound: compoundGeometry(), plane }
  }, [])
  const muggu = useMemo(() => rangoliTexture(1), [])
  const items = useMemo(() => {
    const out = { walls: [], windows: [], terrace: [], pitched: [], compound: [], muggulu: [] }
    const lanes = village.roads.filter((r) => laneNames.includes(r.name))
    for (const h of houses) {
      const { x, z, w, d, yaw } = h
      const top = h.height * h.storeys
      for (let i = 0; i < h.storeys; i++) {
        out.walls.push({ p: [x, i * h.height, z], yaw, s: [w, h.height, d], color: h.wall })
        out.windows.push({ p: [x, i * h.height, z], yaw, s: [w, h.height, d] })
      }
      if (h.roof === 0) out.terrace.push({ p: [x, top, z], yaw, s: [w, 1, d], color: h.roofColor })
      else out.pitched.push({ p: [x, top, z], yaw, s: [w, h.roof === 1 ? 2.1 : 1.1, d], color: h.roofColor })
      if (h.walled) out.compound.push({ p: [x, 0, z], yaw, s: [w + 2.6, 1.25, d + 2.6], color: h.wall })
      // Thresholds on the main lanes get a muggu, as they would on a Sankranti morning.
      if (h.luck < 0.8 && lanes.some((l) => distanceToPolyline(x, z, l.points) < d / 2 + 7)) {
        const reach = d / 2 + 1.7
        out.muggulu.push({ p: [x + Math.sin(yaw) * reach, 0, z + Math.cos(yaw) * reach], yaw, s: 2.3 })
      }
    }
    return out
  }, [houses])
  const { glow } = LIGHTING[light]
  return (
    <group>
      <Instances geometry={g.walls} items={items.walls} castShadow receiveShadow />
      <Instances geometry={g.terrace} items={items.terrace} castShadow receiveShadow />
      <Instances geometry={g.pitched} items={items.pitched} castShadow receiveShadow />
      <Instances geometry={g.compound} items={items.compound} castShadow receiveShadow />
      <Instances geometry={g.windows} items={items.windows}>
        <meshLambertMaterial color="#3b4650" emissive="#ffb347" emissiveIntensity={glow * 1.5} />
      </Instances>
      <Instances geometry={g.plane} items={items.muggulu} renderOrder={-20}>
        <meshLambertMaterial map={muggu} transparent depthWrite={false} />
      </Instances>
    </group>
  )
}
