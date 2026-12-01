/**
 * Accent colours per team (by the API's constructorId).
 * These are approximate brand colours used purely for visual styling —
 * they are not data. Unknown/historic teams get a neutral grey.
 */
const TEAM_COLORS: Record<string, string> = {
  red_bull: '#3671C6',
  ferrari: '#E8002D',
  mercedes: '#27F4D2',
  mclaren: '#FF8000',
  aston_martin: '#229971',
  alpine: '#FF87BC',
  williams: '#64C4FF',
  rb: '#6692FF',
  alphatauri: '#5E8FAA',
  toro_rosso: '#469BFF',
  sauber: '#52E252',
  alfa: '#C92D4B',
  audi: '#BB0A30',
  haas: '#B6BABD',
  cadillac: '#C9A86A',
  racing_point: '#F596C8',
  force_india: '#F596C8',
  renault: '#FFF500',
  lotus_f1: '#FFB800',
}

export const teamColor = (constructorId: string | undefined) =>
  (constructorId && TEAM_COLORS[constructorId]) || '#9CA3AF'
