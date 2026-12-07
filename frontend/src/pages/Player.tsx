import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { request, useApi, type Comparison, type Player as PlayerData } from '../api'
import { Tiles } from '../components/Tiles'
import { fixed, fullName, money, ops, payClass, signed } from '../format'

function AddToComparison({ playerId }: { playerId: number }) {

	const [comparisons] = useApi<Comparison[]>('/comparisons')

	const [selected, setSelected] = useState('')
	const [message, setMessage] = useState('')

	if (!comparisons) {

		return null

	}

	if (comparisons.length === 0) {

		return (<Link to="/compare" className="seg inline-flex items-center border-ink font-semibold">Start a comparison</Link>)

	}

	const comparisonId = selected || String(comparisons[0].comparison_id)

	const choose = (value: string) => {

		setSelected(value)
		setMessage('')

	}

	const add = async () => {

		try {

			await request(`/comparisons/${comparisonId}/players`, 'POST', { playerId })
			setMessage('Added')

		} catch {

			setMessage('Already in this comparison')

		}

	}

	return (

		<div className="flex flex-wrap items-center gap-2">

			{message && (<Link to={`/compare?id=${comparisonId}`} className="text-sm text-muted">{message}</Link>)}

			<select aria-label="Comparison" value={comparisonId} onChange={(event) => choose(event.target.value)} className="seg">

				{comparisons.map((comparison) => (<option key={comparison.comparison_id} value={comparison.comparison_id}>{comparison.name}</option>))}

			</select>

			<button type="button" onClick={add} className="seg border-ink font-semibold">Add to comparison</button>

		</div>

	)

}

export function Player() {

	const { id } = useParams()
	const [player] = useApi<PlayerData>(`/players/${id}`)

	if (!player || player.player_id !== Number(id)) {

		return (<p className="text-muted">Loading</p>)

	}

	const latest = player.seasons.at(-1)
	const rated = player.seasons.filter((season) => season.bvm !== null)

	const facts = [

		{ label: 'Team', value: latest ? (<Link to={`/teams/${latest.team_id}?season=${latest.season}`} className="font-semibold">{latest.teams}</Link>) : '–' },
		{ label: 'Bats', value: player.bats },
		{ label: 'Throws', value: player.throws },
		{ label: 'Born', value: player.birth_year },
		{ label: 'Pay class', value: payClass(latest?.pay_class ?? null) }

	]

	return (

		<>

			<section className="flex flex-wrap items-center justify-between gap-6 border border-line bg-white p-7">

				<div className="flex items-center gap-6">

					<div aria-hidden="true" className="flex size-24 shrink-0 items-center justify-center bg-field font-display text-[40px] font-bold text-white">{player.primary_position}</div>

					<div className="flex flex-col gap-3">

						<h1 className="font-display text-[60px] leading-[.95] font-bold">{fullName(player)}</h1>

						<dl className="flex flex-wrap gap-x-7 gap-y-2">

							{facts.map((fact) => (

								<div key={fact.label} className="flex flex-col">

									<dt className="label text-[13px]">{fact.label}</dt>
									<dd className="font-mono">{fact.value}</dd>

								</div>

							))}

						</dl>

					</div>

				</div>

				{rated.length > 0 && (<Tiles size="text-[30px]" tiles={rated.map((season, index) => ({ label: index === rated.length - 1 ? `${season.season} BVM` : String(season.season), value: fixed(season.bvm) }))} />)}

			</section>

			<div className="flex flex-wrap items-end justify-between gap-4">

				<h2 className="font-display text-[32px] font-bold">Seasons</h2>

				<AddToComparison playerId={player.player_id} />

			</div>

			<div className="panel">

				<table className="w-full border-collapse">

					<thead>

						<tr>

							<th scope="col" className="th text-left">Season</th>
							<th scope="col" className="th text-left">Team</th>
							<th scope="col" className="th">PA</th>
							<th scope="col" className="th">HR</th>
							<th scope="col" className="th">OPS</th>
							<th scope="col" className="th">Runs +/−</th>
							<th scope="col" className="th">Payroll</th>
							<th scope="col" className="th">WAR</th>
							<th scope="col" className="th th-bvm">BVM</th>

						</tr>

					</thead>

					<tbody>

						{player.seasons.map((season) => (

							<tr key={season.season}>

								<td className="td text-left font-semibold">{season.season}</td>
								<td className="td text-left"><Link to={`/teams/${season.team_id}?season=${season.season}`}>{season.teams}</Link></td>
								<td className="td">{season.pa ?? '–'}</td>
								<td className="td">{season.hr ?? '–'}</td>
								<td className="td">{ops(season.ops)}</td>
								<td className="td">{signed(season.runs_above_average)}</td>
								<td className="td">{money(season.annual_payroll)}</td>
								<td className="td">{fixed(season.war, 1)}</td>
								<td className="td td-bvm">{fixed(season.bvm)}</td>

							</tr>

						))}

					</tbody>

				</table>

			</div>

		</>

	)

}
