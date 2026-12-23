import { useMemo } from 'react'
import { buildCrowd } from '../lib/crowd.js'
import { landmarkPosition } from '../lib/geo.js'
import { useStore } from '../lib/store.js'
import Bonfires from './festival/Bonfires.jsx'
import Kites, { formation, rooftops } from './festival/Kites.jsx'
import { useHouses } from './Houses.jsx'
import People from './People.jsx'

/** Everything that moves through the whole village: people, junction fires and kites. */
export default function CrowdLayer() {
  const landmarks = useStore((s) => s.landmarks)
  const houses = useHouses()
  const { agents, flyers } = useMemo(() => buildCrowd(landmarks, houses), [landmarks, houses])
  const kites = useMemo(() => [...formation(flyers, landmarkPosition(landmarks.find((l) => l.id === 'kites'))), ...rooftops(houses)], [flyers, landmarks, houses])
  return (
    <>
      <People agents={agents} />
      <Kites kites={kites} />
      <Bonfires />
    </>
  )
}
