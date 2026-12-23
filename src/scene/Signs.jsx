import { useMemo } from 'react'
import * as THREE from 'three'
import { textTexture } from '../lib/rangoli.js'
import { useStore } from '../lib/store.js'

const FONT = '"Anek Telugu", "Noto Sans Telugu", sans-serif'
function cross(g, x, y, size, back, front) {
  g.fillStyle = back
  g.fillRect(x, y, size, size)
  g.fillStyle = front
  g.fillRect(x + size * 0.38, y + size * 0.16, size * 0.24, size * 0.68)
  g.fillRect(x + size * 0.16, y + size * 0.38, size * 0.68, size * 0.24)
}
/** Largest font size, up to max, at which the text fits. */
function fit(g, text, weight, max, width) {
  g.font = `${weight} ${max}px ${FONT}`
  const size = Math.min(max, (max * width) / g.measureText(text).width)
  g.font = `${weight} ${size}px ${FONT}`
}
const Sign = ({ map, size, shade, ...props }) => (
  <mesh {...props}>
    <planeGeometry args={size} />
    <meshBasicMaterial map={map} color={shade} toneMapped={false} side={THREE.DoubleSide} />
  </mesh>
)

/** Name board over the consulting room, and a clinic cross on a post by the gate. */
export function HouseSigns({ landmark, position }) {
  const evening = useStore((s) => s.light === 'evening')
  const [person, title = ''] = landmark.name.split(/,\s*/)
  const board = useMemo(() => textTexture(1024, 288, (g, w, h) => {
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#0b7a4b'
    g.fillRect(0, h - 26, w, 26)
    cross(g, 28, 36, 190, '#0b7a4b', '#ffffff')
    g.fillStyle = '#23306b'
    g.textBaseline = 'middle'
    fit(g, person, 700, 84, w - 280)
    g.fillText(person, 246, 88)
    g.fillStyle = '#0b7a4b'
    fit(g, title, 700, 76, w - 280)
    g.fillText(title, 246, 186)
  }), [person, title])
  const mark = useMemo(() => textTexture(256, 256, (g) => cross(g, 0, 0, 256, '#0b7a4b', '#ffffff')), [])
  const shade = evening ? '#ffffff' : '#f1efe8'
  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, ((landmark.rotationDeg ?? 0) * Math.PI) / 180, 0]} scale={landmark.scale ?? 1}>
      <Sign map={board} size={[4.9, 1.38]} shade={shade} position={[4.8, 4.42, 4.95]} />
      <Sign map={mark} size={[1.15, 1.15]} shade={shade} position={[7.1, 5.5, 6.72]} />
    </group>
  )
}

/** The canal's name, written along the water the way a map would. */
export function CanalName({ landmark, position }) {
  const map = useMemo(() => textTexture(1280, 256, (g, w, h) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    g.font = `700 190px ${FONT}`
    g.strokeStyle = 'rgba(20,60,76,.75)'
    g.lineWidth = 20
    g.strokeText(landmark.name, w / 2, h / 2 + 8)
    g.fillStyle = '#ffffff'
    g.fillText(landmark.name, w / 2, h / 2 + 8)
  }), [landmark.name])
  const yaw = ((landmark.rotationDeg ?? 0) * Math.PI) / 180
  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, yaw, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[25, 0, -0.4]} renderOrder={-8}>
        <planeGeometry args={[44, 8.8]} />
        <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
    </group>
  )
}
