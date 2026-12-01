/**
 * Driver photos from the OpenF1 API (https://openf1.org) – free, no key needed.
 *
 * OpenF1 lists the drivers of the most recent session with a link to their
 * official headshot. It only knows the current grid, so drivers of older
 * seasons simply get a placeholder with their initials instead.
 * If OpenF1 is unavailable, the app keeps working without photos.
 */
import { fetchJson, ONE_DAY_MS } from './client'

interface RawOpenF1Driver {
  name_acronym: string | null
  last_name: string | null
  headshot_url: string | null
}

export interface Headshots {
  /** Find the photo for a driver by code ("VER") or family name ("Verstappen") */
  find: (code: string | null, familyName: string) => string | null
}

/** Normalise names so "Hülkenberg" matches "Hulkenberg" */
const normalise = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export async function getHeadshots(): Promise<Headshots> {
  let drivers: RawOpenF1Driver[] = []
  try {
    drivers = await fetchJson<RawOpenF1Driver[]>('https://api.openf1.org/v1/drivers?session_key=latest', ONE_DAY_MS)
  } catch {
    // No photos available: fall back to initials
  }

  const byCode = new Map<string, string>()
  const byName = new Map<string, string>()
  for (const d of Array.isArray(drivers) ? drivers : []) {
    if (!d.headshot_url) continue
    // OpenF1 links a tiny 93px image ("1col"); "2col-retina" is the sharper version
    const url = d.headshot_url.replace('/1col/', '/2col-retina/')
    if (d.name_acronym) byCode.set(d.name_acronym.toUpperCase(), url)
    if (d.last_name) byName.set(normalise(d.last_name), url)
  }

  return {
    // Require the family name to match too, so an old driver with the same code doesn't get a wrong photo
    find: (code, familyName) => {
      const byNameUrl = byName.get(normalise(familyName)) ?? null
      if (code && byCode.has(code.toUpperCase())) {
        const url = byCode.get(code.toUpperCase())!
        return url === byNameUrl ? url : null
      }
      return byNameUrl
    },
  }
}
