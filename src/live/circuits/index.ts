/**
 * Registry of supported 3D circuits.
 * To add a circuit: generate its JSON with `npm run build:circuit <id>`
 * (see scripts/build-circuit.mjs) and add it to CIRCUITS below.
 */
import spa from './data/spa.json'
import { CircuitModel, type CircuitData } from './CircuitModel'

const CIRCUITS: Record<string, CircuitData> = {
  spa: spa as unknown as CircuitData,
}

const models = new Map<string, CircuitModel>()

export const supportedCircuits = Object.values(CIRCUITS).map((c) => ({ id: c.id, name: c.name, shortName: c.shortName }))

/** Build (once) and return the 3D model of a circuit. */
export function getCircuit(id: string): CircuitModel {
  let model = models.get(id)
  if (!model) {
    const data = CIRCUITS[id]
    if (!data) throw new Error(`Circuit "${id}" is not available in 3D yet.`)
    model = new CircuitModel(data)
    models.set(id, model)
  }
  return model
}

export type { CircuitModel, CircuitData }
