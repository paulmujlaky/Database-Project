import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useApi, type GameSummary } from '../api'

export const gameTypes: Record<string, string> = {

	R: 'Regular season',
	F: 'Wild Card',
	D: 'Division Series',
	L: 'Championship Series',
	W: 'World Series'

}

function shiftDate(date: string, days: number) {

	const next = new Date(`${date}T12:00:00Z`)
	next.setUTCDate(next.getUTCDate() + days)

	return next.toISOString().slice(0, 10)

}

export function Games() {

	const [latest] = useApi<{ date: string }>('/games/latest')
	const [picked, setPicked] = useState('')

	const date = picked || latest?.date || ''
	const [games] = useApi<GameSummary[]>(date ? `/games?date=${date}` : null)

	return (

		<>

			<div className="flex flex-wrap items-end justify-between gap-6">

				<h1 className="font-display text-[64px] leading-[.95] font-bold">Games</h1>

				<div className="flex items-center">

					<button type="button" aria-label="Previous day" onClick={() => setPicked(shiftDate(date, -1))} className="seg">←</button>
					<input type="date" aria-label="Date" value={date} onChange={(event) => setPicked(event.target.value)} className="seg border-x-0 font-mono" />
					<button type="button" aria-label="Next day" onClick={() => setPicked(shiftDate(date, 1))} className="seg">→</button>

				</div>

			</div>

			<div className="panel">

				<table className="w-full border-collapse">

					<thead>

						<tr>

							<th scope="col" className="th text-left">Away</th>
							<th scope="col" className="th">R</th>
							<th scope="col" className="th text-left">Home</th>
							<th scope="col" className="th">R</th>
							<th scope="col" className="th text-left">Type</th>
							<th scope="col" className="th"><span className="sr-only">Box score</span></th>

						</tr>

					</thead>

					<tbody>

						{games?.map((game) => (

							<tr key={game.game_pk}>

								<td className={`td text-left ${game.away_score > game.home_score ? 'font-semibold' : ''}`}>{game.away}</td>
								<td className="td">{game.away_score}</td>
								<td className={`td text-left ${game.home_score > game.away_score ? 'font-semibold' : ''}`}>{game.home}</td>
								<td className="td">{game.home_score}</td>
								<td className="td text-left font-sans text-muted">{gameTypes[game.game_type]}</td>
								<td className="td font-sans"><Link to={`/games/${game.game_pk}`} className="font-semibold">Box score</Link></td>

							</tr>

						))}

					</tbody>

				</table>

				{games && games.length === 0 && (<p className="p-6 text-muted">No games on this date.</p>)}

			</div>

		</>

	)

}
