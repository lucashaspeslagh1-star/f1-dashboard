import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import ErrorBoundary from '../ui/ErrorBoundary'

/** Page frame: navbar on top, the current page in the middle, footer at the bottom. */
export default function Layout() {
  const { pathname } = useLocation()

  // Scroll back to the top when you navigate to another page
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* key={pathname} replays the fade-in animation on every page change */}
        <div key={pathname} className="animate-fade-up">
          {/* key={pathname} also resets the error boundary when you go to another page */}
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </div>
      </main>
      <Footer />
    </div>
  )
}
