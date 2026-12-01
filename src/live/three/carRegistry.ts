/**
 * Current world position + heading of every car, written by <Cars> each frame
 * and read by the camera controller (follow / leader / battle cameras).
 */
import * as THREE from 'three'

export interface CarState {
  position: THREE.Vector3
  heading: number
  speed: number
  visible: boolean
}

export const carRegistry = new Map<number, CarState>()

export function getCarState(driver: number): CarState {
  let s = carRegistry.get(driver)
  if (!s) {
    s = { position: new THREE.Vector3(), heading: 0, speed: 0, visible: false }
    carRegistry.set(driver, s)
  }
  return s
}
