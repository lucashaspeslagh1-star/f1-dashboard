import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, type LucideIcon } from 'lucide-react'

interface Props {
  title: string
  icon?: LucideIcon
  subtitle?: ReactNode
  /** Optional "see more" link on the right */
  link?: { to: string; label: string }
}

export default function SectionHeader({ title, icon: Icon, subtitle, link }: Props) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="flex items-center gap-2.5 text-xl font-bold uppercase tracking-wide sm:text-2xl">
          <span className="h-6 w-1.5 -skew-x-[20deg] rounded-sm bg-f1-red" aria-hidden />
          {Icon && <Icon className="size-5 text-zinc-400" />}
          {title}
        </h2>
        {subtitle && <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>}
      </div>
      {link && (
        <Link
          to={link.to}
          className="group flex shrink-0 items-center gap-1 text-sm font-semibold text-zinc-400 transition hover:text-white"
        >
          {link.label}
          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  )
}
