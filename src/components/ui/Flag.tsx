import { countryCode, flagUrl, nationalityCode } from '../../lib/countries'
import { cn } from '../../lib/cn'

interface Props {
  /** Pass either a country ("Belgium") or a nationality ("Belgian") */
  country?: string
  nationality?: string
  className?: string
}

/** Small flag image. Renders nothing if the country is unknown. */
export default function Flag({ country, nationality, className }: Props) {
  const code = country ? countryCode(country) : nationality ? nationalityCode(nationality) : null
  if (!code) return null
  return (
    <img
      src={flagUrl(code)}
      alt={country ?? nationality ?? ''}
      title={country ?? nationality}
      loading="lazy"
      className={cn('inline-block h-3.5 w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-white/10', className)}
    />
  )
}
