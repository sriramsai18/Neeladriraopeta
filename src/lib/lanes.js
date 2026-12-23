import village from '../data/village.json'

// The village lanes as a network, so people and routes follow real streets.
const roads = village.roads.filter((r) => r.name !== 'Field road')
const nodes = [] // [x, z]
const edges = [] // per node: [{ to, length }]
const index = new Map()

function node(p) {
  const key = `${Math.round(p[0] * 5)},${Math.round(p[1] * 5)}`
  if (!index.has(key)) {
    index.set(key, nodes.length)
    nodes.push([p[0], p[1]])
    edges.push([])
  }
  return index.get(key)
}
function join(a, b, ease = 1) {
  if (a === b) return
  const length = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]) * ease
  edges[a].push({ to: b, length })
  edges[b].push({ to: a, length })
}
function project(p, a, b) {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)))
  const at = [a[0] + dx * t, a[1] + dz * t]
  return { t, at, gap: Math.hypot(p[0] - at[0], p[1] - at[1]) }
}

const segments = roads.flatMap((road, r) => road.points.slice(1).map((b, i) => ({ r, a: road.points[i], b, cuts: [], ease: road.surface === 'paved' ? 0.85 : 1 })))
for (const s of segments) s.cuts.push({ t: 0, at: s.a }, { t: 1, at: s.b })
for (let i = 0; i < segments.length; i++)
  for (let j = i + 1; j < segments.length; j++) {
    const [s, q] = [segments[i], segments[j]]
    if (s.r === q.r) continue
    const [u, v] = [[s.b[0] - s.a[0], s.b[1] - s.a[1]], [q.b[0] - q.a[0], q.b[1] - q.a[1]]]
    const k = u[0] * v[1] - u[1] * v[0]
    if (Math.abs(k) < 1e-6) continue
    const t = ((q.a[0] - s.a[0]) * v[1] - (q.a[1] - s.a[1]) * v[0]) / k
    const w = ((q.a[0] - s.a[0]) * u[1] - (q.a[1] - s.a[1]) * u[0]) / k
    if (t < 0 || t > 1 || w < 0 || w > 1) continue
    const at = [s.a[0] + u[0] * t, s.a[1] + u[1] * t]
    s.cuts.push({ t, at })
    q.cuts.push({ t: w, at })
  }
// Lanes that stop just short of another still count as joined.
const links = []
roads.forEach((road, r) => {
  for (const end of [road.points[0], road.points[road.points.length - 1]]) {
    let best = null
    for (const s of segments) {
      if (s.r === r) continue
      const hit = project(end, s.a, s.b)
      if (hit.gap < 9 && (!best || hit.gap < best.gap)) best = { ...hit, s }
    }
    if (best) {
      best.s.cuts.push({ t: best.t, at: best.at })
      links.push([end, best.at])
    }
  }
})
for (const s of segments) {
  s.cuts.sort((a, b) => a.t - b.t)
  for (let i = 1; i < s.cuts.length; i++) join(node(s.cuts[i - 1].at), node(s.cuts[i].at), s.ease)
}
for (const [a, b] of links) join(node(a), node(b))

function attach(p) {
  let best = null
  for (const s of segments) {
    const hit = project(p, s.a, s.b)
    if (!best || hit.gap < best.gap) best = { ...hit, s }
  }
  let i = 1
  while (i < best.s.cuts.length - 1 && best.s.cuts[i].t < best.t) i++
  return { at: best.at, near: [best.s.cuts[i - 1].at, best.s.cuts[i].at] }
}

/** Shortest walk along the lanes between two points, as a list of [x, z]. Both ends are included. */
export function laneRoute(from, to) {
  const [a, b] = [attach(from), attach(to)]
  const length = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])
  if (a.near[0] === b.near[0] && a.near[1] === b.near[1]) return tidy([from, a.at, b.at, to])
  const distance = new Float64Array(nodes.length).fill(Infinity)
  const back = new Int32Array(nodes.length).fill(-1)
  const done = new Uint8Array(nodes.length)
  for (const p of a.near) distance[node(p)] = length(p, a.at)
  const goals = b.near.map((p) => node(p))
  for (;;) {
    let i = -1
    for (let n = 0; n < nodes.length; n++) if (!done[n] && distance[n] < Infinity && (i < 0 || distance[n] < distance[i])) i = n
    if (i < 0 || (done[i] = 1, goals.every((g) => done[g]))) break
    for (const e of edges[i])
      if (distance[i] + e.length < distance[e.to]) {
        distance[e.to] = distance[i] + e.length
        back[e.to] = i
      }
  }
  let end = goals.reduce((x, g) => (distance[g] + length(nodes[g], b.at) < distance[x] + length(nodes[x], b.at) ? g : x))
  const walk = []
  for (; end >= 0; end = back[end]) walk.unshift(nodes[end])
  return tidy([from, a.at, ...walk, b.at, to])
}
const tidy = (points) => points.filter((p, i) => i === 0 || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 0.4)

/** Rounds the corners of a path. Works on [x, z] and [x, z, y]. */
export function soften(points, passes = 2) {
  let out = points
  for (let n = 0; n < passes; n++) {
    const next = [out[0]]
    for (let i = 1; i < out.length; i++) {
      const [p, q] = [out[i - 1], out[i]]
      const mix = (t) => p.map((v, k) => v + (q[k] - v) * t)
      if (i > 1) next.push(mix(0.25))
      if (i < out.length - 1) next.push(mix(0.75))
    }
    next.push(out[out.length - 1])
    out = next
  }
  return out
}
