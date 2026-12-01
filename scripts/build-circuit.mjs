/**
 * Circuit builder — turns REAL data into a circuit file for the 3D Live Race page.
 *
 * Usage:   node scripts/build-circuit.mjs spa
 * Output:  src/live/circuits/data/<id>.json
 *
 * Where the data comes from:
 *  - Track shape + elevation: GPS positions (x, y, z) of the fastest race lap, from OpenF1.
 *    OpenF1 coordinates are in decimetres; z is the real altitude.
 *  - Sector boundaries: where the car was when sector 1 and 2 ended (from the lap's sector times).
 *  - DRS zones: where several drivers actually had DRS open on their fast laps (car_data).
 *  - Pit lane: the path of a car during a real pit stop (where it leaves the racing line).
 *  - Corners: corner numbers + positions from the MultiViewer circuit API.
 *
 * Note: the track follows the racing line of one lap (not the exact painted centre line),
 * and the track width is an approximation. It's accurate enough to be recognisable.
 *
 * To add another circuit: add an entry to CIRCUITS below and run the script again.
 */
import { mkdir, writeFile } from 'node:fs/promises'

const CIRCUITS = {
  spa: {
    name: 'Circuit de Spa-Francorchamps',
    shortName: 'Spa-Francorchamps',
    openF1CircuitName: 'Spa-Francorchamps',
    country: 'Belgium',
    sessionKey: 9939, // 2025 Belgian Grand Prix – race
    multiviewer: { circuitKey: 7, year: 2025 },
    trackWidth: 12,
    // Well-known corner names (by official turn number)
    cornerNames: { 1: 'La Source', 2: 'Eau Rouge', 3: 'Raidillon', 4: 'Raidillon', 5: 'Les Combes', 10: 'Pouhon', 11: 'Pouhon', 17: 'Blanchimont', 18: 'Bus Stop', 19: 'Bus Stop' },
    // Camera presets: look at these corners (or the middle between two corners)
    cameraPresets: [
      { id: 'la-source', name: 'La Source', corners: [1] },
      { id: 'eau-rouge', name: 'Eau Rouge & Raidillon', corners: [2, 3, 4] },
      { id: 'kemmel', name: 'Kemmel Straight', between: [4, 5] },
      { id: 'les-combes', name: 'Les Combes', corners: [5, 6, 7] },
      { id: 'pouhon', name: 'Pouhon', corners: [10, 11] },
      { id: 'blanchimont', name: 'Blanchimont', corners: [16, 17] },
      { id: 'bus-stop', name: 'Bus Stop', corners: [18, 19] },
    ],
  },
}

const OPENF1 = 'https://api.openf1.org/v1'
const HEADERS = { 'User-Agent': 'f1-dashboard-circuit-builder' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function get(url) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: HEADERS })
    if (res.status === 429) {
      await sleep(2000 * (attempt + 1))
      continue
    }
    if (!res.ok) throw new Error(`${res.status} for ${url}`)
    await sleep(400) // stay well below OpenF1's 3 requests/second
    return res.json()
  }
  throw new Error(`Rate limited: ${url}`)
}

const iso = (ms) => new Date(ms).toISOString().replace('Z', '')
const toMs = (date) => Date.parse(date)

/** Location samples of one driver between two times, as {t, x, y, z} in metres. */
async function locationBetween(sessionKey, driver, fromMs, toMsValue) {
  const rows = await get(
    `${OPENF1}/location?session_key=${sessionKey}&driver_number=${driver}&date>${iso(fromMs)}&date<${iso(toMsValue)}`,
  )
  return rows
    .map((r) => ({ t: toMs(r.date), x: r.x / 10, y: r.y / 10, z: r.z / 10 }))
    .filter((p) => !(p.x === 0 && p.y === 0))
    .sort((a, b) => a.t - b.t)
}

/** Position at time t by linear interpolation of samples. */
function positionAt(samples, t) {
  let i = samples.findIndex((s) => s.t >= t)
  if (i <= 0) i = Math.max(1, i === -1 ? samples.length - 1 : 1)
  const a = samples[i - 1]
  const b = samples[i]
  const f = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t || 1)))
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f }
}

/** Closed Catmull-Rom spline through points, resampled every `step` metres. */
function resampleClosed(points, step) {
  const n = points.length
  const dense = []
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n]
    const p1 = points[i]
    const p2 = points[(i + 1) % n]
    const p3 = points[(i + 2) % n]
    for (let k = 0; k < 10; k++) {
      const t = k / 10
      const t2 = t * t
      const t3 = t2 * t
      const c = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t2 + (-a + 3 * b - 3 * c2 + d) * t3)
      dense.push({ x: c(p0.x, p1.x, p2.x, p3.x), y: c(p0.y, p1.y, p2.y, p3.y), z: c(p0.z, p1.z, p2.z, p3.z) })
    }
  }
  // walk along the dense polyline and drop a point every `step` metres
  const out = [dense[0]]
  let carry = 0
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1]
    const b = dense[i % dense.length]
    const seg = Math.hypot(b.x - a.x, b.y - a.y)
    let pos = step - carry
    while (pos <= seg) {
      const f = pos / seg
      out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f })
      pos += step
    }
    carry = seg - (pos - step)
  }
  if (Math.hypot(out[out.length - 1].x - out[0].x, out[out.length - 1].y - out[0].y) < step * 0.5) out.pop()
  return out
}

/** Moving average over a closed loop, for one property. */
function smoothClosed(points, key, radius) {
  const n = points.length
  return points.map((_, i) => {
    let sum = 0
    for (let k = -radius; k <= radius; k++) sum += points[(i + k + n) % n][key]
    return sum / (2 * radius + 1)
  })
}

/** Index + distance of the closest centre-line point. */
function nearest(points, p) {
  let best = 0
  let bestD = Infinity
  for (let i = 0; i < points.length; i++) {
    const d = (points[i].x - p.x) ** 2 + (points[i].y - p.y) ** 2
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return { index: best, dist: Math.sqrt(bestD) }
}

async function build(id) {
  const cfg = CIRCUITS[id]
  if (!cfg) throw new Error(`Unknown circuit "${id}". Known: ${Object.keys(CIRCUITS).join(', ')}`)
  const sk = cfg.sessionKey
  console.log(`Building ${cfg.name} from OpenF1 session ${sk}…`)

  // 1. Fastest valid laps (one per driver)
  const laps = (await get(`${OPENF1}/laps?session_key=${sk}`))
    .filter((l) => l.lap_duration && l.date_start && !l.is_pit_out_lap && l.duration_sector_1 && l.duration_sector_2)
    .sort((a, b) => a.lap_duration - b.lap_duration)
  const fastestPerDriver = []
  for (const lap of laps) if (!fastestPerDriver.some((l) => l.driver_number === lap.driver_number)) fastestPerDriver.push(lap)
  const ref = fastestPerDriver[0]
  const refStart = toMs(ref.date_start)
  const refEnd = refStart + ref.lap_duration * 1000
  console.log(`Reference lap: driver #${ref.driver_number}, lap ${ref.lap_number}, ${ref.lap_duration}s`)

  // 2. Centre line from the reference lap
  const refLoc = await locationBetween(sk, ref.driver_number, refStart - 3000, refEnd + 3000)
  const lapPoints = refLoc.filter((p) => p.t >= refStart && p.t <= refEnd)
  let line = resampleClosed(lapPoints, 5)
  const xs = smoothClosed(line, 'x', 2)
  const ys = smoothClosed(line, 'y', 2)
  const zs = smoothClosed(line, 'z', 12) // GPS height is noisy: smooth over ~120 m
  line = line.map((_, i) => ({ x: xs[i], y: ys[i], z: zs[i] }))
  const length = line.length * 5
  console.log(`Centre line: ${line.length} points, ~${Math.round(length)} m`)

  // 3. Origin = middle of the bounding box (so the 3D world is centred)
  const origin = {
    x: (Math.min(...line.map((p) => p.x)) + Math.max(...line.map((p) => p.x))) / 2,
    y: (Math.min(...line.map((p) => p.y)) + Math.max(...line.map((p) => p.y))) / 2,
    z: Math.min(...line.map((p) => p.z)),
  }
  const distanceOf = (p) => nearest(line, p).index * 5

  // 4. Sector boundaries
  const s1 = distanceOf(positionAt(refLoc, refStart + ref.duration_sector_1 * 1000))
  const s2 = distanceOf(positionAt(refLoc, refStart + (ref.duration_sector_1 + ref.duration_sector_2) * 1000))

  // 5. Corners (MultiViewer)
  const mv = await get(`https://api.multiviewer.app/api/v1/circuits/${cfg.multiviewer.circuitKey}/${cfg.multiviewer.year}`)
  const corners = mv.corners
    .map((c) => ({
      number: c.number,
      name: cfg.cornerNames[c.number] ?? null,
      distance: distanceOf({ x: c.trackPosition.x / 10, y: c.trackPosition.y / 10 }),
    }))
    .sort((a, b) => a.number - b.number)
  // Marshal sectors (race control reports yellow flags per marshal sector)
  const marshalSectors = (mv.marshalSectors ?? [])
    .map((m) => ({ number: m.number, distance: distanceOf({ x: m.trackPosition.x / 10, y: m.trackPosition.y / 10 }) }))
    .sort((a, b) => a.number - b.number)

  // 6. DRS zones: where at least 2 sampled laps had DRS open.
  // Fastest laps are often driven alone (no DRS), so we sample mid-race laps of many
  // drivers – there are always cars within 1 second of each other somewhere.
  const bins = new Map()
  const BIN = 20
  const drivers = [...new Set(laps.map((l) => l.driver_number))]
  const sampleLaps = drivers
    .map((d, i) => laps.find((l) => l.driver_number === d && l.lap_number === 12 + (i % 15)))
    .filter(Boolean)
    .slice(0, 14)
  for (const lap of sampleLaps) {
    const start = toMs(lap.date_start)
    const end = start + lap.lap_duration * 1000
    const [cars, loc] = [
      await get(`${OPENF1}/car_data?session_key=${sk}&driver_number=${lap.driver_number}&date>${iso(start)}&date<${iso(end)}`),
      await locationBetween(sk, lap.driver_number, start - 2000, end + 2000),
    ]
    const seen = new Set()
    for (const c of cars) {
      if (c.drs >= 10) seen.add(Math.floor(distanceOf(positionAt(loc, toMs(c.date))) / BIN))
    }
    seen.forEach((b) => bins.set(b, (bins.get(b) ?? 0) + 1))
  }
  const openBins = [...bins].filter(([, n]) => n >= 2).map(([b]) => b).sort((a, b) => a - b)
  const drsZones = []
  for (const b of openBins) {
    const last = drsZones[drsZones.length - 1]
    if (last && b * BIN - last.end <= BIN * 3) last.end = (b + 1) * BIN
    else drsZones.push({ start: b * BIN, end: (b + 1) * BIN })
  }
  // A zone can run across the start/finish line (distance 0): join the last and first zone
  const first = drsZones[0]
  const last = drsZones[drsZones.length - 1]
  if (drsZones.length > 1 && first.start <= BIN * 3 && length - last.end <= BIN * 3) {
    last.end = first.end + length // end beyond the line = wraps around
    drsZones.shift()
  }
  console.log('DRS bins merged:', JSON.stringify(drsZones))
  const longZones = drsZones.filter((z) => z.end - z.start > 150)

  // 7. Pit lane from a real pit stop
  let pitLane = []
  const pits = (await get(`${OPENF1}/pit?session_key=${sk}`)).filter((p) => p.pit_duration && p.pit_duration < 40)
  for (const stop of pits.slice(0, 4)) {
    const t = toMs(stop.date)
    const loc = await locationBetween(sk, stop.driver_number, t - 40000, t + 60000)
    // Points that are clearly away from the racing line = pit lane
    let run = []
    let best = []
    for (const p of loc) {
      if (nearest(line, p).dist > 7) run.push(p)
      else {
        if (run.length > best.length) best = run
        run = []
      }
    }
    if (run.length > best.length) best = run
    if (best.length > 15) {
      pitLane = best
      break
    }
  }
  console.log(`Sectors at ${s1} m and ${s2} m · ${corners.length} corners · ${longZones.length} DRS zones · pit lane ${pitLane.length} pts`)

  // 8. Convert to 3D world coordinates: [x, height, z] in metres, centred on origin.
  const r = (v) => Math.round(v * 10) / 10
  const world = (p) => [r(p.x - origin.x), r(p.z - origin.z), r(-(p.y - origin.y))]

  const result = {
    id,
    name: cfg.name,
    shortName: cfg.shortName,
    openF1CircuitName: cfg.openF1CircuitName,
    country: cfg.country,
    lengthM: Math.round(length),
    trackWidth: cfg.trackWidth,
    pointSpacing: 5,
    origin: { x: origin.x * 10, y: origin.y * 10, z: origin.z * 10 }, // raw OpenF1 units (dm)
    source: {
      geometry: `OpenF1 location data – session ${sk}, driver #${ref.driver_number}, lap ${ref.lap_number}`,
      corners: `MultiViewer circuit API (${cfg.multiviewer.year})`,
      generated: new Date().toISOString(),
    },
    centerline: line.map(world),
    sectors: [s1, s2],
    corners,
    marshalSectors,
    drsZones: longZones,
    pitLane: pitLane.map(world),
    cameraPresets: cfg.cameraPresets,
  }

  await mkdir('src/live/circuits/data', { recursive: true })
  await writeFile(`src/live/circuits/data/${id}.json`, JSON.stringify(result))
  console.log(`Saved src/live/circuits/data/${id}.json`)
}

build(process.argv[2] ?? 'spa').catch((err) => {
  console.error(err)
  process.exit(1)
})
