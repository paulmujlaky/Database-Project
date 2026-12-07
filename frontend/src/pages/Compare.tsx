import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { request, useApi, type Comparison, type ComparisonDetail, type Filters } from '../api'
import { PlayerSearch } from '../components/PlayerSearch'

import { fixed, fullName, money, ops } from '../format'

type Best = 'high' | 'low'

interface Row {

	label: string
	best: Best
	values: (number | null)[]
	format: (value: number | null) => string

}

function NameForm({ initial, submit, cancel }: { initial: string, submit: (name: string) => void, cancel: () => void }) {

	const [name, setName] = useState(initial)

	const save = (event: FormEvent) => {

		event.preventDefault()

		if (name.trim()) {

			submit(name.trim())

		}

	}

	return (

		<form onSubmit={save} className="flex gap-2">

			<input autoFocus aria-label="Comparison name" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} className="seg w-56 cursor-text" />
			<button type="submit" className="seg seg-on">Save</button>
			<button type="button" onClick={cancel} className="seg">Cancel</button>

		</form>

	)

}

export function Compare() {

	const [params, setParams] = useSearchParams()
	const [editing, setEditing] = useState<'new' | 'rename' | null>(null)

	const [filters] = useApi<Filters>('/filters')
	const [comparisons, reloadList] = useApi<Comparison[]>('/comparisons')

	const selectedId = Number(params.get('id')) || comparisons?.[0]?.comparison_id
	const selected = comparisons?.find((comparison) => comparison.comparison_id === selectedId)

	const [detail, reloadDetail] = useApi<ComparisonDetail>(selected ? `/comparisons/${selected.comparison_id}` : null)

	const select = (id: number) => setParams({ id: String(id) })

	const create = async (name: string) => {

		const { comparison_id } = await request<{ comparison_id: number }>('/comparisons', 'POST', { name })

		setEditing(null)
		reloadList()
		select(comparison_id)

	}

	const rename = async (name: string) => {

		await request(`/comparisons/${selectedId}`, 'PATCH', { name })

		setEditing(null)
		reloadList()

	}

	const remove = async () => {

		if (!selected || !confirm(`Delete "${selected.name}"?`)) {

			return

		}

		await request(`/comparisons/${selectedId}`, 'DELETE')

		setParams({})
		reloadList()

	}

	const addPlayer = async (playerId: number) => {

		if (!detail?.players.some((player) => player.player_id === playerId)) {

			await request(`/comparisons/${selectedId}/players`, 'POST', { playerId })
			reloadDetail()

		}

	}

	const removePlayer = async (playerId: number) => {

		await request(`/comparisons/${selectedId}/players/${playerId}`, 'DELETE')
		reloadDetail()

	}

	const players = selected && detail ? detail.players : []
	const seasons = [...(filters?.seasons ?? [])].sort()
	const latest = seasons.at(-1)

	const value = (playerId: number, season: number | undefined, key: 'bvm' | 'ops' | 'annual_payroll') => {

		const row = detail?.seasons.find((item) => item.player_id === playerId && item.season === season)

		return row ? Number(row[key]) : null

	}

	const rows: Row[] = [

		...seasons.map((season) => ({ label: `BVM ${season}`, best: 'high' as Best, values: players.map((player) => value(player.player_id, season, 'bvm')), format: (number: number | null) => fixed(number) })),
		{ label: `OPS ${latest}`, best: 'high', values: players.map((player) => value(player.player_id, latest, 'ops')), format: ops },
		{ label: `Payroll ${latest}`, best: 'low', values: players.map((player) => value(player.player_id, latest, 'annual_payroll')), format: money }

	]

	const bestIndex = (row: Row) => {

		const present = row.values.filter((number) => number !== null) as number[]

		if (present.length < 2) {

			return -1

		}

		return row.values.indexOf(row.best === 'high' ? Math.max(...present) : Math.min(...present))

	}

	return (

		<>

			<div role="tablist" aria-label="Saved comparisons" className="flex flex-wrap">

				{comparisons?.map((comparison, index) => (<button key={comparison.comparison_id} type="button" role="tab" aria-selected={comparison.comparison_id === selectedId} onClick={() => select(comparison.comparison_id)} className={`seg min-h-11 ${index > 0 ? 'border-l-0' : ''} ${comparison.comparison_id === selectedId ? 'seg-on' : ''}`}>{comparison.name}</button>))}

				{editing === 'new' ? (<div className={comparisons?.length ? 'ml-3' : ''}><NameForm initial="" submit={create} cancel={() => setEditing(null)} /></div>) : (<button type="button" onClick={() => setEditing('new')} className={`seg min-h-11 font-semibold text-accent ${comparisons?.length ? 'border-l-0' : ''}`}>+ New</button>)}

			</div>

			{comparisons && comparisons.length === 0 && editing !== 'new' && (<p className="text-muted">No saved comparisons yet.</p>)}

			{selected && (

				<>

					<div className="flex flex-wrap items-end justify-between gap-4">

						{editing === 'rename' ? (<NameForm initial={selected.name} submit={rename} cancel={() => setEditing(null)} />) : (<h1 className="font-display text-[56px] leading-[.95] font-bold">{selected.name}</h1>)}

						<div className="flex flex-wrap items-start gap-2">

							<PlayerSearch placeholder="Add player" onPick={(player) => addPlayer(player.player_id)} className="w-56" />
							<button type="button" onClick={() => setEditing('rename')} className="seg min-h-11">Rename</button>
							<button type="button" onClick={remove} className="seg min-h-11 text-accent">Delete</button>

						</div>

					</div>

					{players.length === 0 ? (<p className="text-muted">Add players to compare them side by side.</p>) : (

						<div className="panel">

							<table className="w-full border-collapse">

								<thead>

									<tr>

										<th scope="col" className="w-[150px] bg-field"><span className="sr-only">Measure</span></th>

										{players.map((player) => (

											<th key={player.player_id} scope="col" className="border-l border-field-line bg-field p-3 font-display text-xl font-bold text-white">

												<div className="flex items-center justify-center gap-2">

													<Link to={`/players/${player.player_id}`} className="text-white hover:text-amber-light">{fullName(player)}</Link>
													<button type="button" aria-label={`Remove ${fullName(player)}`} onClick={() => removePlayer(player.player_id)} className="flex size-6 cursor-pointer items-center justify-center text-board-muted hover:text-white"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10"><path d="M1 1l8 8M9 1l-8 8" stroke="currentColor" strokeWidth="1.6" /></svg></button>

												</div>

											</th>

										))}

									</tr>

								</thead>

								<tbody>

									{rows.map((row) => {

										const best = bestIndex(row)

										return (

											<tr key={row.label}>

												<th scope="row" className="border-b border-rule px-3 py-3.5 text-left font-display text-[15px] font-semibold tracking-[.4px] text-muted">{row.label}</th>
												{row.values.map((number, index) => (<td key={index} className={`border-b border-l border-rule px-3 py-3.5 text-center font-mono text-lg ${index === best ? 'bg-cream font-semibold text-accent' : ''}`}>{row.format(number)}</td>))}

											</tr>

										)

									})}

								</tbody>

							</table>

						</div>

					)}

				</>

			)}

		</>

	)

}
