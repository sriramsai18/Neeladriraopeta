import { useMemo } from 'react'
import * as THREE from 'three'
import village from '../data/village.json'
import { polygons } from '../lib/flat.js'
import { rangoliTexture } from '../lib/rangoli.js'
import { Layer } from './Ground.jsx'

/** Swept open ground beside the family house: on the house's own left, so on the right as you face it. */
export default function OpenPlot() {
  const g = useMemo(() => {
    const [points] = village.plots
    const plane = new THREE.PlaneGeometry(6.5, 6.5)
    plane.rotateX(-Math.PI / 2)
    const centre = [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length)
    return { ground: polygons([points]), plane, centre }
  }, [])
  const muggu = useMemo(() => rangoliTexture(3), [])
  return (
    <group>
      <Layer geometry={g.ground} order={-38} color="#d8bd8c" />
      <mesh geometry={g.plane} position={[g.centre[0], 0, g.centre[1]]} renderOrder={-13} receiveShadow>
        <meshLambertMaterial map={muggu} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}
