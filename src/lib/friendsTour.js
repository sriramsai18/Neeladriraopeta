import { FRIENDS } from '../config/friends.js'

// Turns the friends' stops into camera points, in either direction. The camera always looks the way it is flying.
const look = ({ position: p, target: t }) => {
  const [x, y, z] = [t[0] - p[0], t[1] - p[1], t[2] - p[2]]
  return { heading: Math.atan2(x, z), tilt: Math.atan2(y, Math.hypot(x, z)), distance: Math.hypot(x, y, z) }
}
const aim = (p, heading, tilt, distance) => [p[0] + Math.sin(heading) * Math.cos(tilt) * distance, p[1] + Math.sin(tilt) * distance, p[2] + Math.cos(heading) * Math.cos(tilt) * distance]

/** Splits a big turn into small ones, the short way round, so the view never whips past something close. */
function turns(a, b) {
  const [u, v] = [look(a), look(b)]
  const turn = Math.atan2(Math.sin(v.heading - u.heading), Math.cos(v.heading - u.heading))
  const n = Math.ceil(Math.abs(turn) / 0.5)
  return Array.from({ length: Math.max(0, n - 1) }, (_, i) => {
    const k = (i + 1) / n
    const mix = (x, y) => x + (y - x) * k
    const position = a.position.map((x, j) => mix(x, b.position[j]))
    const target = aim(position, u.heading + turn * k, mix(u.tilt, v.tilt), u.distance * (v.distance / u.distance) ** k)
    return { position, target, room: mix(a.room ?? 1.3, b.room ?? 1.3), aside: mix(a.aside ?? 0, b.aside ?? 0) }
  })
}

/** The points between two stops, each looking on to the next. */
function flight(from, to, path) {
  const ways = path.map((position, i) => {
    const next = path[i + 1] ?? to.target
    const heading = Math.atan2(next[0] - position[0], next[2] - position[2])
    const ahead = Math.max(38, position[1] * 1.5)
    return { position, target: aim(position, heading, -Math.atan2(position[1] - 2, ahead), Math.hypot(ahead, position[1])) }
  })
  const keys = [from, ...ways, to]
  return keys.slice(1).flatMap((key, i) => [...turns(keys[i], key), key]).slice(0, -1)
}

/** The stops of the tour with the way in to each, ready for makeTrack in tour.js. */
export function friendsStops(reverse) {
  const stops = reverse ? [...FRIENDS].reverse() : FRIENDS
  return stops.map((stop, i) => {
    if (!i) return stop
    const path = reverse ? [...stops[i - 1].path].reverse() : stop.path
    return { ...stop, via: flight(stops[i - 1], stop, path), longest: 2300 }
  })
}
