import { ChevronDown, Search, X } from 'lucide-react'
import type { ReactNode } from 'react'

export type DriverSort = 'position' | 'name' | 'number' | 'age'

export interface DriverFilterState {
  query: string
  team: string // '' = all teams
  nationality: string // '' = all nationalities
  sort: DriverSort
}

export const EMPTY_FILTERS: DriverFilterState = { query: '', team: '', nationality: '', sort: 'position' }

interface Props {
  value: DriverFilterState
  onChange: (value: DriverFilterState) => void
  teams: { id: string; name: string }[]
  nationalities: string[]
  resultCount: number
  totalCount: number
}

/** Styled <select> with a label. */
function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full cursor-pointer appearance-none rounded-xl border border-white/10 bg-carbon-900 py-2.5 pl-3 pr-9 text-sm font-semibold text-zinc-200 transition hover:border-white/20 focus:border-f1-red focus:outline-none"
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
    </label>
  )
}

/** Search box + team / nationality filters + sort order. */
export default function DriverFilters({ value, onChange, teams, nationalities, resultCount, totalCount }: Props) {
  const set = (patch: Partial<DriverFilterState>) => onChange({ ...value, ...patch })
  const isFiltered = value.query !== '' || value.team !== '' || value.nationality !== ''

  return (
    <div className="mb-6 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <label className="relative block sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search drivers</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={value.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Search by name, code or number…"
            className="w-full rounded-xl border border-white/10 bg-carbon-900 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 transition hover:border-white/20 focus:border-f1-red focus:outline-none"
          />
        </label>
        <Select label="Filter by team" value={value.team} onChange={(team) => set({ team })}>
          <option value="">All teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
        <Select label="Filter by nationality" value={value.nationality} onChange={(nationality) => set({ nationality })}>
          <option value="">All nationalities</option>
          {nationalities.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </Select>
        <Select label="Sort by" value={value.sort} onChange={(sort) => set({ sort: sort as DriverSort })}>
          <option value="position">Sort: Championship</option>
          <option value="name">Sort: Name (A–Z)</option>
          <option value="number">Sort: Number</option>
          <option value="age">Sort: Youngest first</option>
        </Select>
      </div>

      <div className="flex items-center gap-3 text-sm text-zinc-500">
        <span>
          Showing <strong className="text-zinc-200">{resultCount}</strong> of {totalCount} drivers
        </span>
        {isFiltered && (
          <button
            type="button"
            onClick={() => onChange({ ...EMPTY_FILTERS, sort: value.sort })}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-zinc-300 transition hover:bg-white/5 hover:text-white"
          >
            <X className="size-3.5" /> Clear filters
          </button>
        )}
      </div>
    </div>
  )
}
