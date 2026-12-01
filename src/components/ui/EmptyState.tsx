import type { LucideIcon } from 'lucide-react'
import { Info } from 'lucide-react'

/** Shown when there is simply no data (e.g. a season that has not started yet). */
export default function EmptyState({ message, icon: Icon = Info }: { message: string; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-center gap-3 p-8 text-center">
      <Icon className="size-7 text-zinc-600" />
      <p className="max-w-sm text-sm text-zinc-500">{message}</p>
    </div>
  )
}
