import { useEffect, useState } from 'react'

type Numeric = number | string | null

export interface Team {

	team_id: number
	abbreviation: string
	name: string

	league: string
	division: string

}

export interface Filters {

	seasons: number[]
	teams: Team[]
	positions: string[]

}

export interface LeaderRow {

	player_id: number
	first_name: string
	last_name: string

	position: string
	teams: string
	pay_class: string

	annual_payroll: Numeric
	ops: Numeric
	runs_above_average: Numeric
	bvm: Numeric

}

export interface PlayerResult {

	player_id: number
	first_name: string
	last_name: string

	primary_position: string
	team: string | null

}

export interface PlayerSeason {

	season: number
	teams: string
	team_id: number

	pa: Numeric
	hr: Numeric
	ops: Numeric
	runs_above_average: Numeric

	annual_payroll: Numeric
	pay_class: string | null
	war: Numeric
	bvm: Numeric

}

export interface Player {

	player_id: number
	first_name: string
	last_name: string

	bats: string
	throws: string
	primary_position: string
	birth_year: number

	seasons: PlayerSeason[]

}

export interface TeamDetail extends Team {

	record: { w: Numeric, l: Numeric, rs: Numeric, ra: Numeric } | null
	payroll: Numeric

	hitters: { player_id: number, first_name: string, last_name: string, position: string, annual_payroll: Numeric, ops: Numeric, bvm: Numeric }[]

}

export interface GameSummary {

	game_pk: number
	game_type: string

	away: string
	away_score: number
	home: string
	home_score: number

}

export interface BoxLine {

	team_id: number
	player_id: number
	batting_sequence: number
	first_name: string
	last_name: string

	ab: number
	r: number
	h: number
	rbi: number
	bb: number
	so: number

}

export interface Game extends GameSummary {

	game_date: string
	series_game: number

	away_id: number
	away_name: string
	home_id: number
	home_name: string

	innings: { team_id: number, inning: number, runs: number }[]
	totals: { team_id: number, runs: number, hits: number, errors: number }[]
	batting: BoxLine[]
	decisions: { player_id: number, last_name: string, win: number }[]

}

export interface Comparison {

	comparison_id: number
	name: string

}

export interface ComparisonDetail {

	players: { player_id: number, first_name: string, last_name: string }[]
	seasons: { player_id: number, season: number, bvm: Numeric, ops: Numeric, annual_payroll: Numeric }[]

}

export interface MetricComponent {

	component: string
	weight: Numeric

}

export interface Metric {

	metric_id: number
	name: string
	version: number
	description: string

	components: MetricComponent[]

}

export interface AuditEntry {

	audit_id: number
	table_name: string
	action: 'INSERT' | 'UPDATE' | 'DELETE'
	row_key: string

	old_value: string | null
	new_value: string | null
	changed_at: string

}

export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {

	const response = await fetch(`/api${path}`, {

		method,
		headers: body ? { 'Content-Type': 'application/json' } : undefined,
		body: body ? JSON.stringify(body) : undefined

	})

	if (!response.ok) {

		const { error } = await response.json()
		throw new Error(error)

	}

	return response.status === 204 ? (null as T) : response.json()

}

export function useApi<T>(path: string | null) {

	const [data, setData] = useState<T | null>(null)
	const [version, setVersion] = useState(0)

	useEffect(() => {

		if (!path) {

			return

		}

		let live = true

		request<T>(path).then((result) => live && setData(result))

		return () => {

			live = false

		}

	}, [path, version])

	return [data, () => setVersion((value) => value + 1)] as const

}
