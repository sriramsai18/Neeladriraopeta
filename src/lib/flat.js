import * as THREE from 'three'

// Ground-plane geometry. Points are [x, z] in metres.
function flat(positions, uvs) {
  const g = new THREE.BufferGeometry()
  const n = positions.length / 3
  const normals = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) normals[i * 3 + 1] = 1
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  if (uvs) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2))
  return g
}

function pushUp(out, a, b, c) {
  const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0
  for (const p of up ? [a, b, c] : [a, c, b]) out.push(p[0], 0, p[1])
}

export function polygons(list) {
  const out = []
  for (const points of list) {
    const contour = points.map(([x, z]) => new THREE.Vector2(x, z))
    if (THREE.ShapeUtils.isClockWise(contour)) contour.reverse()
    for (const face of THREE.ShapeUtils.triangulateShape(contour, [])) pushUp(out, ...face.map((i) => [contour[i].x, contour[i].y]))
  }
  return flat(out)
}

/** Strips of constant width along polylines; offset shifts a strip to the left of travel. */
export function ribbons(list) {
  const out = []
  for (const { points, width, offset = 0 } of list) {
    const edge = points.map((p, i) => {
      const towards = (q) => {
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
        return [p[0] + (q[0] - p[0]) / d, p[1] + (q[1] - p[1]) / d]
      }
      const a = towards(points[Math.max(0, i - 1)])
      const b = towards(points[Math.min(points.length - 1, i + 1)])
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      // Widen at corners so the strip keeps its full width through a bend.
      const u = Math.hypot(p[0] - a[0], p[1] - a[1])
      const cosine = u ? ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (u * l) : 1
      const miter = 1 / Math.max(0.6, cosine)
      const n = [((b[1] - a[1]) / l) * miter, (-(b[0] - a[0]) / l) * miter]
      return [offset + width / 2, offset - width / 2].map((k) => [p[0] + n[0] * k, p[1] + n[1] * k])
    })
    for (let i = 1; i < edge.length; i++) {
      pushUp(out, edge[i - 1][0], edge[i - 1][1], edge[i][0])
      pushUp(out, edge[i - 1][1], edge[i][1], edge[i][0])
    }
  }
  return flat(out)
}
