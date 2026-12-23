import { useMemo } from 'react'
import * as THREE from 'three'
import village from '../data/village.json'
import { polygons, ribbons } from '../lib/flat.js'
import { toLatLon } from '../lib/geo.js'
import { seeded } from '../lib/random.js'
import { setState, updateLandmark, useStore } from '../lib/store.js'

// Everything on the ground is truly flat. Layers are painted in order without writing depth,
// so nothing flickers and roads never float.
export function Layer({ geometry, color, order, children, ...props }) {
  return (
    <mesh geometry={geometry} renderOrder={order} receiveShadow {...props}>
      {children ?? <meshLambertMaterial color={color} depthWrite={false} />}
    </mesh>
  )
}

const EXTENT = 4200
function earthGeometry() {
  const g = new THREE.PlaneGeometry(EXTENT, EXTENT, 150, 150)
  g.rotateX(-Math.PI / 2)
  const { position } = g.attributes
  const rnd = seeded(5)
  const waves = Array.from({ length: 9 }, (_, i) => ({ a: rnd.range(0, 6.3), k: 0.0025 * 1.55 ** i, p: rnd.range(0, 6.3) }))
  const [dry, grass, scrub] = ['#a3925f', '#86904f', '#748348'].map((h) => new THREE.Color(h))
  const c = new THREE.Color()
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)]
    const n = waves.reduce((sum, w) => sum + Math.sin((x * Math.cos(w.a) + z * Math.sin(w.a)) * w.k + w.p), 0) / 4.5
    c.copy(grass).lerp(n > 0 ? dry : scrub, Math.min(1, Math.abs(n) * 0.8))
    colors.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return g
}

const SURFACE = { earth: '#c7a673', red: '#b97e4f', lane: '#b3a893', paved: '#a8a29a' }
const CROP = { paddy: '#5d8f3f', stubble: '#c9a857', wet: '#6c9a68' }

export default function Ground() {
  const moving = useStore((s) => s.moving)
  const g = useMemo(() => {
    const byKey = (list, key) => Object.groupBy?.(list, (r) => r[key]) ?? list.reduce((m, r) => ({ ...m, [r[key]]: [...(m[r[key]] ?? []), r] }), {})
    return {
      earth: earthGeometry(),
      settled: polygons(village.settled),
      bare: polygons(village.bare),
      crops: Object.entries(byKey(village.fields, 'crop')).map(([crop, list]) => [crop, polygons(list.map((f) => f.points))]),
      bunds: ribbons(village.fields.map((f) => ({ points: [...f.points, f.points[0]], width: 1.4 }))),
      verges: ribbons(village.roads.map((r) => ({ ...r, width: r.width + 2.2 }))),
      roads: Object.entries(byKey(village.roads, 'surface')).map(([surface, list]) => [surface, ribbons(list)]),
    }
  }, [])

  const placePin = (e) => {
    if (!moving || e.delta > 5) return // a drag turns the view, it does not place a pin
    e.stopPropagation()
    const { lat, lon } = toLatLon(e.point.x, e.point.z)
    updateLandmark(moving, { lat: +lat.toFixed(6), lon: +lon.toFixed(6), positionSource: 'edited' })
    setState({ moving: null })
  }

  return (
    <group>
      <Layer geometry={g.earth} order={-50} onClick={moving ? placePin : undefined}>
        <meshLambertMaterial vertexColors depthWrite={false} />
      </Layer>
      <Layer geometry={g.settled} order={-49} color="#b79a70" />
      <Layer geometry={g.bare} order={-48} color="#cdb07c" />
      {g.crops.map(([crop, geometry]) => <Layer key={crop} geometry={geometry} order={-47} color={CROP[crop]} />)}
      <Layer geometry={g.bunds} order={-46} color="#8c8350" />
      <Layer geometry={g.verges} order={-40} color="#a98f63" />
      {g.roads.map(([surface, geometry]) => <Layer key={surface} geometry={geometry} order={-39} color={SURFACE[surface]} />)}
    </group>
  )
}
