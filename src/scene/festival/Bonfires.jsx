import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import bonfires from '../../config/bonfires.json'
import { LIGHTING } from '../../config/lighting.js'
import { landmarkPosition } from '../../lib/geo.js'
import { useStore } from '../../lib/store.js'
import Bonfire from './Bonfire.jsx'

/** The big fire at the celebrations and a smaller one at each junction, sharing one lamp that moves to the nearest fire. */
export default function Bonfires() {
  const main = useStore((s) => s.landmarks.find((l) => l.id === 'bhogi'))
  const glow = useStore((s) => LIGHTING[s.light].glow)
  const controls = useThree((s) => s.controls)
  const lamp = useRef()
  const fires = useMemo(() => [{ id: 'bhogi', at: landmarkPosition(main), scale: 1 }, ...bonfires.junctions], [main])
  useFrame(({ clock }) => {
    if (!lamp.current || !controls) return
    const { x, z } = controls.target
    const near = fires.reduce((a, b) => (Math.hypot(b.at[0] - x, b.at[1] - z) < Math.hypot(a.at[0] - x, a.at[1] - z) ? b : a))
    const t = clock.elapsedTime
    lamp.current.position.set(near.at[0], 3.4 * near.scale + 0.6, near.at[1])
    lamp.current.intensity = (80 + glow * 560) * near.scale * (1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05)
  })
  return (
    <>
      {fires.map((f) => <Bonfire key={f.id} position={[f.at[0], 0, f.at[1]]} scale={f.scale} />)}
      <pointLight ref={lamp} color="#ff8a3a" distance={60} decay={1.6} />
    </>
  )
}
