import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi, type Filters, type LeaderRow } from '../api'
import { Segmented } from '../components/Segmented'
import { fixed, fullName, money, ops, signed } from '../format'

type SortKey = 'name' | 'teams' | 'position' | 'annual_payroll' | 'ops' | 'runs_above_average' | 'bvm'

const pageSize = 25

const payClasses = [

	{ value: '', label: 'All' },
	{ value: 'pre-arb', label: 'Pre-arb' },
	{ value: 'arbitration', label: 'Arbitration' },
	{ value: 'veteran', label: 'Veteran' }

]

const columns: { key: SortKey, label: string, left?: boolean }[] = [

	{ key: 'name', label: 'Player', left: true },
	{ key: 'teams', label: 'Team', left: true },
	{ key: 'position', label: 'Pos', left: true },
	{ key: 'annual_payroll', label: 'Payroll' },
	{ key: 'ops', label: 'OPS' },
	{ key: 'runs_above_average', label: 'Runs +/−' }

]

function sortValue(row: LeaderRow, key: SortKey) {

	if (key === 'name') {

		return `${row.last_name} ${row.first_name}`

	}

	return key === 'teams' || key === 'position' ? row[key] : Number(row[key])

}

export function Leaderboard() {

	const [filters] = useApi<Filters>('/filters')

	const [season, setSeason] = useState('2025')
	const [team, setTeam] = useState('')
	const [position, setPosition] = useState('')
	const [payClass, setPayClass] = useState('')

	const [sort, setSort] = useState<{ key: SortKey, descending: boolean }>({ key: 'bvm', descending: true })
	const [page, setPage] = useState(0)

	const query = new URLSearchParams({ season, team, position, payClass }).toString()
	const [rows] = useApi<LeaderRow[]>(`/leaderboard?${query}`)

	const sorted = useMemo(() => {

		const direction = sort.descending ? -1 : 1

		return [...(rows ?? [])].sort((a, b) => {

			const left = sortValue(a, sort.key)
			const right = sortValue(b, sort.key)

			return (left < right ? -1 : left > right ? 1 : 0) * direction

		})

	}, [rows, sort])

	const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
	const visible = sorted.slice(page * pageSize, (page + 1) * pageSize)

	const filter = (setter: (value: string) => void) => (value: string) => {

		setter(value)
		setPage(0)

	}

	const sortBy = (key: SortKey) => {

		setSort({ key, descending: sort.key === key ? !sort.descending : key !== 'name' && key !== 'teams' && key !== 'position' })
		setPage(0)

	}

	const arrow = (key: SortKey) => sort.key === key ? (sort.descending ? ' ▼' : ' ▲') : ''

	return (

		<>

			<div className="flex flex-wrap items-end justify-between gap-6">

				<h1 className="font-display text-[64px] leading-[.95] font-bold">Leaders</h1>

				<div className="flex flex-wrap items-center gap-3">

					<select aria-label="Season" value={season} onChange={(event) => filter(setSeason)(event.target.value)} className="seg font-mono">

						{filters?.seasons.map((value) => (<option key={value}>{value}</option>))}

					</select>

					<select aria-label="Team" value={team} onChange={(event) => filter(setTeam)(event.target.value)} className="seg">

						<option value="">All teams</option>
						{filters?.teams.map((value) => (<option key={value.team_id} value={value.team_id}>{value.abbreviation}</option>))}

					</select>

					<select aria-label="Position" value={position} onChange={(event) => filter(setPosition)(event.target.value)} className="seg">

						<option value="">All positions</option>
						{filters?.positions.map((value) => (<option key={value}>{value}</option>))}

					</select>

				</div>

			</div>

			<Segmented label="Pay class" options={payClasses} value={payClass} onChange={filter(setPayClass)} />

			<div className="panel">

				<table className="w-full border-collapse">

					<thead>

						<tr>

							<th scope="col" className="th w-12 text-center">#</th>

							{columns.map((column) => (

								<th key={column.key} scope="col" aria-sort={sort.key === column.key ? (sort.descending ? 'descending' : 'ascending') : undefined} className={`th ${column.left ? 'text-left' : ''}`}>

									<button type="button" onClick={() => sortBy(column.key)} className="cursor-pointer uppercase">{column.label}{arrow(column.key)}</button>

								</th>

							))}

							<th scope="col" aria-sort={sort.key === 'bvm' ? (sort.descending ? 'descending' : 'ascending') : undefined} className="th th-bvm">

								<button type="button" onClick={() => sortBy('bvm')} className="cursor-pointer uppercase">BVM{arrow('bvm')}</button>

							</th>

						</tr>

					</thead>

					<tbody>

						{visible.map((row, index) => (

							<tr key={row.player_id}>

								<td className="td text-center text-muted">{page * pageSize + index + 1}</td>
								<td className="td text-left font-sans text-base font-semibold"><Link to={`/players/${row.player_id}`}>{fullName(row)}</Link></td>
								<td className="td text-left">{row.teams}</td>
								<td className="td text-left">{row.position}</td>
								<td className="td">{money(row.annual_payroll)}</td>
								<td className="td">{ops(row.ops)}</td>
								<td className="td">{signed(row.runs_above_average)}</td>
								<td className="td td-bvm">{fixed(row.bvm)}</td>

							</tr>

						))}

					</tbody>

				</table>

				{rows && rows.length === 0 && (<p className="p-6 text-muted">No qualified hitters match these filters.</p>)}

			</div>

			<div className="flex items-center justify-between text-sm text-muted">

				<span>{rows ? `${rows.length} qualified` : ''}</span>

				<nav aria-label="Pages" className="flex items-center gap-1.5">

					<button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="seg">Prev</button>
					<span className="px-3 font-mono">{page + 1} / {pages}</span>
					<button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="seg">Next</button>

				</nav>

			</div>

		</>

	)

}
