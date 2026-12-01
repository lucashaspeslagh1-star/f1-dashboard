import type { Compound } from '../engine/types'
import { cn } from '../../lib/cn'

const STYLE: Record<Compound, { letter: string; ring: string; name: string }> = {
  SOFT: { letter: 'S', ring: 'ring-red-500 text-red-400', name: 'Soft' },
  MEDIUM: { letter: 'M', ring: 'ring-yellow-400 text-yellow-300', name: 'Medium' },
  HARD: { letter: 'H', ring: 'ring-zinc-100 text-zinc-100', name: 'Hard' },
  INTERMEDIATE: { letter: 'I', ring: 'ring-green-500 text-green-400', name: 'Intermediate' },
  WET: { letter: 'W', ring: 'ring-blue-500 text-blue-400', name: 'Wet' },
}

export const compoundName = (c: Compound | null) => (c ? STYLE[c].name : 'Unknown')

/** Tyre compound as a coloured ring with a letter (S/M/H/I/W), like on TV. */
export default function TyreIcon({ compound, size = 'sm' }: { compound: Compound | null; size?: 'sm' | 'md' }) {
  if (!compound) return <span className="inline-block w-5 text-center text-xs text-zinc-600">–</span>
  const s = STYLE[compound]
  return (
    <span
      title={s.name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-black font-black ring-2',
        s.ring,
        size === 'sm' ? 'size-[18px] text-[9px]' : 'size-7 text-xs',
      )}
    >
      {s.letter}
    </span>
  )
}
