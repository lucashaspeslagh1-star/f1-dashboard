interface Props {
  target: Date
  now: Date
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Days / hours / minutes / seconds until `target`. */
export default function Countdown({ target, now }: Props) {
  const diff = Math.max(0, target.getTime() - now.getTime())
  const totalSeconds = Math.floor(diff / 1000)

  const units = [
    { label: 'Days', value: Math.floor(totalSeconds / 86400) },
    { label: 'Hours', value: Math.floor((totalSeconds % 86400) / 3600) },
    { label: 'Mins', value: Math.floor((totalSeconds % 3600) / 60) },
    { label: 'Secs', value: totalSeconds % 60 },
  ]

  return (
    <div className="flex gap-2 sm:gap-3" role="timer" aria-live="off">
      {units.map((unit, i) => (
        <div key={unit.label} className="flex items-center gap-2 sm:gap-3">
          <div className="min-w-[3.75rem] rounded-xl border border-white/10 bg-black/40 px-2 py-3 text-center backdrop-blur sm:min-w-[5.5rem]">
            <div className="text-3xl font-black tabular-nums leading-none sm:text-5xl">{pad(unit.value)}</div>
            <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">{unit.label}</div>
          </div>
          {i < units.length - 1 && <span className="hidden text-2xl font-black text-f1-red sm:block">:</span>}
        </div>
      ))}
    </div>
  )
}
