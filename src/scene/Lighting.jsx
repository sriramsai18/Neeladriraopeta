import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { LIGHTING } from '../config/lighting.js'
import { useStore } from '../lib/store.js'

const COLOR_KEYS = ['sun', 'sky', 'earth', 'top', 'middle', 'horizon', 'fog', 'disc']
const NUMBER_KEYS = ['sunPower', 'fill', 'fogNear', 'fogFar']
const direction = ({ bearing, elevation }) => {
  const [b, e] = [(bearing * Math.PI) / 180, (elevation * Math.PI) / 180]
  return new THREE.Vector3(Math.sin(b) * Math.cos(e), Math.sin(e), -Math.cos(b) * Math.cos(e))
}
const read = (preset) => ({
  ...Object.fromEntries(COLOR_KEYS.map((k) => [k, new THREE.Color(preset[k])])),
  ...Object.fromEntries(NUMBER_KEYS.map((k) => [k, preset[k]])),
  dir: direction(preset),
})
const DOME = 3200
const mix = new THREE.Color()
const [across, along, snapped] = [0, 0, 0].map(() => new THREE.Vector3())

/** Sun, sky dome and haze. Switching mood eases every value instead of cutting. */
export default function Lighting() {
  const light = useStore((s) => s.light)
  const controls = useThree((s) => s.controls)
  const goal = useMemo(() => read(LIGHTING[light]), [light])
  const now = useRef(null)
  const refs = { sun: useRef(), target: useRef(), hemi: useRef(), dome: useRef(), disc: useRef(), fog: useRef() }
  const shadowSize = useRef(0)
  const small = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  const dome = useMemo(() => {
    const g = new THREE.SphereGeometry(DOME, 32, 24)
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
    return g
  }, [])

  useFrame(({ camera }, dt) => {
    const { sun, target, hemi, disc, fog } = refs
    const first = !now.current
    if (first) now.current = read(LIGHTING[light])
    const n = now.current
    const k = first ? 1 : 1 - Math.exp(-dt * 3.2)
    COLOR_KEYS.forEach((key) => n[key].lerp(goal[key], k))
    NUMBER_KEYS.forEach((key) => (n[key] += (goal[key] - n[key]) * k))
    n.dir.lerp(goal.dir, k).normalize()

    sun.current.color.copy(n.sun)
    sun.current.intensity = n.sunPower
    hemi.current.color.copy(n.sky)
    hemi.current.groundColor.copy(n.earth)
    hemi.current.intensity = n.fill
    fog.current.color.copy(n.fog)

    // The shadow map follows the view: tight and crisp up close, wide from above.
    const focus = controls?.target ?? target.current.position
    const distance = camera.position.distanceTo(focus)
    // Haze is for the horizon: from high up it backs off so the whole village stays clear.
    const clear = Math.max(1, distance / 700)
    fog.current.near = n.fogNear * clear
    fog.current.far = n.fogFar * clear
    const size = Math.min(640, Math.max(55, distance * 0.85))
    if (Math.abs(size - shadowSize.current) > shadowSize.current * 0.12) {
      shadowSize.current = size
      const { shadow } = sun.current
      Object.assign(shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 50, far: 1900 })
      shadow.camera.updateProjectionMatrix()
      shadow.normalBias = size / 700
    }
    // Move the shadow map in whole texels only. Otherwise every shadow edge shivers while the camera travels.
    const texel = (shadowSize.current * 2) / (small ? 1024 : 2048)
    across.set(0, 1, 0).cross(n.dir).normalize()
    along.copy(n.dir).cross(across)
    snapped.copy(focus)
    for (const axis of [across, along]) {
      const at = focus.dot(axis)
      snapped.addScaledVector(axis, Math.round(at / texel) * texel - at)
    }
    target.current.position.copy(snapped)
    target.current.updateMatrixWorld()
    sun.current.target = target.current
    sun.current.position.copy(snapped).addScaledVector(n.dir, 900)

    const { position, color } = dome.attributes
    if (first || Math.abs(n.sunPower - goal.sunPower) > 0.002) {
      for (let i = 0; i < position.count; i++) {
        const h = position.getY(i) / DOME
        if (h < 0.32) mix.copy(n.horizon).lerp(n.middle, Math.max(0, h) / 0.32)
        else mix.copy(n.middle).lerp(n.top, Math.min(1, (h - 0.32) / 0.5))
        color.setXYZ(i, mix.r, mix.g, mix.b)
      }
      color.needsUpdate = true
    }
    refs.dome.current.position.set(camera.position.x, 0, camera.position.z)
    disc.current.position.copy(camera.position).addScaledVector(n.dir, DOME * 0.92)
    disc.current.lookAt(camera.position)
    disc.current.material.color.copy(n.disc)
  })

  return (
    <>
      <fog ref={refs.fog} attach="fog" args={['#ecc190', 500, 2300]} />
      <hemisphereLight ref={refs.hemi} />
      <directionalLight ref={refs.sun} castShadow shadow-mapSize={small ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0004} />
      <object3D ref={refs.target} />
      <mesh ref={refs.dome} geometry={dome} renderOrder={-100} frustumCulled={false}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh ref={refs.disc} renderOrder={-99}>
        <circleGeometry args={[78, 40]} />
        <meshBasicMaterial fog={false} toneMapped={false} depthWrite={false} />
      </mesh>
    </>
  )
}
