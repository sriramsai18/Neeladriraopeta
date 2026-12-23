import village from '../data/village.json'

/** A bridge stands wherever a traced road crosses a canal. Roads that share a crossing share the wider deck. */
function find() {
  const found = []
  for (const canal of village.canals)
    for (const road of village.roads)
      for (let i = 1; i < road.points.length; i++)
        for (let j = 1; j < canal.points.length; j++) {
          const [a, b, c, d] = [road.points[i - 1], road.points[i], canal.points[j - 1], canal.points[j]]
          const r = [b[0] - a[0], b[1] - a[1]]
          const s = [d[0] - c[0], d[1] - c[1]]
          const k = r[0] * s[1] - r[1] * s[0]
          if (Math.abs(k) < 1e-6) continue
          const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k
          const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k
          if (t < 0 || t > 1 || u < 0 || u > 1) continue
          const sine = Math.abs(k) / (Math.hypot(...r) * Math.hypot(...s))
          if (sine < 0.35) continue // a track running beside the canal, not over it
          const bridge = { x: a[0] + r[0] * t, z: a[1] + r[1] * t, yaw: Math.atan2(r[0], r[1]), length: canal.width / sine + 5, width: road.width + 1 }
          const shared = found.findIndex((f) => Math.hypot(f.x - bridge.x, f.z - bridge.z) < 14)
          if (shared < 0) found.push(bridge)
          else if (bridge.width > found[shared].width) found[shared] = bridge
        }
  return found
}
export const BRIDGES = find()
export const onBridge = (x, z) => BRIDGES.some((b) => Math.abs(x - b.x) < 12 && Math.abs(z - b.z) < 12 && Math.hypot(x - b.x, z - b.z) < b.length / 2)
