import { FlaskConical, History, Radio } from 'lucide-react'
import type { DataMode } from '../engine/types'
import { cn } from '../../lib/cn'

/**
 * Always-visible label that says what kind of data is on screen.
 * Simulated data is never shown without the DEMO label.
 */
export default function ModeBadge({ mode, className }: { mode: DataMode; className?: string }) {
  const config = {
    live: { label: 'Live', icon: Radio, style: 'bg-f1-red text-white' },
    replay: { label: 'Historical replay', icon: History, style: 'bg-sky-500/90 text-white' },
    demo: { label: 'Demo · simulated', icon: FlaskConical, style: 'bg-amber-400 text-black' },
  }[mode]
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-black uppercase tracking-wider shadow-lg', config.style, className)}
    >
      {mode === 'live' ? <span className="size-1.5 animate-pulse-dot rounded-full bg-white" /> : <config.icon className="size-3.5" />}
      {config.label}
    </span>
  )
}
