/**
 * App = the list of pages (routes). Every page is shown inside <Layout>,
 * which contains the navbar and footer.
 */
import { Route, Routes } from 'react-router-dom'
import Layout from './components/layout/Layout'
import HomePage from './pages/HomePage'
import SeasonPage from './pages/SeasonPage'
import RaceWeekendPage from './pages/RaceWeekendPage'
import StandingsPage from './pages/StandingsPage'
import DriversPage from './pages/DriversPage'
import DriverProfilePage from './pages/DriverProfilePage'
import NotFoundPage from './pages/NotFoundPage'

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
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
