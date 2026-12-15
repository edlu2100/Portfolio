import { MathUtils, Vector3 } from 'three'
import { boarding, liftBottom, liftTop, summitDeck } from './routes'

export const cableRadius = 1.15
export const cableSpeed = 1.38
export const cabinScale = 0.54
export const cabinHang = 2.54 * cabinScale

export function createCable() {
  const bottom = new Vector3(liftBottom.x, boarding.height + cabinHang + 0.25, liftBottom.z)
  const top = new Vector3(liftTop.x, summitDeck.height + cabinHang + 0.26, liftTop.z)
  const up = new Vector3(top.x - bottom.x, 0, top.z - bottom.z).normalize()
  const across = new Vector3(-up.z, 0, up.x)
  const straightLength = bottom.distanceTo(top)
  const bendLength = Math.PI * cableRadius
  const length = (straightLength + bendLength) * 2

  function line(progress: number, returnLine: boolean, point = new Vector3()) {
    point.lerpVectors(bottom, top, progress)
    point.addScaledVector(across, returnLine ? cableRadius : -cableRadius)
    point.y += Math.sin(progress * Math.PI) * 0.74 + Math.sin(progress ** 5 * Math.PI) * 1.04
    return point
  }

  function sample(progress: number, point = new Vector3()) {
    const distance = MathUtils.euclideanModulo(progress, 1) * length
    if (distance < straightLength) return line(distance / straightLength, false, point)
    if (distance < straightLength + bendLength) {
      const angle = ((distance - straightLength) / bendLength) * Math.PI
      return point.copy(top).addScaledVector(across, -Math.cos(angle) * cableRadius).addScaledVector(up, Math.sin(angle) * cableRadius)
    }
    if (distance < 2 * straightLength + bendLength) {
      return line(1 - (distance - straightLength - bendLength) / straightLength, true, point)
    }
    const angle = ((distance - 2 * straightLength - bendLength) / bendLength) * Math.PI
    return point.copy(bottom).addScaledVector(across, Math.cos(angle) * cableRadius).addScaledVector(up, -Math.sin(angle) * cableRadius)
  }

  return { bottom, top, line, sample, length, straightLength, turnRate: cableSpeed / cableRadius, yaw: Math.atan2(up.x, up.z) }
}
