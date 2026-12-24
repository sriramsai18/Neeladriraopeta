import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { TOUR } from '../config/tour.js'
import { landmarkPosition } from '../lib/geo.js'
import { ball, cone, merge } from '../lib/parts.js'
import { getState, selectLandmark, useStore } from '../lib/store.js'
import { BUILDINGS } from './buildings.js'
import { CanalName, HouseSigns } from './Signs.jsx'
import MedicalCross from '../ui/MedicalCross.jsx'

export const CATEGORY_COLOR = { temple: '#c3123f', civic: '#23306b', school: '#2f7d4f', water: '#1c7c94', festival: '#c77700', home: '#7a2d8c', friend: '#b8361c' }
const PIN_HEIGHT = { temple: 13, office: 9.5, hall: 8.5, school: 7, statue: 6.5, bhageeratha: 8.4, home: 10.4, ghat: 5 }

const MAIN = new Set([...TOUR.map((t) => t.landmark), 'shivalayam'])

function Pin({ landmark, geometry, position }) {
  const label = useRef()
  const marker = useRef()
  const spin = useRef()
  const [hover, setHover] = useState(false)
  const selected = useStore((s) => s.selected === landmark.id)
  const height = landmark.house ? landmark.house.storeys * 3.3 + 4 : PIN_HEIGHT[landmark.model] ? PIN_HEIGHT[landmark.model] * (landmark.scale ?? 1) : 8
  useFrame(({ camera, clock, size }) => {
    const d = Math.hypot(camera.position.x - position[0], camera.position.y - height, camera.position.z - position[1])
    // Near the ground only close labels show, so they never pile up on the horizon. From high up all of them do,
    // or on a phone just the main places, which is as many as fit.
    const small = Math.min(size.width, size.height * 1.7) < 700
    const high = camera.position.y > 220 && MAIN.has(landmark.id)
    const reach = high ? Infinity : Math.min(landmark.category === 'festival' ? 190 : 1500, 150 + camera.position.y * 2.8) * (small ? 0.4 : 1)
    if (label.current) label.current.dataset.far = d > reach
    if (marker.current) {
      const s = Math.min(4.5, Math.max(0.8, d / 100)) * (selected || hover ? 1.35 : 1)
      marker.current.scale.setScalar(s)
      spin.current.rotation.y = clock.elapsedTime * 0.8
    }
  })
  // On the tour a pin opens its note. Exploring, it also takes you there.
  const open = () => selectLandmark(landmark.id, getState().mode === 'explore')
  const pick = (e) => {
    e.stopPropagation()
    open()
  }
  return (
    <group ref={marker} position={[position[0], height, position[1]]}>
      <mesh ref={spin} geometry={geometry} onClick={pick} onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}>
        <meshBasicMaterial color={CATEGORY_COLOR[landmark.category]} toneMapped={false} />
      </mesh>
      <group position={[0, 3.3, 0]}>
        <Html center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <button ref={label} type="button" className="pin" tabIndex={-1} data-selected={selected || hover} style={{ '--pin': CATEGORY_COLOR[landmark.category] }} onClick={open}>
            {landmark.model === 'home' && <MedicalCross />}
            <span>{landmark.label ?? landmark.name}</span>
          </button>
        </Html>
      </group>
    </group>
  )
}

export default function Landmarks() {
  const landmarks = useStore((s) => s.landmarks)
  const models = useMemo(() => Object.fromEntries(Object.entries(BUILDINGS).map(([k, build]) => [k, build()])), [])
  const pin = useMemo(() => merge([cone(0.9, 1.9, 4, '#ffffff', [0, 0.95, 0], [Math.PI, 0, 0]), ball(0.95, '#ffffff', [0, 2.2, 0])]), [])
  return landmarks.map((l) => {
    const position = landmarkPosition(l)
    return (
      <group key={l.id}>
        {models[l.model] && (
          <mesh geometry={models[l.model]} position={[position[0], 0, position[1]]} rotation={[0, ((l.rotationDeg ?? 0) * Math.PI) / 180, 0]} scale={l.scale ?? 1} castShadow receiveShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        )}
        {l.model === 'home' && <HouseSigns landmark={l} position={position} />}
        {l.model === 'ghat' && <CanalName landmark={l} position={position} />}
        <Pin landmark={l} geometry={pin} position={position} />
      </group>
    )
  })
}
