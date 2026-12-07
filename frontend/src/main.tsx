import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'

import { Layout } from './components/Layout'
import { About } from './pages/About'
import { Admin } from './pages/Admin'
import { Compare } from './pages/Compare'
import { Game } from './pages/Game'
import { Games } from './pages/Games'
import { Leaderboard } from './pages/Leaderboard'
import { Player } from './pages/Player'
import { Players } from './pages/Players'
import { Team } from './pages/Team'
import { Teams } from './pages/Teams'

import './index.css'

createRoot(document.getElementById('root')!).render(

	<StrictMode>

		<BrowserRouter>

			<Routes>

				<Route element={<Layout />}>

					<Route index element={<Leaderboard />} />
					<Route path="players" element={<Players />} />
					<Route path="players/:id" element={<Player />} />
					<Route path="teams" element={<Teams />} />
					<Route path="teams/:id" element={<Team />} />
					<Route path="games" element={<Games />} />
					<Route path="games/:id" element={<Game />} />
					<Route path="compare" element={<Compare />} />
					<Route path="about" element={<About />} />

				</Route>

				<Route path="admin" element={<Admin />} />

			</Routes>

		</BrowserRouter>

	</StrictMode>

)
