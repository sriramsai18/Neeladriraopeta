import { ROUTES, SIVALAYAM, TOUR } from '../config/tour.js'
import landmarkConfig from '../config/landmarks.json'
import { friendsStops } from './friendsTour.js'
import { landmarkPosition, pathSampler } from './geo.js'
import { laneRoute, soften } from './lanes.js'

// A track is one curve through its stops. Distance along it is counted in scroll pixels.
const LEG = [520, 1500] // least and most scroll from one stop to the next
export const ROOM = 1.3
const DWELL = 160 // scroll during which the camera stands still at a stop

/** How much scroll a stretch deserves: more for ground covered close up, more for turning. This keeps the pace even. */
function effort(a, b) {
  const between = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
  const look = (k) => k.target.map((v, i) => (v - k.position[i]) / between(k.position, k.target))
  const [u, v] = [look(a), look(b)]
  const turn = Math.acos(Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))
  const height = Math.max(12, (a.position[1] + b.position[1]) / 2)
  return Math.hypot((46 * between(a.position, b.position)) / height, 270 * turn) + 1
}

/** Monotone cubic interpolation: smooth, and never swings past a key, so the camera cannot dip into the ground. */
function curve(keys, values) {
  const n = keys.length
  const slope = Array.from({ length: n - 1 }, (_, i) => (values[i + 1] - values[i]) / (keys[i + 1].s - keys[i].s))
  const tangent = values.map((_, i) => {
    if (i === 0 || i === n - 1) return 0
    const [a, b] = [slope[i - 1], slope[i]]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return (at, i) => {
    const h = keys[i + 1].s - keys[i].s
    const t = (at - keys[i].s) / h
    const u = 1 - t
    return values[i] * (1 + 2 * t) * u * u + tangent[i] * h * t * u * u + values[i + 1] * t * t * (3 - 2 * t) - tangent[i + 1] * h * t * t * u
  }
}

function makeTrack(stops) {
  const keys = []
  const stopAt = []
  /** The camera pauses at every stop but the last, and at the first only if it says so. */
  const pauses = (i) => i < stops.length - 1 && (i > 0 || Boolean(stops[0].stay))
  let s = 0
  stops.forEach((stop, i) => {
    if (i) {
      const way = [...(stop.via ?? []), stop]
      const costs = way.map((key, k) => effort(k ? way[k - 1] : stops[i - 1], key))
      const sum = costs.reduce((x, y) => x + y)
      const leg = Math.max(LEG[0], Math.min(stop.longest ?? LEG[1], sum))
      way.forEach((key, k) => {
        s += (costs[k] / sum) * leg
        if (k < way.length - 1) keys.push({ s, ...key })
      })
    }
    stopAt.push(s)
    keys.push({ s, ...stop })
    if (pauses(i)) {
      s += DWELL
      keys.push({ s, target: stop.target, position: stop.position, room: stop.room, aside: stop.aside })
    }
  })
  const room = curve(keys, keys.map((k) => k.room ?? ROOM))
  const aside = curve(keys, keys.map((k) => k.aside ?? 0))
  const axes = ['position', 'target'].map((part) => [0, 1, 2].map((a) => curve(keys, keys.map((k) => k[part][a]))))
  return {
    stops,
    length: s,
    stopAt: (i) => stopAt[i],
    lingers: (at) => stopAt.some((v, i) => pauses(i) && at >= v && at < v + DWELL),
    /** The far edge of the pause at a stop in the direction of travel, so a scroll answers at once instead of using up the pause. */
    leaving: (at, way) => {
      const v = stopAt.find((x, i) => pauses(i) && at >= x - 1 && at <= x + DWELL + 1)
      return v === undefined ? at : way > 0 ? v + DWELL : v
    },
    /** The stop to name in the caption: the last one reached, or the next once it is close. */
    stopNear: (at) => stopAt.reduce((best, v, i) => (at >= v - 220 ? i : best), 0),
    /** The stop the camera is standing at, or null as soon as it is on its way. */
    standingAt: (at) => {
      const i = stopAt.findIndex((v) => at > v - 14 && at < v + DWELL + 10)
      return i < 0 || (i === 0 && !pauses(0) && at > 10) ? null : i
    },
    /** Camera pose at a point on the track, written into two vectors. Returns how far a tall screen may step back there. */
    pose(at, position, target, upright) {
      const x = Math.max(0, Math.min(s, at))
      let i = 0
      while (i < keys.length - 2 && keys[i + 1].s < x) i++
      position.set(...axes[0].map((f) => f(x, i)))
      target.set(...axes[1].map((f) => f(x, i)))
      if (upright) target.x -= aside(x, i)
      return room(x, i)
    },
  }
}

const temple = landmarkConfig.landmarks.find((l) => l.id === 'shivalayam')
const [tx, tz] = landmarkPosition(temple)
const gate = [tx + 10 * temple.scale, tz] // the temple faces east, onto the straight road

/** Camera points that follow a path on the ground from just behind. */
function follow(corners) {
  const path = pathSampler(soften(corners, 2))
  const via = []
  for (let d = 48; d < path.total - 34; d += 26) {
    const [a, b] = [path.at(d - 15), path.at(Math.min(path.total, d + 15))]
    via.push({ position: [a.x, 12.5, a.z], target: [b.x, 1.5, b.z] })
  }
  return { via, longest: path.total * 4.2 }
}

/** A side trip, and the one it carries on into. */
function makeRoute({ name, from, path, end = SIVALAYAM, position, target }, onward) {
  const stops = [{ name, position, target }, { ...end, ...follow(path ?? laneRoute(from, gate)) }]
  if (onward) {
    const { via, longest } = follow(onward.path)
    stops.push({ ...onward.end, via: [{ position: onward.position, target: onward.target }, ...via], longest })
  }
  return makeTrack(stops)
}

export const TRACKS = {
  main: makeTrack(TOUR),
  house: makeRoute(ROUTES.house, ROUTES.celebrations),
  highway: makeRoute(ROUTES.highway, ROUTES.celebrations),
  celebrations: makeRoute(ROUTES.celebrations),
  friends: makeTrack(friendsStops),
}
export const trackFor = (state) => TRACKS[state.route ?? 'main']

/** Where a tour picks up after jumping to a view another way. 'at:friends:2' is the third stop of the tour 'friends'. */
export function tourPlace(viewId) {
  const [kind, name, index] = viewId.split(':')
  if (kind === 'at') return TRACKS[name].stopAt(+index)
  if (kind === 'stop') return TRACKS.main.stopAt(+name)
  const i = viewId === 'overview' ? 0 : TOUR.findIndex((t) => kind === 'landmark' && t.landmark === name)
  return i < 0 ? null : TRACKS.main.stopAt(i)
}
