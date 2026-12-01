import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

/** Dark panel with a subtle border – the base building block of every section. */
export default function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-white/[0.06] bg-carbon-900/80 shadow-xl shadow-black/30',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
