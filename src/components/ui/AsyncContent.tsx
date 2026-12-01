import type { ReactNode } from 'react'
import type { AsyncState } from '../../hooks/useAsync'
import ErrorState from './ErrorState'
import { SkeletonRows } from './Skeleton'

interface Props<T> {
  state: AsyncState<T>
  /** What to show while loading (defaults to skeleton rows) */
  loading?: ReactNode
  /** What to show once the data is there */
  children: (data: T) => ReactNode
}

/**
 * Handles the three states of loaded data in one place:
 * loading → skeleton, error → error message with retry, success → your content.
 */
export default function AsyncContent<T>({ state, loading, children }: Props<T>) {
  if (state.error) return <ErrorState message={state.error.message} onRetry={state.reload} />
  if (state.loading || state.data === undefined) return <>{loading ?? <SkeletonRows />}</>
  return <>{children(state.data)}</>
}
