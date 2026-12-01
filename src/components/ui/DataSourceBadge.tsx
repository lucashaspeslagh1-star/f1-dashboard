import { FlaskConical, Radio } from 'lucide-react'
import { cn } from '../../lib/cn'

/**
 * Labels where data comes from, so real data and sample/demo data
 * are never confused. Use variant="sample" for anything that is not real.
 */
export default function DataSourceBadge({ variant = 'real', className }: { variant?: 'real' | 'sample'; className?: string }) {
  const isReal = variant === 'real'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ring-1',
        isReal ? 'text-emerald-300 ring-emerald-400/25' : 'bg-amber-400/10 text-amber-300 ring-amber-400/30',
        className,
      )}
      title={isReal ? 'Real data from the Jolpica F1 API' : 'Sample data – not real F1 statistics'}
    >
      {isReal ? <Radio className="size-3" /> : <FlaskConical className="size-3" />}
      {isReal ? 'Real data · Jolpica F1' : 'Sample data'}
    </span>
  )
}
