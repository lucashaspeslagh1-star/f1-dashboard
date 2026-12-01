/**
 * App = the list of pages (routes). Every page is shown inside <Layout>,
 * which contains the navbar and footer.
 */
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Skeleton from './components/ui/Skeleton'
import HomePage from './pages/HomePage'
import SeasonPage from './pages/SeasonPage'
import RaceWeekendPage from './pages/RaceWeekendPage'
import StandingsPage from './pages/StandingsPage'
import DriversPage from './pages/DriversPage'
import DriverProfilePage from './pages/DriverProfilePage'
import NotFoundPage from './pages/NotFoundPage'

// The 3D Live Race page (with three.js) is only downloaded when you open it
const LiveRacePage = lazy(() => import('./pages/LiveRacePage'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="season" element={<SeasonPage />} />
        <Route path="season/:round" element={<RaceWeekendPage />} />
        <Route path="standings" element={<StandingsPage />} />
        <Route path="drivers" element={<DriversPage />} />
        <Route path="drivers/:driverId" element={<DriverProfilePage />} />
        <Route
          path="live"
          element={
            <Suspense fallback={<Skeleton className="h-[70vh] rounded-2xl" />}>
              <LiveRacePage />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
