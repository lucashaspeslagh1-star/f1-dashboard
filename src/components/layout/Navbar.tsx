import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { CalendarDays, Home, Menu, Radio, Trophy, Users, X, type LucideIcon } from 'lucide-react'
import Logo from './Logo'
import SeasonSelect from '../ui/SeasonSelect'
import { cn } from '../../lib/cn'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/season', label: 'Season', icon: CalendarDays },
  { to: '/standings', label: 'Standings', icon: Trophy },
  { to: '/drivers', label: 'Drivers', icon: Users },
  { to: '/live', label: 'Live', icon: Radio },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  // Close the mobile menu after navigating
  useEffect(() => setOpen(false), [pathname])

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-carbon-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold uppercase tracking-wider transition-colors',
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className="size-4" />
                  {item.label}
                  <span
                    className={cn(
                      'absolute inset-x-3 -bottom-[13px] h-0.5 origin-left rounded-full bg-f1-red transition-transform duration-300',
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-50',
                    )}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:block">
          <SeasonSelect />
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="rounded-lg p-2 text-zinc-300 transition hover:bg-white/5 hover:text-white md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {/* Mobile navigation panel */}
      <div
        className={cn(
          'grid overflow-hidden border-white/5 transition-all duration-300 md:hidden',
          open ? 'grid-rows-[1fr] border-t' : 'grid-rows-[0fr]',
        )}
      >
        <div className="min-h-0">
          <nav className="space-y-1 px-4 py-4" aria-label="Mobile">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg border-l-2 px-4 py-3 font-semibold uppercase tracking-wider transition',
                    isActive
                      ? 'border-f1-red bg-white/5 text-white'
                      : 'border-transparent text-zinc-400 hover:bg-white/5 hover:text-white',
                  )
                }
              >
                <item.icon className="size-5" />
                {item.label}
              </NavLink>
            ))}
            <div className="px-4 pt-3">
              <SeasonSelect />
            </div>
          </nav>
        </div>
      </div>

      {/* thin red line under the header */}
      <div className="h-px bg-gradient-to-r from-transparent via-f1-red/60 to-transparent" />
    </header>
  )
}
