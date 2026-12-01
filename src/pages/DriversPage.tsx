/**
 * DRIVERS page: grid of all drivers of the selected season,
 * with search, filters and sorting. Each card opens the driver's profile.
 */
import { useMemo, useState } from 'react'
import { SearchX, Users } from 'lucide-react'
import type { SeasonDriver } from '../types/f1'
import { useSeason } from '../hooks/useSeason'
import { useHeadshots, useSeasonDrivers } from '../hooks/useF1Data'
import PageHeader from '../components/ui/PageHeader'
import SeasonSelect from '../components/ui/SeasonSelect'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import AsyncContent from '../components/ui/AsyncContent'
import EmptyState from '../components/ui/EmptyState'
import Skeleton from '../components/ui/Skeleton'
import Card from '../components/ui/Card'
import DriverCard from '../components/drivers/DriverCard'
import DriverFilters, { EMPTY_FILTERS, type DriverFilterState } from '../components/drivers/DriverFilters'

/** Lower-case text without accents, so "hulk" finds "Hülkenberg". */
const simplify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function applyFilters(list: SeasonDriver[], f: DriverFilterState): SeasonDriver[] {
  const q = simplify(f.query.trim())
  const filtered = list.filter(({ driver, teams }) => {
    if (f.team && !teams.some((t) => t.id === f.team)) return false
    if (f.nationality && driver.nationality !== f.nationality) return false
    if (!q) return true
    const haystack = simplify(`${driver.fullName} ${driver.code ?? ''} ${driver.number ?? ''}`)
    return haystack.includes(q)
  })

  const sorted = [...filtered]
  switch (f.sort) {
    case 'name':
      sorted.sort((a, b) => a.driver.familyName.localeCompare(b.driver.familyName))
      break
    case 'number':
      sorted.sort((a, b) => Number(a.driver.number ?? 999) - Number(b.driver.number ?? 999))
      break
    case 'age':
      // Later birth date = younger
      sorted.sort((a, b) => (b.driver.dateOfBirth ?? '').localeCompare(a.driver.dateOfBirth ?? ''))
      break
    default:
      sorted.sort((a, b) => (a.position ?? 999) - (b.position ?? 999))
  }
  return sorted
}

function GridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-80 rounded-2xl" />
      ))}
    </div>
  )
}

function DriverGrid({ list, season }: { list: SeasonDriver[]; season: string }) {
  const { currentYear } = useSeason()
  const headshots = useHeadshots()
  const [filters, setFilters] = useState<DriverFilterState>(EMPTY_FILTERS)

  // Options for the filter dropdowns, based on this season's drivers
  const teams = useMemo(() => {
    const map = new Map<string, string>()
    list.forEach((d) => d.teams.forEach((t) => map.set(t.id, t.name)))
    return [...map].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
  }, [list])
  const nationalities = useMemo(() => [...new Set(list.map((d) => d.driver.nationality))].sort(), [list])

  const visible = applyFilters(list, filters)

  return (
    <>
      <DriverFilters
        value={filters}
        onChange={setFilters}
        teams={teams}
        nationalities={nationalities}
        resultCount={visible.length}
        totalCount={list.length}
      />
      {visible.length === 0 ? (
        <Card>
          <EmptyState icon={SearchX} message="No drivers match your search or filters." />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((entry, i) => (
            <DriverCard
              key={entry.driver.id}
              entry={entry}
              photoUrl={headshots.data?.find(entry.driver.code, entry.driver.familyName) ?? null}
              season={season}
              isCurrentSeason={season === currentYear}
              index={i}
            />
          ))}
        </div>
      )}
    </>
  )
}

export default function DriversPage() {
  const { season } = useSeason()
  const drivers = useSeasonDrivers(season)

  return (
    <>
      <PageHeader
        eyebrow={`${season} season`}
        title="Drivers"
        description="Every driver of the season. Open a profile for career statistics and season-by-season results."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <SeasonSelect />
            <DataSourceBadge />
          </div>
        }
      />
      <AsyncContent state={drivers} loading={<GridSkeleton />}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState icon={Users} message={`No drivers are known yet for the ${season} season.`} />
            </Card>
          ) : (
            // key resets the filters when the season changes
            <DriverGrid key={season} list={list} season={season} />
          )
        }
      </AsyncContent>
    </>
  )
}
