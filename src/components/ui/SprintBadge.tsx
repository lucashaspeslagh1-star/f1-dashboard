import { Zap } from 'lucide-react'

export default function SprintBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-violet-300 ring-1 ring-violet-400/30">
      <Zap className="size-3" /> Sprint
    </span>
  )
}
