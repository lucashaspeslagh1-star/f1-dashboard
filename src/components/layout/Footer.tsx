import { Database, Globe } from 'lucide-react'
import Logo from './Logo'
import { TIME_ZONE } from '../../lib/time'

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-white/5 bg-carbon-900/50">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 text-sm text-zinc-400 sm:px-6 md:grid-cols-3 lg:px-8">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-zinc-500">
            An unofficial fan project. Not associated with Formula 1 or any of its teams.
          </p>
        </div>
        <div className="space-y-2">
          <p className="flex items-center gap-2 font-semibold uppercase tracking-wider text-zinc-300">
            <Database className="size-4 text-f1-red" /> Data source
          </p>
          <p>
            Race calendar, results and standings come live from the{' '}
            <a
              href="https://github.com/jolpica/jolpica-f1"
              target="_blank"
              rel="noreferrer"
              className="text-zinc-200 underline decoration-f1-red/60 underline-offset-4 hover:decoration-f1-red"
            >
              Jolpica F1 API
            </a>
            .
          </p>
        </div>
        <div className="space-y-2">
          <p className="flex items-center gap-2 font-semibold uppercase tracking-wider text-zinc-300">
            <Globe className="size-4 text-f1-red" /> Time zone
          </p>
          <p>All dates and times are shown in Belgian time ({TIME_ZONE}).</p>
        </div>
      </div>
    </footer>
  )
}
