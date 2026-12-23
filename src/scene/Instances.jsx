import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'

const o = new THREE.Object3D()
const c = new THREE.Color()

/**
 * One draw call for many copies of a geometry.
 * items: [{ p: [x, y, z], yaw?, r?: [x, y, z], s?: number | [x, y, z], color? }]
 */
export default function Instances({ geometry, items, children, ...props }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    items.forEach((item, i) => {
      o.position.set(...item.p)
      if (item.r) o.rotation.set(...item.r)
      else o.rotation.set(0, item.yaw ?? 0, 0)
      if (Array.isArray(item.s)) o.scale.set(...item.s)
      else o.scale.setScalar(item.s ?? 1)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
      if (item.color) mesh.setColorAt(i, c.set(item.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [items, geometry])
  if (!items.length) return null
  return (
    <instancedMesh key={items.length} ref={ref} args={[geometry, undefined, items.length]} {...props}>
      {children ?? <meshLambertMaterial vertexColors />}
    </instancedMesh>
  )
}
