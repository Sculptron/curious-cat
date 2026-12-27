import places from '../data/timezones.json' with { type: 'json' }

export type Look = 'day' | 'eve'

/** A look picked by hand, which lasts until the next sunrise or sunset. */
export interface PickedLook {
  look: Look
  until: number
}

const RAD = Math.PI / 180
const DAY = 86_400_000

/**
 * Sunrise and sunset (ms) for the solar day nearest `at`, or null when the sun
 * stays up or down all day. Standard sunrise equation, good to a few minutes.
 */
export function sunTimes(at: number, lat: number, lng: number): { rise: number; set: number } | 'up' | 'down' {
  const j2000 = Date.UTC(2000, 0, 1, 12)
  const n = Math.round((at - j2000) / DAY + lng / 360)
  const noon = n - lng / 360
  const m = (357.5291 + 0.98560028 * noon) % 360
  const c = 1.9148 * Math.sin(m * RAD) + 0.02 * Math.sin(2 * m * RAD) + 0.0003 * Math.sin(3 * m * RAD)
  const l = (m + c + 282.9372) % 360
  const transit = noon + 0.0053 * Math.sin(m * RAD) - 0.0069 * Math.sin(2 * l * RAD)
  const sinDec = Math.sin(l * RAD) * Math.sin(23.4397 * RAD)
  const cosDec = Math.sqrt(1 - sinDec * sinDec)
  const cosH = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sinDec) / (Math.cos(lat * RAD) * cosDec)
  if (cosH < -1) return 'up'
  if (cosH > 1) return 'down'
  const half = Math.acos(cosH) / RAD / 360
  return { rise: j2000 + (transit - half) * DAY, set: j2000 + (transit + half) * DAY }
}

function here(zone: string): [number, number] | null {
  return (places as unknown as Record<string, [number, number]>)[zone] ?? null
}

/** The look the sun asks for now, and when that next changes. */
export function sunLook(at: number, zone: string): { look: Look; until: number } {
  const place = here(zone)
  const sun = place ? sunTimes(at, place[0], place[1]) : null
  if (place && sun && typeof sun === 'object') {
    // Look at the neighbouring days too: near the date line or late at night the
    // next change belongs to another solar day.
    const changes: { t: number; look: Look }[] = []
    for (const shift of [-1, 0, 1, 2]) {
      const s = sunTimes(at + shift * DAY, place[0], place[1])
      if (typeof s === 'object') changes.push({ t: s.rise, look: 'day' }, { t: s.set, look: 'eve' })
    }
    changes.sort((a, b) => a.t - b.t)
    const next = changes.findIndex((c) => c.t > at)
    if (next > 0) return { look: changes[next - 1].look, until: changes[next].t }
  }
  // No sunrise or sunset today, or an unknown time zone: go by the clock.
  const d = new Date(at)
  const h = d.getHours()
  const day = h >= 7 && h < 19
  const until = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (h >= 19 ? 1 : 0), day ? 19 : 7)
  return { look: day ? 'day' : 'eve', until: until.getTime() }
}

export function currentLook(at: number, zone: string, picked: PickedLook | null): Look {
  return picked && picked.until > at ? picked.look : sunLook(at, zone).look
}

export const phoneZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
