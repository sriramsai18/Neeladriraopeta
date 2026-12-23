import { useEffect, useMemo } from 'react'
import { gridCanvas, toTexture } from '../lib/blueprint.js'
import site from '../config/site.json'
import { toLocal } from '../lib/geo.js'
import { useStore } from '../lib/store.js'

/** The survey grid, laid flat at real scale. Off until chosen. */
export default function Blueprint() {
  return useStore((s) => s.grid) ? <Sheet /> : null
}

function Sheet() {
  const sheet = useMemo(gridCanvas, [])
  const texture = useMemo(() => toTexture(sheet), [sheet])
  useEffect(() => () => texture.dispose(), [texture])
  const { center, heightMeters: height, rotationDeg } = site.blueprint
  const [x, z] = toLocal(center.lat, center.lon)
  return (
    <group position={[x, 0, z]} rotation={[0, (-rotationDeg * Math.PI) / 180, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[(height * sheet.width) / sheet.height, height, 1]} renderOrder={-10}>
        <planeGeometry />
        <meshBasicMaterial map={texture} transparent opacity={0.25} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
    </group>
  )
}
