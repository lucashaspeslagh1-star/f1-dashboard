import { AlertTriangle, RotateCw } from 'lucide-react'

interface Props {
  message?: string
  onRetry?: () => void
}

/** Friendly error message with a "Try again" button. */
export default function ErrorState({ message = 'Something went wrong while loading data.', onRetry }: Props) {
  return (
    <div className="flex flex-col items-center gap-3 p-8 text-center" role="alert">
      <AlertTriangle className="size-8 text-f1-red" />
      <p className="max-w-sm text-sm text-zinc-400">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-lg bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-200 ring-1 ring-white/10 transition hover:bg-white/10"
        >
          <RotateCw className="size-4" /> Try again
        </button>
      )}
    </div>
  )
}
