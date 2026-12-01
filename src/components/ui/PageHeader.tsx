import type { ReactNode } from 'react'

interface Props {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}

/** Big title at the top of each page. */
export default function PageHeader({ eyebrow, title, description, actions }: Props) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-[0.25em] text-f1-red">{eyebrow}</p>}
        <h1 className="text-3xl font-black uppercase italic tracking-tight sm:text-5xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-zinc-400">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
    </div>
  )
}
