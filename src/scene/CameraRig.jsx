import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { TOUR } from '../config/tour.js'
import { PLAN_VIEW, VIEWS } from '../config/views.js'
import { landmarkPosition } from '../lib/geo.js'
import { hud } from '../lib/hud.js'
import { getState, hasCard, setState, useStore } from '../lib/store.js'
import { ROOM, TRACKS, tourPlace, trackFor } from '../lib/tour.js'

function resolve(id) {
  if (id === 'plan') return PLAN_VIEW
  if (VIEWS[id]) return VIEWS[id]
  const [kind, name, index] = id.split(':')
  if (kind === 'stop') return TOUR[+name]
  if (kind === 'route') return TRACKS[name].stops[0]
  if (kind === 'at') return TRACKS[name].stops[+index]
  const l = getState().landmarks.find((x) => x.id === name)
  if (!l) return null
  const [x, z] = landmarkPosition(l)
  if (kind === 'above') return { target: [x, 0, z], position: [x, 260, z + 1] }
  const [lookX, lookZ] = l.look ?? [0, 0]
  if (l.view) return { target: [x + lookX, 2.5, z + lookZ], position: [x + l.view[0], l.view[1], z + l.view[2]] }
  const yaw = ((l.rotationDeg ?? 0) * Math.PI) / 180 + 0.5
  const reach = l.model ? 34 : l.category === 'festival' ? 38 : 120
  return { target: [x, l.model ? 4 : 2, z], position: [x + Math.sin(yaw) * reach, reach * 0.55, z + Math.cos(yaw) * reach] }
}

const CRUISE = 112 // scroll pixels a second while the tour plays itself
const LINGER = 48 // pace through a stop, where the camera stands still: a little over three seconds each

const FASTEST = 560 // however hard someone scrolls, the camera never goes faster than this
const SETTLE = 0.42 // seconds the camera takes to catch up with a scroll

/** A critically damped spring: speeds up and slows down without a jolt, the same at any frame rate. */
function spring(now, goal, speed, time, dt, most) {
  const w = 2 / time
  const far = most / w / 0.74 // beyond this the pace levels off
  goal = now + Math.max(-far, Math.min(far, goal - now))
  const x = w * dt
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x ** 3)
  const gap = now - goal
  const push = (speed + w * gap) * dt
  return [goal + (gap + push) * decay, (speed - w * push) * decay]
}

const TOUR_TOUCHES = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }
const MAP_TOUCHES = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE }
const ease = (t) => t ** 3 * (t * (6 * t - 15) + 10)
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const pose = { position: new THREE.Vector3(), target: new THREE.Vector3() }

const look = ({ position, target }) => {
  const [x, y, z] = [target.x - position.x, target.y - position.y, target.z - position.z]
  return { distance: Math.hypot(x, y, z) || 1, heading: Math.atan2(x, z), tilt: Math.atan2(y, Math.hypot(x, z)) }
}
/** Moves in a straight line and turns the head evenly, the short way round. Sliding the target instead whips the view when it passes close by. */
function blendPose(from, to, k, position, target) {
  const [a, b] = [look(from), look(to)]
  const turn = Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading))
  const heading = a.heading + turn * k
  const tilt = a.tilt + (b.tilt - a.tilt) * k
  const distance = a.distance * (b.distance / a.distance) ** k
  position.lerpVectors(from.position, to.position, k)
  target.set(position.x + Math.sin(heading) * Math.cos(tilt) * distance, position.y + Math.sin(tilt) * distance, position.z + Math.cos(heading) * Math.cos(tilt) * distance)
}

/** Portrait screens see less width, so step back along the same line of sight. */
function stepBack(position, target, size, most) {
  const aspect = size.width / size.height
  if (aspect < 1) position.sub(target).multiplyScalar(Math.min(most, 1.05 / aspect)).add(target)
}

/**
 * One owner at a time. While the rig flies, tours or rests, OrbitControls is switched off and cannot touch the camera.
 * It is switched on only when the visitor drags, pinches or scrolls to zoom, and then the rig stands back.
 *
 * Two modes. In the tour, scrolling (or swiping up and down) travels and dragging looks around.
 * Exploring frees the camera: scroll or pinch to zoom, one finger to move the map, double-tap to zoom to a place.
 */
export default function CameraRig() {
  const controls = useRef()
  const owner = useRef('rig') // 'rig' or 'visitor'
  const flight = useRef(null)
  const tour = useRef({ goal: 0, now: 0, speed: 0, on: false, blend: 1, from: null, key: 'main', kept: {} })
  const zoom = useRef(1)
  const beat = useRef(1 / 60)
  const film = useRef(false) // the tour was playing in the last frame
  const before = useRef(null) // where the camera was when the compass sent it overhead
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const view = useStore((s) => s.view)
  const mode = useStore((s) => s.mode)
  const travelOn = useRef(null)
  const size0 = useRef(size)
  size0.current = size

  /** Each tour keeps its own place, so changing from one to another never lands at a stray point of the new one. */
  const sync = () => {
    const t = tour.current
    const key = getState().route ?? 'main'
    if (key === t.key) return
    t.kept[t.key] = t.now
    Object.assign(t, { key, now: t.kept[key] ?? 0, speed: 0, on: false, blend: 1 })
    t.goal = t.now
    film.current = false
  }
  /** Ends every movement of the rig's own, exactly where it is. */
  const stop = () => {
    flight.current = null
    zoom.current = 1
    const t = tour.current
    t.on = false
    t.blend = 1
    t.speed = 0
    t.goal = t.now
  }
  /** Ends the film by letting it roll to a halt. Any shorter and the spring would pull it back. */
  const coast = () => {
    const t = tour.current
    if (film.current && t.on) t.goal = Math.min(trackFor(getState()).length, t.now + (t.speed * SETTLE) / 2)
    film.current = false
  }
  const give = (to) => {
    const c = controls.current
    if (!c || (owner.current === to && c.enabled === (to === 'visitor'))) return
    owner.current = to
    c.enabled = to === 'visitor'
    if (to !== 'rig') return
    // OrbitControls keeps gliding after a drag. One update without damping empties that, and the pose is put back.
    const [position, target] = [camera.position.clone(), c.target.clone()]
    c.enableDamping = false
    c.update()
    c.enableDamping = true
    camera.position.copy(position)
    c.target.copy(target)
    camera.lookAt(target)
  }
  const toVisitor = () => {
    stop()
    give('visitor')
  }

  useEffect(() => {
    const here = () => ({ position: camera.position.clone(), target: controls.current.target.clone() })
    if (!controls.current) return
    if (view.id === 'plan') before.current ??= here()
    const back = view.id === 'angled' ? before.current : null
    if (view.id !== 'plan') before.current = null
    const goal = back ?? resolve(view.id)
    if (!goal) return
    sync()
    stop()
    give('rig')
    const place = view.id.startsWith('route:') ? 0 : tourPlace(view.id)
    if (place != null) {
      tour.current.goal = tour.current.now = place
      setState({ tourStop: trackFor(getState()).stopNear(place) })
    }
    const target = back ? back.target : new THREE.Vector3(...goal.target)
    const position = back ? back.position : new THREE.Vector3(...goal.position)
    if (goal.aside && size.height > size.width) target.x -= goal.aside
    if (!back) stepBack(position, target, size, /^(stop|route|at):/.test(view.id) ? goal.room ?? ROOM : 1.9)
    if (view.at === 0 || reducedMotion()) {
      camera.position.copy(position)
      controls.current.target.copy(target)
      camera.lookAt(target)
      return
    }
    const from = here()
    const distance = from.position.distanceTo(position)
    if (distance < 0.05 && from.target.distanceTo(target) < 0.05) return
    flight.current = { t: 0, from, position, target, seconds: Math.min(3.2, 1.2 + distance / 420), arc: Math.min(70, distance * 0.12) }
  }, [view, camera]) // size is read only at the moment a view is chosen

  useEffect(() => {
    const app = gl.domElement.closest('.app')
    const travel = (pixels, always) => {
      sync()
      const t = tour.current
      const track = trackFor(getState())
      if (!t.on && pixels) t.now = t.goal = track.leaving(t.now, pixels)
      const furthest = always ? Infinity : 900 // a wild scroll is not stored up for later
      const goal = Math.max(0, Math.min(track.length, Math.max(t.now - furthest, Math.min(t.now + furthest, t.goal + pixels))))
      if (goal === t.goal && !t.on && !always) return
      if (!t.on) {
        // Pick the tour up from wherever the visitor has wandered to. If the camera is already in place, just go.
        const from = { position: camera.position.clone(), target: controls.current.target.clone() }
        stepBack(pose.position, pose.target, size0.current, track.pose(t.now, pose.position, pose.target, size0.current.height > size0.current.width))
        const placed = from.position.distanceTo(pose.position) < 0.1 && from.target.distanceTo(pose.target) < 0.1
        Object.assign(t, { on: true, speed: 0, blend: placed ? 1 : 0, from, seconds: Math.min(3, 0.9 + from.position.distanceTo(pose.position) / 420) })
        flight.current = null
        zoom.current = 1
        give('rig')
        if (getState().view.id !== 'tour') setState((s) => ({ view: { id: 'tour', at: s.view.at + 1 } }))
      }
      if (goal !== t.goal && hasCard(getState().selected)) setState({ selected: null }) // a house's card stays at the house
      t.goal = goal
    }
    /** The visitor takes the wheel: the film stops. */
    const takeOver = () => {
      if (!getState().playing) return
      coast()
      setState({ playing: false })
    }
    travelOn.current = travel
    const touring = () => getState().mode === 'tour'
    const elsewhere = (e) => !getState().entered || e.target.closest('.drawer, .stops, .me-card, .idcard')
    const wheel = (e) => {
      if (elsewhere(e)) return
      if (e.ctrlKey || e.metaKey || !touring()) {
        takeOver()
        return toVisitor() // OrbitControls zooms
      }
      e.preventDefault()
      e.stopPropagation()
      const pixels = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 600 : 1)
      takeOver()
      travel(Math.max(-260, Math.min(260, pixels)))
    }
    // One finger: up and down travels the tour, sideways looks around. Two fingers zoom and pan.
    let touch = null
    let fingers = 0
    const down = (e) => {
      if (elsewhere(e) || !e.target.closest('.stage, .tourbar')) return
      if (e.pointerType !== 'touch') {
        if (e.target.tagName === 'CANVAS' && !getState().playing) toVisitor()
        return
      }
      fingers += 1
      if (touring() && fingers === 1) {
        touch = { id: e.pointerId, x: e.clientX, y: e.clientY, way: null }
        // OrbitControls has to hear about the finger, but may not move anything until the swipe turns out to be sideways.
        if (owner.current === 'rig') {
          controls.current.enabled = true // until rest(), once the event has reached it
        }
      } else {
        touch = null
        takeOver()
        toVisitor()
      }
    }
    const rest = () => controls.current && (controls.current.enabled = owner.current === 'visitor')
    const move = (e) => {
      if (!touch || e.pointerId !== touch.id) return
      const [dx, dy] = [e.clientX - touch.x, e.clientY - touch.y]
      if (!touch.way) {
        if (Math.hypot(dx, dy) < 7) return
        touch.way = Math.abs(dy) > Math.abs(dx) ? 'travel' : 'look'
        touch.y = e.clientY
        takeOver()
        if (touch.way === 'look') toVisitor()
        else give('rig')
        return
      }
      if (touch.way === 'travel') {
        travel(-dy * 2.4)
        touch.y = e.clientY
      }
    }
    const up = (e) => {
      if (e.pointerType !== 'touch') return
      fingers = Math.max(0, fingers - 1)
      touch = null
    }
    const key = (e) => {
      if (!touring() || !getState().entered || e.target.closest?.('input, textarea, .drawer')) return
      const step = { PageDown: 1, ArrowDown: 1, PageUp: -1, ArrowUp: -1 }[e.key]
      if (!step) return
      e.preventDefault()
      takeOver()
      const track = trackFor(getState())
      const i = Math.max(0, Math.min(track.stops.length - 1, track.stopNear(tour.current.goal) + step))
      travel(track.stopAt(i) - tour.current.goal, true)
    }
    const zoomBy = (e) => {
      takeOver()
      const more = zoom.current * e.detail
      stop()
      give('rig')
      zoom.current = more
    }
    // The browser must not treat these swipes as its own scrolling: a fling would swallow the next tap on a button.
    const hold = (e) => e.cancelable && e.target.closest('.stage, .tourbar') && e.preventDefault()
    // Two quick taps or clicks zoom in on that spot.
    let last = null
    let press = null
    const tapDown = (e) => (press = e.isPrimary && e.target.tagName === 'CANVAS' ? { x: e.clientX, y: e.clientY } : null)
    const tapUp = (e) => {
      if (!press || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8 || getState().moving) return
      if (getState().playing) return takeOver() // a tap pauses the film
      const now = performance.now()
      const again = last && now - last.at < 340 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 28
      last = again ? null : { at: now, x: e.clientX, y: e.clientY }
      if (again) zoomTo(e.clientX, e.clientY)
    }
    const zoomTo = (clientX, clientY) => {
      const box = gl.domElement.getBoundingClientRect()
      const ray = new THREE.Vector3(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2, 0.5).unproject(camera).sub(camera.position).normalize()
      if (ray.y > -0.02) return // the sky
      const far = Math.min(camera.position.y / -ray.y, 1400)
      const target = camera.position.clone().addScaledVector(ray, far)
      const distance = Math.max(24, far * 0.38)
      const flat = Math.hypot(ray.x, ray.z) || 1
      const rise = Math.max(0.42, -ray.y)
      const run = Math.sqrt(1 - rise * rise)
      const position = new THREE.Vector3(target.x - (ray.x / flat) * run * distance, rise * distance, target.z - (ray.z / flat) * run * distance)
      stop()
      give('rig')
      setState((s) => ({ mode: 'explore', stopsOpen: false, view: { id: 'explore', at: s.view.at + 1 } }))
      flight.current = { t: reducedMotion() ? 1 : 0, from: { position: camera.position.clone(), target: controls.current.target.clone() }, position, target, seconds: 1.2, arc: 0 }
    }
    app.addEventListener('pointerdown', tapDown, true)
    app.addEventListener('pointerup', tapUp, true)
    app.addEventListener('wheel', wheel, { capture: true, passive: false })
    app.addEventListener('pointerdown', down, true)
    app.addEventListener('touchmove', hold, { passive: false })
    window.addEventListener('pointerdown', rest)
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', up, true)
    window.addEventListener('pointercancel', up, true)
    window.addEventListener('keydown', key)
    window.addEventListener('village-zoom', zoomBy)
    return () => {
      app.removeEventListener('pointerdown', tapDown, true)
      app.removeEventListener('pointerup', tapUp, true)
      app.removeEventListener('wheel', wheel, { capture: true })
      app.removeEventListener('pointerdown', down, true)
      app.removeEventListener('touchmove', hold)
      window.removeEventListener('pointerdown', rest)
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('pointercancel', up, true)
      window.removeEventListener('keydown', key)
      window.removeEventListener('village-zoom', zoomBy)
    }
  }, [gl, camera])

  // Coming back from exploring eases onto the tour at once, without waiting for a scroll.
  const lastMode = useRef(mode)
  useEffect(() => {
    if (lastMode.current === 'explore' && mode === 'tour' && !flight.current) travelOn.current?.(0, true)
    if (mode === 'explore' && lastMode.current !== 'explore' && !flight.current) stop()
    lastMode.current = mode
  }, [mode])

  // Turning the phone changes how far back the camera must stand.
  const upright = size.height > size.width
  const wasUpright = useRef(upright)
  useEffect(() => {
    if (wasUpright.current === upright) return
    wasUpright.current = upright
    const { id } = getState().view
    if (owner.current !== 'rig' || flight.current || tour.current.on) return
    if (id === 'tour') travelOn.current(0, true)
    else if (id === 'overview' || /^(stop|at):/.test(id)) setState((s) => ({ view: { id, at: s.view.at + 1 } }))
  }, [upright])

  // Runs before OrbitControls and before everything that reads the camera, so labels, light and picture agree in every frame.
  useFrame((_, delta) => {
    const c = controls.current
    if (!c) return
    sync()
    // One slow frame must not become one big step: clamp it, and spread what is left over the next few.
    beat.current += (Math.min(delta, 1 / 15) - beat.current) * 0.12
    const step = beat.current
    const f = flight.current
    const t = tour.current
    const { playing, route, selected, view: shown } = getState()
    const track = trackFor(getState())

    if (f) {
      f.t = Math.min(1, f.t + step / f.seconds)
      const k = ease(f.t)
      blendPose(f.from, f, k, camera.position, c.target)
      const lift = Math.sin(k * Math.PI) ** 2 * f.arc
      camera.position.y += lift
      c.target.y += lift
      camera.lookAt(c.target)
      if (f.t === 1) {
        camera.position.copy(f.position)
        c.target.copy(f.target)
        camera.lookAt(f.target)
        flight.current = null
      }
    } else if (!playing && film.current) coast()
    else if (playing && !t.on) {
      if (t.now >= track.length - 1) t.now = t.goal = 0 // play again from the start
      travelOn.current(0, true)
    }

    if (!f && t.on) {
      if (t.blend < 1) {
        t.blend = reducedMotion() ? 1 : Math.min(1, t.blend + step / t.seconds)
      } else if (playing) {
        film.current = true
        const pace = track.lingers(t.now) ? LINGER : CRUISE
        t.speed += (pace - t.speed) * (1 - Math.exp(-step * 2.6))
        t.goal = t.now = Math.min(track.length, t.now + t.speed * step)
        if (t.now >= track.length) setState({ playing: false })
      } else if (reducedMotion()) t.now = t.goal
      else [t.now, t.speed] = spring(t.now, t.goal, t.speed, SETTLE, step, FASTEST)
      if (!playing && Math.abs(t.goal - t.now) < 0.25 && Math.abs(t.speed) < 3) {
        t.now = t.goal
        t.speed = 0
      }
      stepBack(pose.position, pose.target, size0.current, track.pose(t.now, pose.position, pose.target, size0.current.height > size0.current.width))
      if (t.blend < 1) {
        blendPose(t.from, pose, ease(t.blend), camera.position, c.target)
      } else {
        camera.position.copy(pose.position)
        c.target.copy(pose.target)
      }
      camera.lookAt(c.target)
      if (!playing && t.now === t.goal && t.blend === 1) t.on = false // arrived: nothing moves until asked
    } else if (!f && Math.abs(zoom.current - 1) > 0.002) {
      const part = zoom.current ** (1 - Math.exp(-step * 7))
      zoom.current /= part
      const distance = camera.position.distanceTo(c.target)
      const next = Math.max(7, Math.min(2600, distance * part))
      camera.position.sub(c.target).multiplyScalar(next / distance).add(c.target)
    }
    if (owner.current === 'visitor' && c.target.y < 0) c.target.y = 0

    // Which stop is the camera standing at? The house card and the sounds go by this.
    let at = null
    if (!f && t.blend === 1) {
      if (shown.id === 'tour') at = route ? null : track.standingAt(t.now)
      else if (shown.id === 'overview') at = 0
      else if (shown.id === 'angled' && mode === 'tour' && owner.current === 'rig') at = route ? null : track.standingAt(t.now)
      else if (shown.id.startsWith('stop:')) {
        at = +shown.id.split(':')[1]
        // Walked well away from a stop while looking around: it is no longer where we are.
        if (owner.current === 'visitor' && !selected && c.target.distanceTo(pose.target.set(...TOUR[at].target)) > 45) {
          at = null
          setState((s) => ({ view: { id: 'explore', at: s.view.at + 1 } }))
        }
      }
    }
    if (at !== getState().atStop) setState({ atStop: at })
    // On another tour: the place it is standing at. It lets go when the visitor wanders off or the tour moves on.
    let place = null
    if (route && !f && t.blend === 1 && /^(tour$|angled$|route:|at:)/.test(shown.id)) {
      const spot = track.stops[track.standingAt(t.now)]
      const strayed = spot && owner.current === 'visitor' && c.target.distanceTo(pose.target.set(...spot.target)) > 45
      if (spot && !strayed) place = spot.landmark ?? null
    }
    if (place !== getState().atPlace) setState({ atPlace: place })
    const near = track.stopNear(t.now)
    if (t.on && near !== getState().tourStop) setState({ tourStop: near })
    hud.travelling = Boolean(f) || (t.on && (t.blend < 1 || track.standingAt(t.now) === null))
    if (hud.needle) hud.needle.style.transform = `rotate(${(Math.atan2(c.target.x - camera.position.x, camera.position.z - c.target.z) * -180) / Math.PI}deg)`
  }, -2)

  return (
    <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.07} rotateSpeed={0.7} zoomSpeed={0.81} panSpeed={0.9} minDistance={7} maxDistance={2600} maxPolarAngle={Math.PI / 2 - 0.03}
      screenSpacePanning={false} zoomToCursor={mode === 'explore'} touches={mode === 'explore' ? MAP_TOUCHES : TOUR_TOUCHES} />
  )
}
