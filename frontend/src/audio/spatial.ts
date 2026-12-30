export type Point={x:number; z:number; y?:number}
export type Listener=Point & {yaw:number}
// The camera looks toward -Z at yaw 0, and +yaw turns left.
export function bearing(listener:Listener, source:Point) {
  const dx = source.x - listener.x
  const dz = source.z - listener.z
  const dy = source.y === undefined || listener.y === undefined ? 0 : source.y - listener.y
  const dist = Math.max(.01, Math.hypot(dx, dz, dy))
  const sin = Math.sin(listener.yaw), cos = Math.cos(listener.yaw)
  return {pan: (dx * cos - dz * sin) / dist, facing: (-dx * sin - dz * cos) / dist, dist}
}

// Windows carry the sound of the hit through the frame even when the
// listener looks directly at one. Preserve a little of the frame's width.
export function panePan(listener:Listener, pane:Point) {
  return bearing(listener, pane).pan * .78 + Math.sign(pane.x) * Math.cos(listener.yaw) * .16
}
