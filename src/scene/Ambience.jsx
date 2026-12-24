import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import bonfires from '../config/bonfires.json'
import { TOUR } from '../config/tour.js'
import { landmarkPosition } from '../lib/geo.js'
import { hud } from '../lib/hud.js'
import { setSounds, startSound } from '../lib/sound.js'
import { getState, useStore } from '../lib/store.js'

const NEAR_FIRE = 95 // metres: further off, a junction fire is not heard
const NEAR_FAIR = 150
const BIRDSONG = 9 // seconds of birds on arriving somewhere in the morning, then quiet
const [ahead, side, up, to] = [0, 0, 0, 0].map(() => new THREE.Vector3())

/**
 * Sound belongs to the place on screen. Travelling is silent.
 * A bonfire crackles only while the camera stands still with that fire in the picture.
 * Crackers, with the big bonfire, only at the celebrations. Birds only in the morning, for a few seconds on arriving.
 */
export default function Ambience() {
  const landmarks = useStore((s) => s.landmarks)
  const { fires, fair } = useMemo(() => {
    const at = (id) => landmarkPosition(landmarks.find((l) => l.id === id))
    return { fires: bonfires.junctions.map((j) => j.at), fair: at('arena') }
  }, [landmarks])
  const wait = useRef(0)
  const birds = useRef({ place: null, until: 0 })

  useEffect(() => {
    const wake = () => startSound()
    const events = ['pointerup', 'click', 'keydown']
    events.forEach((e) => window.addEventListener(e, wake))
    return () => {
      events.forEach((e) => window.removeEventListener(e, wake))
      setSounds({})
    }
  }, [])

  useFrame(({ camera, controls, size, clock }, dt) => {
    wait.current -= dt
    if (wait.current > 0 || !controls) return
    wait.current = 0.1
    const { entered, muted, light, mode, view, atStop, atPlace, route } = getState()
    if (!entered || muted || hud.travelling) return setSounds({})

    ahead.copy(controls.target).sub(camera.position).normalize()
    side.copy(ahead).cross(camera.up).normalize()
    up.copy(side).cross(ahead)
    const tall = Math.tan((camera.fov * Math.PI) / 360)
    /** Distance to a spot if it is in the picture, else Infinity. */
    const seen = ([x, z]) => {
      to.set(x, 2, z).sub(camera.position)
      const depth = to.dot(ahead)
      const inside = depth > 0 && Math.abs(to.dot(up)) < depth * tall && Math.abs(to.dot(side)) < (depth * tall * size.width) / size.height
      return inside ? to.length() : Infinity
    }
    const onTour = mode === 'tour' && atStop !== null && !route
    const celebrating = onTour ? TOUR[atStop].landmark === 'arena' : seen(fair) < NEAR_FAIR
    if (celebrating) return setSounds({ crackers: 0.85, fire: 0.6 })

    const morning = light === 'day'
    const place = morning ? `${view.id}:${atStop}:${atPlace}` : null
    if (place !== birds.current.place) birds.current = { place, until: clock.elapsedTime + BIRDSONG }
    const fire = Math.min(...fires.map(seen))
    setSounds({
      fire: fire < NEAR_FIRE ? Math.max(0.3, 1.15 - fire / 90) * (morning ? 0.4 : 1) : 0,
      birds: morning && clock.elapsedTime < birds.current.until ? 1 : 0,
    })
  })
  return null
}
