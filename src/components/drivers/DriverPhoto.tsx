import { useState } from 'react'
import { cn } from '../../lib/cn'

interface Props {
  photoUrl: string | null
  givenName: string
  familyName: string
  color: string
  className?: string
}

/**
 * Driver headshot on a team-coloured background.
 * Without a photo (or if it fails to load) the driver's initials are shown.
 */
export default function DriverPhoto({ photoUrl, givenName, familyName, color, className }: Props) {
  const [failed, setFailed] = useState(false)
  const initials = `${givenName[0] ?? ''}${familyName[0] ?? ''}`

  return (
    <div
      // Positioning (e.g. "absolute inset-0") comes from the parent via className
      className={cn('overflow-hidden', className)}
      style={{ background: `linear-gradient(160deg, ${color}55 0%, ${color}10 55%, transparent 100%)` }}
    >
      {photoUrl && !failed ? (
        <img
          src={photoUrl}
          alt={`${givenName} ${familyName}`}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-x-0 bottom-0 mx-auto h-[92%] w-auto object-contain object-bottom drop-shadow-2xl transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <span
          className="absolute inset-0 flex items-center justify-center text-5xl font-black italic text-white/25"
          aria-hidden
        >
          {initials}
        </span>
      )}
    </div>
  )
}
