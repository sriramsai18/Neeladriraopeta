import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Models are built from coloured primitives merged into one geometry, so each one costs a single draw call.
const matrix = new THREE.Matrix4()
const quaternion = new THREE.Quaternion()
const euler = new THREE.Euler()

export function part(geometry, color, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
  g.deleteAttribute('uv')
  matrix.compose(new THREE.Vector3(...position), quaternion.setFromEuler(euler.set(...rotation)), new THREE.Vector3(...scale))
  g.applyMatrix4(matrix)
  const c = new THREE.Color(color)
  const n = g.attributes.position.count
  const colors = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return g
}

export const merge = (parts) => mergeGeometries(parts.flat(Infinity))
export const box = (w, h, d, color, position, rotation) => part(new THREE.BoxGeometry(w, h, d), color, position, rotation)
export const cylinder = (top, bottom, h, sides, color, position, rotation, scale) =>
  part(new THREE.CylinderGeometry(top, bottom, h, sides), color, position, rotation, scale)
export const cone = (r, h, sides, color, position, rotation, scale) => part(new THREE.ConeGeometry(r, h, sides), color, position, rotation, scale)
export const ball = (r, color, position, scale, detail = 1) => part(new THREE.IcosahedronGeometry(r, detail), color, position, [0, 0, 0], scale)

/** Loose triangles: a flat list of corners, given counter-clockwise. */
export function triangles(corners, color) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners.flat()), 3))
  g.computeVertexNormals()
  return part(g, color)
}

/** Triangular prism with its ridge along x: the basic pitched roof. */
export function gable(w, h, d, color, position = [0, 0, 0], rotation) {
  const [x, z] = [w / 2, d / 2]
  const g = triangles(
    [
      [-x, 0, z], [x, 0, z], [x, h, 0], [-x, 0, z], [x, h, 0], [-x, h, 0],
      [x, 0, -z], [-x, 0, -z], [-x, h, 0], [x, 0, -z], [-x, h, 0], [x, h, 0],
      [x, 0, z], [x, 0, -z], [x, h, 0], [-x, 0, -z], [-x, 0, z], [-x, h, 0],
    ],
    color,
  )
  return part(g, color, position, rotation)
}
