import site from '../config/site.json'

// Local scene frame: 1 unit = 1 metre, x = east, z = south, origin = site.origin.
const { lat: LAT0, lon: LON0 } = site.origin
const M_PER_LAT = 110574
const M_PER_LON = 111320 * Math.cos((LAT0 * Math.PI) / 180)

export const toLocal = (lat, lon) => [(lon - LON0) * M_PER_LON, -(lat - LAT0) * M_PER_LAT]
export const toLatLon = (x, z) => ({ lat: LAT0 - z / M_PER_LAT, lon: LON0 + x / M_PER_LON })

export const FESTIVAL = toLocal(site.festival.lat, site.festival.lon)

/** Pins are given as lat/lon, or as a [x, z] offset from the festival centre. */
export const landmarkPosition = (l) =>
  l.lat != null ? toLocal(l.lat, l.lon) : [FESTIVAL[0] + l.festivalOffset[0], FESTIVAL[1] + l.festivalOffset[1]]

export function distanceToPolyline(x, z, points) {
  let best = Infinity
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1]
    const dx = points[i][0] - ax
    const dz = points[i][1] - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return best
}

/** Carries a road or canal on past the edge of the map, in a straight line. */
export function extend(points, metres) {
  const beyond = ([ax, az], [bx, bz]) => {
    const l = Math.hypot(bx - ax, bz - az)
    return [bx + ((bx - ax) / l) * metres, bz + ((bz - az) / l) * metres]
  }
  return [beyond(points[1], points[0]), ...points, beyond(points[points.length - 2], points[points.length - 1])]
}

/** Samples a polyline by distance: at(s) -> { x, z, dx, dz } with a unit direction. */
export function pathSampler(points) {
  const lengths = [0]
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const total = lengths[lengths.length - 1]
  return {
    total,
    at(s) {
      let i = 1
      while (i < lengths.length - 1 && lengths[i] < s) i++
      const span = lengths[i] - lengths[i - 1]
      const t = (s - lengths[i - 1]) / span
      const [ax, az] = points[i - 1]
      const [bx, bz] = points[i]
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / span, dz: (bz - az) / span }
    },
  }
}
