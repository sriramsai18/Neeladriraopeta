import { useMemo } from 'react'
import * as THREE from 'three'
import { LANES, PADDY, SWEPT } from '../config/friends.js'
import { polygons, ribbons } from '../lib/flat.js'
import { landmarkPosition } from '../lib/geo.js'
import { ball, box, cylinder, merge } from '../lib/parts.js'
import { rangoliTexture, textTexture } from '../lib/rangoli.js'
import { useStore } from '../lib/store.js'
import { Layer } from './Ground.jsx'

const FLOOR = 3.3 // height of one storey, in metres
const GLASS = '#4a6472'

/** A concrete village house, built to the size in landmarks.json. The front faces +z. upper is how much of the depth the top floor covers. */
function houseGeometry({ width: w, depth: d, storeys, upper = 1, wall, trim }) {
  const front = d / 2
  const parts = [
    box(w + 0.7, 0.5, d + 0.7, '#a89c8b', [0, 0.25, 0]),
    [0, 1].map((i) => box(2.4, 0.25 * (2 - i), 0.45, '#b9ac97', [0, 0.125 * (2 - i), front + 2.35 + i * 0.45])),
  ]
  for (let i = 0; i < storeys; i++) {
    const depth = i ? d * upper : d
    const z = (depth - d) / 2
    const y = 0.5 + i * FLOOR
    const face = z + depth / 2
    const bays = Math.max(2, Math.round(depth / 4.5))
    parts.push(
      box(w, FLOOR, depth, wall, [0, y + FLOOR / 2, z]),
      box(1.15, 2.2, 0.12, '#6b3a1e', [0, y + 1.1, face + 0.03]),
      [-1, 1].map((k) => [
        box(1.35, 1.35, 0.1, '#ffffff', [k * w * 0.32, y + 1.75, face + 0.02]),
        box(1.1, 1.1, 0.12, GLASS, [k * w * 0.32, y + 1.75, face + 0.04]),
        box(1.6, 0.1, 0.55, trim, [k * w * 0.32, y + 2.55, face + 0.25]),
        Array.from({ length: bays }, (_, n) => box(0.1, 1.1, 1.1, GLASS, [k * (w / 2 + 0.02), y + 1.75, z - depth / 2 + ((n + 0.5) * depth) / bays])),
        // Parapet round the roof of each floor
        box(w + 0.3, 0.8, 0.14, wall, [0, y + FLOOR + 0.4, z + (k * (depth + 0.16)) / 2]),
        box(0.14, 0.8, depth + 0.3, wall, [(k * (w + 0.16)) / 2, y + FLOOR + 0.4, z]),
      ]),
      box(w + 0.42, 0.14, depth + 0.42, trim, [0, y + FLOOR + 0.02, z]),
      box(w + 0.02, 0.08, depth + 0.02, '#c9c2b4', [0, y + FLOOR + 0.09, z]),
    )
  }
  // Veranda. Under an upper floor its roof is a balcony with a rail.
  const y = 0.5 + FLOOR
  parts.push(
    box(w + 0.2, 0.18, 2.2, trim, [0, y, front + 1.05]),
    box(w + 0.2, 0.5, 2.1, '#b5a68f', [0, 0.25, front + 1.05]),
    [-1, -0.36, 0.36, 1].map((k) => cylinder(0.13, 0.16, FLOOR - 0.1, 8, '#ffffff', [k * (w / 2 - 0.2), 0.45 + FLOOR / 2, front + 1.9])),
  )
  if (storeys > 1)
    parts.push(
      box(w, 0.08, 0.08, trim, [0, y + 1, front + 2]),
      [-1, 1].map((k) => box(0.08, 0.08, 2, trim, [k * (w / 2 - 0.04), y + 1, front + 1])),
      Array.from({ length: 13 }, (_, n) => box(0.05, 0.95, 0.05, '#ffffff', [(n / 12 - 0.5) * (w - 0.1), y + 0.52, front + 2])),
    )
  // Stair room and water tank on the roof, and a marigold garland for the festival
  const roof = 0.5 + storeys * FLOOR
  const back = 2 - d / 2
  parts.push(
    box(2.4, 2.2, 2.6, wall, [w / 2 - 1.5, roof + 1.1, back]),
    box(2.7, 0.14, 2.9, trim, [w / 2 - 1.5, roof + 2.25, back]),
    cylinder(0.62, 0.62, 1.25, 12, '#2c2f33', [1.3 - w / 2, roof + 0.7, back]),
    Array.from({ length: 25 }, (_, n) => ball(0.15, n % 2 ? '#ff8a1c' : '#ffc21a', [(n / 24 - 0.5) * (w - 0.5), y - 0.3 - 0.32 * Math.abs(Math.sin((n / 24) * Math.PI * 3)), front + 2.1], undefined, 0)),
  )
  return merge(parts)
}

function House({ landmark, variant }) {
  const { house, friend } = landmark
  const [x, z] = landmarkPosition(landmark)
  const geometry = useMemo(() => houseGeometry(house), [house])
  const muggu = useMemo(() => rangoliTexture(variant), [variant])
  const board = useMemo(() => textTexture(1024, 176, (g, w, h) => {
    const font = (size) => `700 ${size}px "Anek Telugu", "Noto Sans Telugu", sans-serif`
    g.fillStyle = house.trim
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#ffffff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = font(110)
    g.font = font(Math.min(110, (110 * (w - 60)) / g.measureText(friend.title).width))
    g.fillText(friend.title, w / 2, h / 2 + 6)
  }), [house.trim, friend.title])
  const wide = Math.min(house.width - 1, 6)
  return (
    <group position={[x, 0, z]} rotation={[0, (landmark.rotationDeg * Math.PI) / 180, 0]}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh position={[0, FLOOR + 1.05, house.depth / 2 + 2.2]}>
        <planeGeometry args={[wide, wide * 0.172]} />
        <meshBasicMaterial map={board} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, house.depth / 2 + 5.2]} renderOrder={-13}>
        <planeGeometry args={[4, 4]} />
        <meshLambertMaterial map={muggu} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}

/** My friends' houses, with the lanes and open ground around them. */
export default function FriendsHouses() {
  const landmarks = useStore((s) => s.landmarks)
  const g = useMemo(() => ({ paddy: polygons([PADDY]), swept: polygons(SWEPT), verges: ribbons(LANES.map((l) => ({ ...l, width: l.width + 2 }))), lanes: ribbons(LANES) }), [])
  return (
    <group>
      <Layer geometry={g.swept} order={-45} color="#c3a679" />
      <Layer geometry={g.paddy} order={-44} color="#5d8f3f" />
      <Layer geometry={g.verges} order={-40} color="#a98f63" />
      <Layer geometry={g.lanes} order={-39} color="#c7a673" />
      {landmarks.filter((l) => l.friend).map((l, i) => <House key={l.id} landmark={l} variant={i} />)}
    </group>
  )
}
