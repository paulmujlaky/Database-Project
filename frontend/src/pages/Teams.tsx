import { Link } from 'react-router-dom'
import { useApi, type Team } from '../api'

export function Teams() {

	const [teams] = useApi<Team[]>('/teams')

	const divisions = ['AL', 'NL'].flatMap((league) => ['East', 'Central', 'West'].map((division) => `${league} ${division}`))

	return (

		<>

			<h1 className="font-display text-[64px] leading-[.95] font-bold">Teams</h1>

			<div className="grid grid-cols-3 gap-6">

				{divisions.map((division) => (

					<section key={division} className="border border-line bg-white">

						<h2 className="th text-left">{division}</h2>

						<ul>

							{teams?.filter((team) => `${team.league} ${team.division}` === division).map((team) => (

								<li key={team.team_id} className="border-b border-rule last:border-0">

									<Link to={`/teams/${team.team_id}`} className="flex items-baseline gap-4 px-4 py-3">

										<span className="w-10 font-mono text-sm text-muted">{team.abbreviation}</span>
										<span className="font-semibold">{team.name}</span>

									</Link>

								</li>

							))}

						</ul>

					</section>

				))}

			</div>

		</>

	)

}
