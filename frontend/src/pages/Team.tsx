import { Link, useParams, useSearchParams } from 'react-router-dom'

import { useApi, type Filters, type TeamDetail } from '../api'
import { fixed, fullName, money, ops } from '../format'

import { Tiles } from '../components/Tiles'
import { Select } from '../components/Select'

export function Team() {

	const { id } = useParams()
	const [params, setParams] = useSearchParams()

	const season = params.get('season') ?? '2025'

	const [filters] = useApi<Filters>('/filters')
	const [team] = useApi<TeamDetail>(`/teams/${id}?season=${season}`)

	if (!team) {

		return (<p className="text-muted">Loading</p>)

	}

	const record = team.record

	return (

		<>

			<div className="flex flex-wrap items-end justify-between gap-4">

				<div>

					<p className="mb-1.5 text-muted">{team.league} {team.division}</p>
					<h1 className="font-display text-[64px] leading-[.95] font-bold">{team.name}</h1>

				</div>

				<Select label="Season" value={String(season)} onChange={(value) => setParams({ season: value })} className="font-mono" options={(filters?.seasons ?? []).map((value) => ({ value: String(value), label: String(value) }))} />

			</div>

			<Tiles tiles={[

				{ label: 'W', value: String(record?.w ?? '–') },
				{ label: 'L', value: String(record?.l ?? '–') },
				{ label: 'RS', value: String(record?.rs ?? '–') },
				{ label: 'RA', value: String(record?.ra ?? '–') },
				{ label: 'Payroll', value: money(team.payroll) }

			]} />

			<h2 className="mt-4 font-display text-[32px] font-bold">Hitters</h2>

			<div className="panel">

				<table className="w-full border-collapse">

					<thead>

						<tr>

							<th scope="col" className="th text-left">Player</th>
							<th scope="col" className="th text-left">Pos</th>
							<th scope="col" className="th">Payroll</th>
							<th scope="col" className="th">OPS</th>
							<th scope="col" className="th th-bvm">BVM ▼</th>

						</tr>

					</thead>

					<tbody>

						{team.hitters.map((hitter) => (

							<tr key={hitter.player_id}>

								<td className="td text-left font-sans text-base font-semibold"><Link to={`/players/${hitter.player_id}`}>{fullName(hitter)}</Link></td>
								<td className="td text-left">{hitter.position}</td>
								<td className="td">{money(hitter.annual_payroll)}</td>
								<td className="td">{ops(hitter.ops)}</td>
								<td className="td td-bvm">{fixed(hitter.bvm)}</td>

							</tr>

						))}

					</tbody>

				</table>

			</div>

		</>

	)

}
