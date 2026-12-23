import { useMemo } from 'react'
import site from '../../config/site.json'
import village from '../../data/village.json'
import { polygons } from '../../lib/flat.js'
import { FESTIVAL } from '../../lib/geo.js'
import { useStore } from '../../lib/store.js'
import { Layer } from '../Ground.jsx'
import Arena from './Arena.jsx'
import Harvest from './Harvest.jsx'
import Muggulu from './Muggulu.jsx'

/** The celebration ground just across the canal bridge. Offsets come from landmarks.json, so pins and props move together. */
export default function FestivalGround() {
  const landmarks = useStore((s) => s.landmarks)
  const at = useMemo(() => Object.fromEntries(landmarks.filter((l) => l.festivalOffset).map((l) => [l.id, l.festivalOffset])), [landmarks])
  const ground = useMemo(() => polygons(Object.values(village.grounds)), [])
  const spot = (id) => [at[id][0], 0, at[id][1]]
  return (
    <>
      <Layer geometry={ground} order={-37} color="#cdb07c" />
      <group position={[FESTIVAL[0], 0, FESTIVAL[1]]} rotation={[0, (site.festival.rotationDeg * Math.PI) / 180, 0]}>
        <Arena position={spot('arena')} />
        <Muggulu position={spot('muggulu')} />
        <Harvest />
      </group>
    </>
  )
}
