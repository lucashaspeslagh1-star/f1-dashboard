import type { LucideIcon } from 'lucide-react'
import { Construction } from 'lucide-react'
import Card from './Card'

/** Placeholder for sections that will be built in a later stage. */
export default function ComingSoon({ features, icon: Icon = Construction }: { features: string[]; icon?: LucideIcon }) {
  return (
    <Card className="bg-speed-lines p-8 sm:p-12">
      <div className="mx-auto max-w-xl text-center">
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-f1-red/10 ring-1 ring-f1-red/30">
          <Icon className="size-7 text-f1-red" />
        </div>
        <h2 className="text-2xl font-bold uppercase tracking-wide">Coming in the next stage</h2>
        <p className="mt-2 text-zinc-400">This section is planned and will include:</p>
        <ul className="mt-6 grid gap-2 text-left sm:grid-cols-2">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2 rounded-lg bg-white/[0.03] px-3 py-2 text-sm text-zinc-300">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-f1-red" />
              {f}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}
