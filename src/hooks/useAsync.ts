import { useCallback, useEffect, useState, type DependencyList } from 'react'

export interface AsyncState<T> {
  data: T | undefined
  error: Error | undefined
  loading: boolean
  /** Try again (e.g. after a network error) */
  reload: () => void
}

/**
 * Runs an async function (like an API call) and tracks loading / error / data.
 * It re-runs whenever one of the `deps` changes (for example the season).
 */
export function useAsync<T>(load: () => Promise<T>, deps: DependencyList): AsyncState<T> {
  const [state, setState] = useState<{ data?: T; error?: Error; loading: boolean }>({ loading: true })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true // ignore results of outdated requests
    setState({ loading: true })
    load()
      .then((data) => active && setState({ data, loading: false }))
      .catch((err: unknown) =>
        active && setState({ error: err instanceof Error ? err : new Error(String(err)), loading: false }),
      )
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt])

  const reload = useCallback(() => setAttempt((a) => a + 1), [])
  return { ...state, data: state.data, error: state.error, reload }
}
