# F1 Dashboard

A modern Formula 1 dashboard with real data: next Grand Prix & countdown, season overview,
championship top 3, upcoming races and the latest race result.
All times are shown in **Belgian time (Europe/Brussels)**.

> Unofficial fan project – not associated with Formula 1 or any team.

## Running the website locally

You need [Node.js](https://nodejs.org) (LTS version) installed once.

```powershell
npm install      # downloads the libraries (only needed the first time / after changes to package.json)
npm run dev      # starts the website at http://localhost:5173
```

Other commands:

| Command             | What it does                                          |
| ------------------- | ----------------------------------------------------- |
| `npm run dev`       | Development server with live reload                   |
| `npm run build`     | Checks types and creates an optimised version in `dist/` |
| `npm run preview`   | Serves the `dist/` build locally                      |
| `npm run typecheck` | Only checks the TypeScript code for errors            |
| `npm run build:circuit spa` | Rebuilds a 3D circuit file from real data (see Live Race) |

## Technologies

- **React** – builds the UI out of reusable components
- **TypeScript** – JavaScript with types, catches mistakes while you type
- **Vite** – very fast dev server and build tool
- **Tailwind CSS v4** – styling with utility classes (`bg-f1-red`, `rounded-xl`, …)
- **React Router** – switches between pages without reloading
- **Lucide** – icon set
- **three.js + React Three Fiber + Drei** – the 3D Live Race page (only loaded when you open it)

## Live Race (3D)

The **Live** page shows Spa-Francorchamps in 3D with broadcast graphics: timing tower, race
header (lap, race time, flag, DRS, weather), selected-driver panel with telemetry, race control
feed, replay controls, camera modes (aerial, top-down, follow driver, follow leader, battle,
corner presets) and graphics settings (High / Medium / Low, time of day, car size).

| Mode | What it is |
| ---- | ---------- |
| **Historical replay** | Real OpenF1 data of a finished race/sprint: car GPS positions (smoothly interpolated), positions, gaps, tyres, pit stops, race control, weather, telemetry |
| **Demo** | Simulated cars on the real circuit layout – always labelled *DEMO · SIMULATED* |
| **Live** | Disabled: OpenF1 only provides real-time data to paying users |

**What is real and what is approximated in 3D**

- Real: track shape and elevation (GPS of a real lap), corners (MultiViewer), sectors,
  DRS zones and pit lane (derived from real laps), all replay data.
- Approximated: track width, kerbs, run-off, gravel, barriers, terrain, forests, grandstands and
  buildings are generated from the track shape. Cars are generic Formula-style models in team
  colours (no official car designs).

**Adding another circuit:** add an entry in `scripts/build-circuit.mjs` (OpenF1 session key,
MultiViewer circuit key, corner names, camera presets), run `npm run build:circuit <id>`, and
register the JSON in `src/live/circuits/index.ts`.

**Free API limits:** OpenF1 allows ~30 requests/minute. The app queues requests and streams
car positions in 60-second chunks, so replays at up to 10× speed stay within the limit. Loading a
replay downloads a few MB and takes 10–20 seconds.

## Where does the data come from?

| Data                                         | Source                                              | Real? |
| -------------------------------------------- | --------------------------------------------------- | ----- |
| Calendar, session times, results, standings  | [Jolpica F1 API](https://github.com/jolpica/jolpica-f1) (successor of Ergast) | ✅ Real |
| Driver photos (current grid only)            | [OpenF1 API](https://openf1.org) → official F1 headshots | ✅ Images |
| Flags                                        | [flagcdn.com](https://flagcdn.com)                  | ✅ Images |
| Team accent colours                          | `src/lib/teams.ts`                                   | Styling only, not data |

Anything that is *not* real data is always marked with a yellow **Sample data** badge
(`<DataSourceBadge variant="sample" />`). There is currently no sample data in the app.

**Rate limits:** the free API allows a few requests per second and a few hundred per hour.
The app caches responses in your browser (current season: 10 minutes, past seasons: 7 days),
so browsing around normally stays well within the limit. If you do hit it, wait a minute and
press "Try again".

**Driver career statistics** are calculated from Jolpica: wins/podiums/poles are counted
results (Grand Prix only, sprints excluded); world titles = seasons finished P1 (a season that
is still running doesn't count). Jolpica has no qualifying data before 1994 and incomplete data
before 2003, so pole counts are marked accordingly. A current age is only shown for drivers who
raced this or last season (we can't know whether retired drivers are still alive).

"Live" session status is an **estimate**: the API provides start times but no end times,
so typical session lengths are used (see `src/lib/sessions.ts`).

## Project structure

```
src/
├── main.tsx              Entry point – starts React
├── App.tsx               List of pages (routes)
├── index.css             Tailwind + theme colours, fonts and animations
├── api/
│   ├── client.ts         Fetches from the API (with caching + retry)
│   ├── raw.ts            Shape of the raw API responses
│   └── f1.ts             getSchedule(), getDriverStandings(), … → clean app types
├── types/f1.ts           Our own clean data types (Race, Driver, …)
├── hooks/                Reusable React logic
│   ├── useAsync.ts       Loading / error / data state for any async call
│   ├── useF1Data.ts      useSchedule(season), useDriverStandings(season), …
│   ├── useNow.ts         The current time, updated every second (countdown)
│   └── useSeason.ts      The season chosen in the navbar
├── context/              Shares the selected season with all pages
├── lib/                  Small helpers (time zones, session status, flags, colours)
├── components/
│   ├── layout/           Navbar, Footer, Logo, Layout
│   ├── ui/               Generic building blocks (Card, badges, skeletons, …)
│   ├── race/             Race-related pieces (SessionList)
│   ├── home/             Homepage sections
│   ├── season/           Calendar cards, filters, results tables & tabs
│   ├── standings/        Championship table & top-3 cards
│   └── drivers/          Driver cards, photo, filters, career stats, season history
├── live/                 Everything for the 3D Live Race page
│   ├── circuits/         Circuit data (JSON) + CircuitModel (geometry & lookups)
│   ├── engine/           ReplayEngine (OpenF1), DemoEngine (simulation), OpenF1 client
│   ├── three/            3D scene: track, scenery, car model, cars, camera system
│   ├── ui/               Broadcast overlays: header, timing tower, driver panel, controls
│   └── settings.ts       Graphics presets + shared view state (camera mode, selection…)
└── pages/                One file per page (Home, Season, RaceWeekend, Standings, Drivers, LiveRace)
scripts/build-circuit.mjs Builds a circuit file from real OpenF1 + MultiViewer data
```

**How data flows:** a page calls a hook such as `useSchedule(season)` → the hook calls
`getSchedule()` in `api/f1.ts` → that fetches JSON via `api/client.ts` and converts it to our
`Race` type → the page passes the result to components, which only care about displaying it.

## Roadmap

- [x] Stage 1 – Project setup, layout, navigation, homepage
- [x] Stage 2 – Season: full calendar + weekend detail pages
- [x] Stage 3 – Standings: drivers' & constructors' championship
- [x] Stage 4 – Drivers: profiles, career stats, search & filters
- [x] Stage 5 – Live Race: 3D Spa-Francorchamps, historical replay + demo, broadcast overlay
