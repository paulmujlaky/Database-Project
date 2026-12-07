import { Link, useParams } from 'react-router-dom'
import { useApi, type Game as GameData } from '../api'
import { gameTypes } from './Games'

const cell = 'w-[52px] border border-field-line py-3 text-center font-mono text-[26px] font-medium text-white'
const totalBorder = 'border-l-[3px] border-l-field-dark'

export function Game() {

	const { id } = useParams()
	const [game] = useApi<GameData>(`/games/${id}`)

	if (!game || game.game_pk !== Number(id)) {

		return (<p className="text-muted">Loading</p>)

	}

	const inningCount = Math.max(9, ...game.innings.map((row) => row.inning))
	const innings = Array.from({ length: inningCount }, (_, index) => index + 1)
	const season = game.game_date.slice(0, 4)

	const sides = [

		{ id: game.away_id, abbreviation: game.away, name: game.away_name },
		{ id: game.home_id, abbreviation: game.home, name: game.home_name }

	]

	const runs = (teamId: number, inning: number) => game.innings.find((row) => row.team_id === teamId && row.inning === inning)?.runs ?? (teamId === game.home_id ? 'X' : '')

	const title = game.game_type === 'R' ? gameTypes.R : `${gameTypes[game.game_type]}, Game ${game.series_game}`
	const date = new Date(`${game.game_date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

	const winner = game.decisions.find((row) => row.win)
	const loser = game.decisions.find((row) => !row.win)

	return (

		<>

			<div className="flex flex-wrap items-end justify-between gap-3">

				<div>

					<p className="mb-1.5 text-muted">{title}</p>
					<h1 className="font-display text-[56px] leading-[.95] font-bold">{game.away_name} at {game.home_name}</h1>

				</div>

				<p className="font-mono text-muted">{date}</p>

			</div>

			<div className="overflow-x-auto bg-field px-6 py-5">

				<table className="w-full border-collapse">

					<thead>

						<tr className="font-display text-sm font-semibold text-board-muted">

							<th scope="col"><span className="sr-only">Team</span></th>
							{innings.map((inning) => (<th key={inning} scope="col" className="w-[52px] border border-field-line py-2">{inning}</th>))}
							<th scope="col" className={`w-[52px] border border-field-line py-2 text-amber-light ${totalBorder}`}>R</th>
							<th scope="col" className="w-[52px] border border-field-line py-2">H</th>
							<th scope="col" className="w-[52px] border border-field-line py-2">E</th>

						</tr>

					</thead>

					<tbody>

						{sides.map((side) => {

							const total = game.totals.find((row) => row.team_id === side.id)

							return (

								<tr key={side.id}>

									<th scope="row" className="pr-4 text-left font-display text-[30px] font-bold"><Link to={`/teams/${side.id}?season=${season}`} className="text-white hover:text-amber-light">{side.abbreviation}</Link></th>
									{innings.map((inning) => (<td key={inning} className={cell}>{runs(side.id, inning)}</td>))}
									<td className={`${cell} ${totalBorder} font-semibold text-amber-light`}>{total?.runs}</td>
									<td className={cell}>{total?.hits}</td>
									<td className={cell}>{total?.errors}</td>

								</tr>

							)

						})}

					</tbody>

				</table>

				{winner && loser && (

					<dl className="mt-3.5 flex gap-6 text-sm text-nav">

						<div className="flex gap-1.5"><dt>W</dt><dd><Link to={`/players/${winner.player_id}`} className="text-white hover:text-amber-light">{winner.last_name}</Link></dd></div>
						<div className="flex gap-1.5"><dt>L</dt><dd><Link to={`/players/${loser.player_id}`} className="text-white hover:text-amber-light">{loser.last_name}</Link></dd></div>

					</dl>

				)}

			</div>

			<section className="grid grid-cols-2 gap-6">

				{sides.map((side) => (

					<div key={side.id} className="panel">

						<table className="w-full border-collapse">

							<thead>

								<tr>

									<th scope="col" className="th text-left text-base text-white normal-case">{side.name}</th>
									{['AB', 'R', 'H', 'RBI', 'BB', 'SO'].map((label) => (<th key={label} scope="col" className="th">{label}</th>))}

								</tr>

							</thead>

							<tbody>

								{game.batting.filter((line) => line.team_id === side.id).map((line) => (

									<tr key={line.player_id}>

										<td className={`td py-2.5 text-left font-sans text-[15px] font-medium ${line.batting_sequence > 1 ? 'pl-7' : ''}`}><Link to={`/players/${line.player_id}`}>{line.first_name} {line.last_name}</Link></td>
										<td className="td py-2.5">{line.ab}</td>
										<td className="td py-2.5">{line.r}</td>
										<td className="td py-2.5">{line.h}</td>
										<td className="td py-2.5">{line.rbi}</td>
										<td className="td py-2.5">{line.bb}</td>
										<td className="td py-2.5">{line.so}</td>

									</tr>

								))}

							</tbody>

						</table>

					</div>

				))}

			</section>

		</>

	)

}
