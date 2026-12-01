import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCw } from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/**
 * Safety net: if a page crashes (or its code can't be downloaded, e.g. because the
 * dev server stopped), show a message instead of a blank black screen.
 * React only supports this as a class component.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page crashed:', error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    // A failed dynamic import = the page's code could not be downloaded
    const loadFailed = /dynamically imported module|Failed to fetch|Importing a module script failed/i.test(error.message)
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <AlertTriangle className="mx-auto size-10 text-f1-red" />
        <h1 className="mt-4 text-2xl font-black uppercase">
          {loadFailed ? 'This page could not be loaded' : 'Something went wrong on this page'}
        </h1>
        <p className="mt-2 text-zinc-400">
          {loadFailed
            ? 'The website server is not reachable. If you run the site locally, check that the "npm run dev" window is still open, then reload.'
            : error.message}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-f1-red px-5 py-2.5 font-bold uppercase tracking-wider text-white transition hover:bg-f1-red-light"
        >
          <RotateCw className="size-4" /> Reload
        </button>
      </div>
    )
  }
}
