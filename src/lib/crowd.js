import village from '../data/village.json'
import bonfires from '../config/bonfires.json'
import { distanceToPolyline, FESTIVAL, landmarkPosition } from './geo.js'
import { laneRoute, soften } from './lanes.js'
import { seeded } from './random.js'

const HOME_LANES = ['Temple Lane', 'Street 10', 'Street 6', 'New Colony Road', 'Canal bridge road', 'Celebration road', 'Sivalayam straight road', 'Street 1', 'Colony lane', 'Street 5']
const bridgeRoad = village.roads.find((r) => r.name === 'Celebration road').points
const ENTRY = bridgeRoad[bridgeRoad.length - 1] // where the road over the bridge meets the celebration ground

const turn = (x, z, yaw, [lx, lz]) => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)]
const yawOf = (l) => ((l.rotationDeg ?? 0) * Math.PI) / 180

/** Ways in to a landmark building, from the lane side to a spot out of sight indoors: [across, forward, height]. */
const DOORS = {
  temple: [[1.7, 11.5, 0], [1.3, 8.7, 0], [0.2, 7, 0.55], [0, 5.2, 0.55], [0, 0, 0.55], [0, -3.4, 0.55]],
  home: [[0, 8.6, 0], [0, 6.9, 0], [-2.7, 6.7, 0], [-2.7, 5.6, 0.8], [-2.7, 1.5, 0.8]],
}

/** Steps around the arena fence and the fires instead of through them. */
function around(a, b, circles) {
  const out = [a]
  for (const [cx, cz, r] of circles) {
    const p = out[out.length - 1]
    const [dx, dz] = [b[0] - p[0], b[1] - p[1]]
    const t = Math.max(0, Math.min(1, ((cx - p[0]) * dx + (cz - p[1]) * dz) / (dx * dx + dz * dz || 1)))
    if (Math.hypot(p[0] + dx * t - cx, p[1] + dz * t - cz) >= r) continue
    const from = Math.atan2(p[1] - cz, p[0] - cx)
    let sweep = Math.atan2(b[1] - cz, b[0] - cx) - from
    sweep = Math.atan2(Math.sin(sweep), Math.cos(sweep))
    const steps = Math.max(1, Math.ceil(Math.abs(sweep) / 0.4))
    for (let i = 0; i <= steps; i++) out.push([cx + Math.cos(from + (sweep * i) / steps) * (r + 0.8), cz + Math.sin(from + (sweep * i) / steps) * (r + 0.8)])
  }
  out.push(b)
  return out
}

/** Shifts a path sideways so people keep to one side of the lane, easing in from each end. */
function keepAside(points, side) {
  const n = points.length
  return points.map((p, i) => {
    if (i < 2 || i > n - 3) return p
    const [a, b] = [points[i - 1], points[i + 1]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [p[0] + ((b[1] - a[1]) / l) * side, p[1] - ((b[0] - a[0]) / l) * side, p[2] ?? 0]
  })
}
function measured(points) {
  const p = soften(points.map((q) => [q[0], q[1], q[2] ?? 0]), 2)
  const at = [0]
  for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  return { p, at, length: at[at.length - 1] }
}

export function buildCrowd(landmarks, houses) {
  const r = seeded(99)
  const find = (id) => landmarks.find((l) => l.id === id)
  const place = (l) => landmarkPosition(l)
  const agents = []

  // Everyone's front door: a point outside, and one just inside the wall where they pass out of sight.
  const lanes = village.roads.filter((road) => HOME_LANES.includes(road.name))
  const doors = houses
    .filter((h) => lanes.some((l) => distanceToPolyline(h.x, h.z, l.points) < h.d / 2 + 8))
    .map((h) => ({ out: turn(h.x, h.z, h.yaw, [0, h.d / 2 + 2.2]), way: [[...turn(h.x, h.z, h.yaw, [0, h.d / 2 + 2.2]), 0], [...turn(h.x, h.z, h.yaw, [0, h.d / 2 - 1]), 0]] }))
  const landmarkDoor = (id) => {
    const l = find(id)
    const [x, z] = place(l)
    const s = l.scale ?? 1
    const way = DOORS[l.model].map(([a, f, y]) => [...turn(x, z, yawOf(l), [a * s, f * s]), y * s])
    return { out: way[0].slice(0, 2), way }
  }
  const temples = ['ramalayam', 'krishnalayam', 'shivalayam', 'vinayaka'].filter(find).map(landmarkDoor)
  const home = landmarkDoor('my-house')

  const walker = (from, to, hideEnd = true) => {
    const middle = to.viaEntry ? [...laneRoute(from.out, ENTRY), ...to.way.slice(1)] : laneRoute(from.out, to.out)
    const inside = to.viaEntry ? [] : to.way.slice(1)
    const side = r.range(0.5, 1.7)
    const go = [...[...from.way].reverse().slice(0, -1), ...keepAside(middle, side), ...inside]
    const back = [...inside.slice().reverse(), ...keepAside([...middle].reverse(), side), ...from.way.slice(1)]
    const [a, b] = [measured(go), measured(back)]
    const speed = r.range(0.95, 1.45)
    const rest = [hideEnd ? r.range(8, 26) : r.range(20, 60), r.range(6, 24)]
    const cycle = (a.length + b.length) / speed + rest[0] + rest[1]
    agents.push({ kind: 'walk', a, b, speed, rest, cycle, phase: r.range(0, cycle), hideEnd, beat: r.range(0, 6) })
  }
  const near = (p, reach) => doors.filter((d) => Math.hypot(d.out[0] - p[0], d.out[1] - p[1]) < reach)

  // To a neighbour's house and home again
  for (let i = 0; i < 64; i++) {
    const from = r.pick(doors)
    const choice = near(from.out, 110).filter((d) => d !== from)
    if (choice.length) walker(from, r.pick(choice))
  }
  // To the temples, each mostly from the streets around it
  temples.forEach((temple, i) => {
    const choice = near(temple.out, i === 2 ? 170 : 130)
    for (let k = 0; k < [18, 14, 18, 6][i] && choice.length; k++) walker(r.pick(choice), temple)
  })
  // To and from the family house
  for (let k = 0; k < 7; k++) walker(r.pick(near(home.out, 120)), home)

  // The celebrations across the canal bridge
  const [fx, fz] = FESTIVAL
  const spot = (id) => { const o = find(id).festivalOffset; return [fx + o[0], fz + o[1]] }
  const [arena, bhogi, muggulu, kites] = ['arena', 'bhogi', 'muggulu', 'kites'].map(spot)
  const obstacles = [[...arena, 20], [...bhogi, 4.5]]
  const lane = doors.filter((d) => d.out[1] < 120 && d.out[0] < 200)
  for (let k = 0; k < 46; k++) {
    const goal = r.pick([
      () => { const a = r.range(0, 6.28); return [arena[0] + Math.cos(a) * 21.5, arena[1] + Math.sin(a) * 21.5] }, () => { const a = r.range(0, 6.28); return [bhogi[0] + Math.cos(a) * 7, bhogi[1] + Math.sin(a) * 7] },
      () => [muggulu[0] + r.range(-12, 12), muggulu[1] + 15], () => [fx + r.range(-25, -6), fz - 24],
    ])()
    walker(r.pick(lane), { viaEntry: true, way: around(ENTRY, goal, obstacles) }, false)
  }

  // People already there. Watchers shift and sway; others stroll round the arena, the fire and the muggulu.
  const idle = (x, z, yaw) => agents.push({ kind: 'idle', x, z, yaw, beat: r.range(0, 6) })
  const loop = (c, radius, n) => {
    for (let i = 0; i < n; i++) agents.push({ kind: 'loop', c, radius: radius + r.range(-0.6, 0.9), pace: (r.range(0.8, 1.2) / radius) * (i % 4 ? 1 : -1), phase: r.range(0, 6.28), beat: r.range(0, 6) })
  }
  const ring = (c, radius, depth, n, gap) => {
    for (let k = 0; k < n; ) {
      const a = r.range(0, 6.283)
      if (gap && Math.abs(Math.atan2(Math.sin(a - gap[0]), Math.cos(a - gap[0]))) < gap[1]) continue
      if (Math.sin(a * 5 + 1) < -0.35 && r.next() < 0.8) continue // gathered in knots, not evenly spaced
      const d = radius + r.next() ** 1.5 * depth
      idle(c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d, Math.atan2(-Math.cos(a), -Math.sin(a)))
      k++
    }
  }
  ring(arena, 14.2, 4.2, 96, [Math.PI, 0.3])
  loop(arena, 20.6, 22)
  ring(bhogi, 6.2, 2, 18)
  loop(bhogi, 5, 12)
  ring(muggulu, 12.8, 1.6, 14)
  loop(muggulu, 14.8, 12)
  const flyers = Array.from({ length: 12 }, (_, i) => [kites[0] - 27 + i * 4.9, kites[1] + (i % 2 ? 2.5 : -2.5)])
  flyers.forEach(([x, z]) => idle(x, z, -1.2))
  for (let k = 0; k < 14; k++) idle(fx + r.range(-26, -5), fz - 25 + r.range(0, 2), Math.PI)
  for (let k = 0; k < 16; k++) idle(fx + 36 + r.range(-4, 4), fz - 39 + r.range(-3, 3), 2.5)
  for (const j of bonfires.junctions) {
    loop(j.at, 3.6 * j.scale + 0.7, 3)
    ring(j.at, 4.4 * j.scale + 0.9, 0.5, 4)
  }
  return { agents, flyers }
}
