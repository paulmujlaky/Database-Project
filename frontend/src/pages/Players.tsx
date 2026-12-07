import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useApi, type LeaderRow } from '../api'
import { fixed, fullName, money, ops } from '../format'

import { PlayerSearch } from '../components/PlayerSearch'

const season = '2025'
const count = 8

function shuffle<T>(items: T[]) {

	const copy = [...items]

	for (let index = copy.length - 1; index > 0; index--) {

		const swap = Math.floor(Math.random() * (index + 1))
		;[copy[index], copy[swap]] = [copy[swap], copy[index]]

	}

	return copy

}

function PlayerCard({ row }: { row: LeaderRow }) {

	return (

		<Link to={`/players/${row.player_id}`} className="group flex flex-col gap-3 border border-line bg-white p-4 hover:border-ink">

			<div className="flex flex-col">

				<span className="truncate font-display text-xl font-bold group-hover:text-accent">{fullName(row)}</span>
				<span className="font-mono text-sm text-muted">{row.teams} · {row.position}</span>

			</div>

			<div className="grid grid-cols-3 gap-2 font-mono text-sm">

				<div><div className="label">BVM</div><div className="text-base font-semibold text-accent">{fixed(row.bvm)}</div></div>
				<div><div className="label">OPS</div><div className="text-base">{ops(row.ops)}</div></div>
				<div><div className="label">Payroll</div><div className="text-base">{money(row.annual_payroll)}</div></div>

			</div>

		</Link>

	)

}

export function Players() {

	const navigate = useNavigate()

	const [rows] = useApi<LeaderRow[]>(`/leaderboard?season=${season}`)
	const [seed, setSeed] = useState(0)

	const top = useMemo(() => [...(rows ?? [])].sort((a, b) => Number(b.ops) - Number(a.ops)).slice(0, count), [rows])

	const random = useMemo(() => {

		const taken = new Set(top.map((row) => row.player_id))

		return shuffle((rows ?? []).filter((row) => !taken.has(row.player_id))).slice(0, count)

	}, [rows, top, seed])

	return (

		<>

			<h1 className="font-display text-[64px] leading-[.95] font-bold">Players</h1>

			<PlayerSearch placeholder="Search by name" onPick={(player) => navigate(`/players/${player.player_id}`)} className="max-w-xl" />

			{top.length > 0 && (

				<section className="flex flex-col gap-4">

					<h2 className="font-display text-[32px] font-bold">Top hitters, {season}</h2>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{top.map((row) => (<PlayerCard key={row.player_id} row={row} />))}</div>

				</section>

			)}

			{random.length > 0 && (

				<section className="flex flex-col gap-4">

					<div className="flex items-center justify-between gap-4">

						<h2 className="font-display text-[32px] font-bold">Random picks</h2>
						<button type="button" onClick={() => setSeed(seed + 1)} className="seg font-semibold text-accent">Shuffle</button>

					</div>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{random.map((row) => (<PlayerCard key={row.player_id} row={row} />))}</div>

				</section>

			)}

		</>

	)

}
