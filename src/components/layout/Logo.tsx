import { Link } from 'react-router-dom'

export default function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="F1 Dashboard home">
      <span className="flex h-8 items-center gap-1" aria-hidden>
        <span className="h-full w-2 -skew-x-[20deg] rounded-sm bg-f1-red transition-transform duration-300 group-hover:translate-x-0.5" />
        <span className="h-full w-2 -skew-x-[20deg] rounded-sm bg-white transition-transform duration-300 group-hover:translate-x-1" />
      </span>
      <span className="text-lg font-black uppercase italic leading-none tracking-tight">
        F1 <span className="text-f1-red">Dashboard</span>
      </span>
    </Link>
  )
}
