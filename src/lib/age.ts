/** Age in full years on a given date. `dateOfBirth` is "YYYY-MM-DD". */
export function ageOn(dateOfBirth: string, date: Date): number {
  const [y, m, d] = dateOfBirth.split('-').map(Number)
  let age = date.getFullYear() - y
  const hadBirthday = date.getMonth() + 1 > m || (date.getMonth() + 1 === m && date.getDate() >= d)
  if (!hadBirthday) age--
  return age
}

export const birthYear = (dateOfBirth: string) => Number(dateOfBirth.slice(0, 4))

/**
 * We don't know if retired drivers are still alive, so a "current age" is only
 * shown for drivers who raced this season or last season.
 */
export const isRecentDriver = (lastSeason: number | undefined) =>
  lastSeason !== undefined && lastSeason >= new Date().getFullYear() - 1
